-- Private play stats for Deep Bag. Everything lives in its own schema that the REST API does not expose.
-- The game server can only call the two functions below, and only with the admin key
-- (this database stores the key's SHA-256, never the key).
create schema if not exists deepbag_stats;
revoke all on schema deepbag_stats from public;

create table if not exists deepbag_stats.settings (
  id boolean primary key default true check (id),
  key_sha256 text not null
);

create table if not exists deepbag_stats.events (
  id text primary key,
  at timestamptz not null,
  type text not null check (type in ('visit', 'look', 'start', 'play', 'finish')),
  visitor text,
  data jsonb not null default '{}'::jsonb
);
create index if not exists events_type_at on deepbag_stats.events (type, at);
create index if not exists events_visitor on deepbag_stats.events (visitor, at);

alter table deepbag_stats.settings enable row level security;
alter table deepbag_stats.events enable row level security;
revoke all on all tables in schema deepbag_stats from public;

create or replace function deepbag_stats.key_ok(p_key text) returns boolean
language sql stable set search_path = '' as $$
  select exists (
    select 1 from deepbag_stats.settings
    where key_sha256 = encode(sha256(convert_to(coalesce(p_key, ''), 'UTF8')), 'hex'))
$$;

create or replace function public.deepbag_stats_write(p_key text, p_events jsonb) returns integer
language plpgsql security definer set search_path = '' as $$
declare n integer;
begin
  if not deepbag_stats.key_ok(p_key) then raise exception 'not allowed' using errcode = '42501'; end if;
  if jsonb_array_length(p_events) > 1000 then raise exception 'too many events'; end if;
  insert into deepbag_stats.events (id, at, type, visitor, data)
  select e->>'id', to_timestamp((e->>'at')::double precision / 1000), e->>'type', e->>'visitor', coalesce(e->'data', '{}'::jsonb)
  from jsonb_array_elements(p_events) e
  on conflict (id) do nothing;
  get diagnostics n = row_count;
  return n;
end $$;

-- p_days null means all time. Days are cut in the viewer's time zone.
create or replace function public.deepbag_stats_report(p_key text, p_days integer, p_tz text) returns jsonb
language plpgsql stable security definer set search_path = '' as $$
declare
  today date;
  day0 date;
  since timestamptz;
  out jsonb;
begin
  if not deepbag_stats.key_ok(p_key) then raise exception 'not allowed' using errcode = '42501'; end if;
  today := (now() at time zone p_tz)::date;
  select coalesce(today - (p_days - 1), (min(at) at time zone p_tz)::date, today) into day0 from deepbag_stats.events;
  since := day0::timestamp at time zone p_tz;

  with ev as materialized (
    select *, (at at time zone p_tz)::date as day from deepbag_stats.events where at >= since
  ),
  first_seen as (
    select visitor, min(at) as at from deepbag_stats.events where visitor is not null group by visitor
  ),
  plays as (select * from ev where type = 'play'),
  per_player as (
    select visitor, count(*) games, sum((data->>'seconds')::numeric) seconds, count(distinct day) days from plays group by visitor
  ),
  looks as (
    select distinct on (visitor) visitor, data from deepbag_stats.events where type = 'look' order by visitor, at desc
  ),
  place as (
    select distinct on (visitor) visitor, data->>'country' country, data->>'city' city
    from deepbag_stats.events where type = 'visit' order by visitor, at desc
  )
  select jsonb_build_object(
    'from', day0, 'to', today,
    'totals', jsonb_build_object(
      'visitors', (select count(distinct visitor) from ev),
      'newVisitors', (select count(*) from first_seen where at >= since),
      'players', (select count(*) from per_player),
      'returning', (select count(*) from per_player where days > 1),
      'gamesStarted', (select count(*) from ev where type = 'start'),
      'gamesFinished', (select count(*) from ev where type = 'finish' and (data->>'abandoned')::boolean is not true),
      'gamesWithFriends', (select count(*) from ev where type = 'start' and (data->>'humans')::int > 1),
      'playSeconds', (select coalesce(sum(seconds), 0) from per_player),
      'looks', (select count(distinct (data->>'nickname', data->>'avatar', data->>'color', data->>'number')) from ev where type = 'look'),
      'learners', (select count(distinct visitor) from ev where type = 'visit' and data->>'page' in ('learn', 'lesson'))
    ),
    'days', (select coalesce(jsonb_agg(jsonb_build_object('day', d.day::date,
        'visitors', (select count(distinct visitor) from ev where ev.day = d.day::date),
        'players', (select count(distinct visitor) from plays where plays.day = d.day::date),
        'games', (select count(*) from ev where type = 'start' and ev.day = d.day::date)) order by d.day), '[]'::jsonb)
      from generate_series(greatest(day0, today - 89)::timestamp, today::timestamp, interval '1 day') d(day)),
    'countries', (select coalesce(jsonb_agg(x order by x.people desc, x.country), '[]'::jsonb) from (
        select coalesce(p.country, '??') country, count(*) people
        from place p where p.visitor in (select visitor from ev) group by 1 order by 2 desc, 1 limit 12) x),
    'cities', (select coalesce(jsonb_agg(x order by x.people desc, x.city), '[]'::jsonb) from (
        select p.city, count(*) people
        from place p where p.city is not null and p.visitor in (select visitor from ev) group by 1 order by 2 desc, 1 limit 12) x),
    'sources', (select coalesce(jsonb_agg(x order by x.people desc, x.source), '[]'::jsonb) from (
        select coalesce(data->>'source', 'direct') source, count(distinct visitor) people
        from ev where type = 'visit' group by 1 order by 2 desc, 1 limit 12) x),
    'avatars', (select coalesce(jsonb_agg(x order by x.people desc, x.avatar), '[]'::jsonb) from (
        select data->>'avatar' avatar, count(distinct visitor) people from ev where type = 'look' group by 1) x),
    'people', (select coalesce(jsonb_agg(x order by x."lastAt" desc), '[]'::jsonb) from (
        select pp.games, pp.seconds, pp.days, l.data->>'nickname' nickname, l.data->>'avatar' avatar, l.data->>'color' color,
          (l.data->>'number')::int number, p.country, p.city, (select max(at) from plays where plays.visitor = pp.visitor) "lastAt"
        from per_player pp left join looks l using (visitor) left join place p using (visitor)
        order by "lastAt" desc limit 50) x)
  ) into out;
  return out;
end $$;

revoke all on function deepbag_stats.key_ok(text) from public;
revoke all on function public.deepbag_stats_write(text, jsonb) from public, authenticated;
revoke all on function public.deepbag_stats_report(text, integer, text) from public, authenticated;
grant execute on function public.deepbag_stats_write(text, jsonb) to anon;
grant execute on function public.deepbag_stats_report(text, integer, text) to anon;
