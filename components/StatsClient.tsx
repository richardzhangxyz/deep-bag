"use client";
import Link from "next/link";
import { useCallback, useEffect, useState } from "react";
import { Logo } from "@/components/Logo";
import { PixelAvatar } from "@/components/PixelAvatar";
import type { AvatarId } from "@/src/shared/protocol";
import s from "./stats.module.css";

const KEY = "deepbag.admin.v1";
type Range = 7 | 30 | null;
type Metric = "visitors" | "players" | "games";
type Tab = "days" | "where" | "looks" | "people";

interface Report {
  from: string;
  to: string;
  totals: Record<"visitors" | "newVisitors" | "players" | "returning" | "gamesStarted" | "gamesFinished" | "gamesWithFriends" | "playSeconds" | "looks" | "learners", number>;
  days: { day: string; visitors: number; players: number; games: number }[];
  countries: { country: string; people: number }[];
  cities: { city: string; people: number }[];
  sources: { source: string; people: number }[];
  avatars: { avatar: AvatarId; people: number }[];
  people: { games: number; seconds: number; days: number; nickname: string | null; avatar: AvatarId | null; color: string | null; number: number | null; country: string | null; city: string | null; lastAt: string }[];
}

const AVATAR_JERSEY = "#2e86de";
const METRICS: { id: Metric; label: string }[] = [
  { id: "visitors", label: "Visitors" },
  { id: "players", label: "Players" },
  { id: "games", label: "Games" },
];

function duration(sec: number) {
  if (sec < 60) return `${Math.round(sec)}s`;
  const m = Math.round(sec / 60);
  return m < 60 ? `${m}m` : `${Math.floor(m / 60).toLocaleString()}h ${m % 60}m`;
}

function ago(iso: string) {
  const m = Math.floor((Date.now() - Date.parse(iso)) / 60000);
  if (m < 1) return "just now";
  if (m < 60) return `${m}m ago`;
  return m < 1440 ? `${Math.floor(m / 60)}h ago` : `${Math.floor(m / 1440)}d ago`;
}

const regionNames = typeof Intl.DisplayNames === "function" ? new Intl.DisplayNames(["en"], { type: "region" }) : null;
const countryName = (c: string) => (c === "??" ? "Unknown" : (regionNames?.of(c) ?? c));
const dayLabel = (d: string) => new Date(`${d}T12:00:00`).toLocaleDateString("en", { month: "short", day: "numeric" });

function Bars({ rows }: { rows: { key: string; label: React.ReactNode; n: number }[] }) {
  if (!rows.length) return <p className={s.empty}>Nothing yet.</p>;
  const max = Math.max(...rows.map((r) => r.n));
  return (
    <ul className={s.bars}>
      {rows.map((r) => (
        <li key={r.key}>
          <span className={s.barLabel}>{r.label}</span>
          <span className={s.track}><i style={{ width: `${(r.n / max) * 100}%` }} /></span>
          <b>{r.n.toLocaleString()}</b>
        </li>
      ))}
    </ul>
  );
}

function DayChart({ days, metric }: { days: Report["days"]; metric: Metric }) {
  const [hover, setHover] = useState<number | null>(null);
  const max = Math.max(1, ...days.map((d) => d[metric]));
  const at = hover ?? days.length - 1;
  const d = days[at];
  return (
    <div className={s.chart}>
      <p className={s.readout} aria-live="polite">
        {d && <><b>{dayLabel(d.day)}</b> {d.visitors} visitors · {d.players} players · {d.games} games</>}
      </p>
      <span className={s.max}>{max.toLocaleString()}</span>
      <div className={s.cols} onMouseLeave={() => setHover(null)}>
        {days.map((x, i) => (
          <button key={x.day} className={i === at ? s.on : ""} onMouseEnter={() => setHover(i)} onFocus={() => setHover(i)} onClick={() => setHover(i)} aria-label={`${dayLabel(x.day)}: ${x[metric]} ${metric}`}>
            <i style={{ height: `${(x[metric] / max) * 100}%` }} />
          </button>
        ))}
      </div>
      <div className={s.axis}><span>{days[0] && dayLabel(days[0].day)}</span><span>{days.length > 1 && dayLabel(days[days.length - 1].day)}</span></div>
    </div>
  );
}

export default function StatsClient() {
  const [key, setKey] = useState<string | null>(null);
  const [draft, setDraft] = useState("");
  const [range, setRange] = useState<Range>(30);
  const [metric, setMetric] = useState<Metric>("players");
  const [tab, setTab] = useState<Tab>("days");
  const [where, setWhere] = useState<"countries" | "cities" | "sources">("countries");
  const [r, setR] = useState<Report | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  const load = useCallback(async (k: string, days: Range) => {
    setBusy(true);
    try {
      const res = await fetch("/api/admin/stats", {
        method: "POST",
        headers: { "content-type": "application/json", "x-admin-key": k },
        body: JSON.stringify({ days, tz: Intl.DateTimeFormat().resolvedOptions().timeZone }),
      });
      const body = await res.json();
      if (!res.ok) {
        setError(body.error ?? "Something went wrong.");
        if (res.status === 401) {
          localStorage.removeItem(KEY);
          setKey(null);
        }
        return;
      }
      localStorage.setItem(KEY, k);
      setKey(k);
      setR(body as Report);
      setError(null);
    } catch {
      setError("Couldn't reach the server. Try again.");
    } finally {
      setBusy(false);
    }
  }, []);

  useEffect(() => {
    const k = localStorage.getItem(KEY);
    if (!k) return;
    setKey(k);
    void load(k, 30);
  }, [load]);

  if (!key || !r)
    return (
      <main className={s.lock}>
        <Logo size={30} />
        {key && busy ? <p>Loading your stats…</p> : (
          <form className="card" onSubmit={(e) => { e.preventDefault(); if (draft.trim()) void load(draft.trim(), range); }}>
            <h1>Private stats</h1>
            <input className="field" type="password" autoComplete="current-password" aria-label="Stats key" placeholder="Stats key" value={draft} onChange={(e) => setDraft(e.target.value)} />
            <button className="btn" disabled={busy || !draft.trim()}>{busy ? "Checking…" : "Open"}</button>
            {error && <p role="alert" className={s.error}>{error}</p>}
          </form>
        )}
      </main>
    );

  const t = r.totals;
  const tiles: [string, string, string][] = [
    ["Visitors", t.visitors.toLocaleString(), `${t.newVisitors.toLocaleString()} new`],
    ["Players", t.players.toLocaleString(), `${t.returning.toLocaleString()} came back another day`],
    ["Games", t.gamesStarted.toLocaleString(), `${t.gamesFinished.toLocaleString()} finished · ${t.gamesWithFriends.toLocaleString()} with friends`],
    ["Time played", duration(t.playSeconds), t.players ? `${duration(t.playSeconds / t.players)} per player` : "No games yet"],
    ["Characters", t.looks.toLocaleString(), "different looks made"],
    ["Learners", t.learners.toLocaleString(), "opened Learn mode"],
  ];
  const whereRows =
    where === "countries" ? r.countries.map((c) => ({ key: c.country, label: countryName(c.country), n: c.people }))
    : where === "cities" ? r.cities.map((c) => ({ key: c.city, label: c.city, n: c.people }))
    : r.sources.map((c) => ({ key: c.source, label: c.source, n: c.people }));

  return (
    <main className={s.page} data-tab={tab}>
      <header className={s.top}>
        <Link href="/" aria-label="Deep Bag home"><Logo size={20} /></Link>
        <h1>Stats</h1>
        <div className={s.seg} role="group" aria-label="Date range">
          {([[7, "7 days"], [30, "30 days"], [null, "All"]] as [Range, string][]).map(([v, l]) => (
            <button key={l} aria-pressed={range === v} onClick={() => { setRange(v); void load(key, v); }}>{l}</button>
          ))}
        </div>
        <button className={s.refresh} disabled={busy} onClick={() => void load(key, range)}>{busy ? "Loading…" : "Refresh"}</button>
      </header>
      {error && <p role="alert" className={s.error}>{error}</p>}
      <dl className={s.tiles}>
        {tiles.map(([l, v, sub]) => <div key={l}><dt>{l}</dt><dd>{v}</dd><small>{sub}</small></div>)}
      </dl>
      <nav className={s.tabs} aria-label="Sections">
        {([["days", "By day"], ["where", "Where"], ["looks", "Characters"], ["people", "People"]] as [Tab, string][]).map(([id, l]) => (
          <button key={id} aria-pressed={tab === id} onClick={() => setTab(id)}>{l}</button>
        ))}
      </nav>
      <div className={s.grid}>
        <section className={s.days}>
          <header><h2>By day</h2>
            <div className={s.seg} role="group" aria-label="Measure">{METRICS.map((m) => <button key={m.id} aria-pressed={metric === m.id} onClick={() => setMetric(m.id)}>{m.label}</button>)}</div>
          </header>
          <DayChart key={`${r.from}${r.days.length}`} days={r.days} metric={metric} />
        </section>
        <section className={s.where}>
          <header><h2>Where from</h2>
            <div className={s.seg} role="group" aria-label="Group by">{([["countries", "Country"], ["cities", "Time zone"], ["sources", "Link"]] as const).map(([id, l]) => <button key={id} aria-pressed={where === id} onClick={() => setWhere(id)}>{l}</button>)}</div>
          </header>
          <div className={s.scroll}><Bars rows={whereRows} /></div>
        </section>
        <section className={s.looks}>
          <header><h2>Characters picked</h2></header>
          <div className={s.scroll}>
            <Bars rows={r.avatars.map((a) => ({ key: a.avatar, n: a.people, label: <span className={s.face}><PixelAvatar avatar={a.avatar} jersey={AVATAR_JERSEY} number={0} crop="head" scale={1} />{a.avatar}</span> }))} />
          </div>
        </section>
        <section className={s.people}>
          <header><h2>Latest players</h2></header>
          <div className={s.scroll}>
            {r.people.length ? (
              <table>
                <thead><tr><th>Player</th><th>From</th><th>Games</th><th>Played</th><th>Last game</th></tr></thead>
                <tbody>
                  {r.people.map((p, i) => (
                    <tr key={i}>
                      <td><span className={s.face}>{p.avatar && <PixelAvatar avatar={p.avatar} jersey={p.color ?? AVATAR_JERSEY} number={p.number ?? 0} crop="head" scale={1} />}{p.nickname ?? "Unknown"}</span></td>
                      <td>{p.country ? countryName(p.country) : "Unknown"}</td>
                      <td>{p.games}</td><td>{duration(p.seconds)}</td><td>{ago(p.lastAt)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            ) : <p className={s.empty}>Nobody has finished a game in this range yet.</p>}
          </div>
        </section>
      </div>
    </main>
  );
}
