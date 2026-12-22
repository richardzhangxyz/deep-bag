"""Build the versioned Deep Bag data index from checked sources.

Inputs (see docs/DATA.md):
  data/raw/hoopR-nba-data/nba/player_box/parquet/*.parquet   CC BY 4.0 (ESPN box scores)
  data/raw/hoopR-nba-data/nba/player_core/parquet/*.parquet  CC BY 4.0 (ESPN player bio/draft)
  data/sources/honors.json      facts parsed from Wikipedia by parse_honors.py (CC BY-SA 4.0 source)
  data/raw/nba_api/players.json MIT, historical name directory only
  data/sources/aliases.json     hand-maintained nicknames/aliases (versioned)
  data/sources/overrides.json   hand-maintained score overrides and question tweaks (versioned)
  data/sources/colleges.json    ESPN college id -> name for the colleges used in prompts

Output:
  data/index/deepbag-<version>.json

Run: python3 -I scripts/data/build_index.py   (needs: pip install duckdb)
"""
from __future__ import annotations

import json
import math
import re
import sys
import unicodedata
from collections import defaultdict
from datetime import datetime, timezone
from pathlib import Path

import duckdb

ROOT = Path(__file__).resolve().parents[2]
RAW = ROOT / "data" / "raw"
SRC = ROOT / "data" / "sources"
OUT_DIR = ROOT / "data" / "index"

VERSION = "2026.1"
FIRST_SEASON = 1994  # 1993-94
LAST_SEASON = 2026  # 2025-26 (frozen; the in-progress 2026-27 season is excluded)


def season_label(s: int) -> str:
    return f"{s-1}–{str(s)[-2:]}"


COVERAGE_LABEL = f"{season_label(FIRST_SEASON)} through {season_label(LAST_SEASON)}"

# Current franchise names keyed by ESPN team id. Team 3 before 2003 is the original
# Charlotte Hornets, whose history the NBA assigns to today's Charlotte franchise (id 30).
FRANCHISE = {
    1: "Atlanta Hawks", 2: "Boston Celtics", 3: "New Orleans Pelicans", 4: "Chicago Bulls",
    5: "Cleveland Cavaliers", 6: "Dallas Mavericks", 7: "Denver Nuggets", 8: "Detroit Pistons",
    9: "Golden State Warriors", 10: "Houston Rockets", 11: "Indiana Pacers", 12: "LA Clippers",
    13: "Los Angeles Lakers", 14: "Miami Heat", 15: "Milwaukee Bucks", 16: "Minnesota Timberwolves",
    17: "Brooklyn Nets", 18: "New York Knicks", 19: "Orlando Magic", 20: "Philadelphia 76ers",
    21: "Phoenix Suns", 22: "Portland Trail Blazers", 23: "Sacramento Kings", 24: "San Antonio Spurs",
    25: "Oklahoma City Thunder", 26: "Utah Jazz", 27: "Washington Wizards", 28: "Toronto Raptors",
    29: "Memphis Grizzlies", 30: "Charlotte Hornets",
}

# Lottery size by draft year (non-playoff teams; 1995 includes the two expansion picks).
def lottery_size(year: int) -> int | None:
    if year < 1985:
        return None
    if year <= 1988:
        return 7
    if year == 1989:
        return 9
    if year <= 1995:
        return 11 if year < 1995 else 13
    if year <= 2004:
        return 13
    return 14


def norm(s: str) -> str:
    s = s.replace("đ", "d").replace("Đ", "D").replace("ł", "l").replace("ø", "o")
    s = unicodedata.normalize("NFKD", s)
    s = "".join(ch for ch in s if not unicodedata.combining(ch)).lower()
    s = s.replace("&", " and ")
    s = re.sub(r"[.'’`\-]", "", s)
    s = re.sub(r"[^a-z0-9 ]", " ", s)
    s = re.sub(r"\s+", " ", s).strip()
    # Join runs of single-letter initials: "p j brown" -> "pj brown"
    s = re.sub(r"\b([a-z]) (?=[a-z]\b)", r"\1", s)
    return s


SUFFIX = re.compile(r"\s+(jr|sr|ii|iii|iv|v)$")


def strip_suffix(n: str) -> str:
    return SUFFIX.sub("", n)


def midrank_pct(values: dict[str, float]) -> dict[str, float]:
    """Percentile in [0,1] using midranks for ties."""
    items = sorted(values.items(), key=lambda kv: kv[1])
    n = len(items)
    out: dict[str, float] = {}
    i = 0
    while i < n:
        j = i
        while j + 1 < n and items[j + 1][1] == items[i][1]:
            j += 1
        mid = (i + j) / 2
        for k in range(i, j + 1):
            out[items[k][0]] = mid / (n - 1) if n > 1 else 0.5
        i = j + 1
    return out


def main() -> int:
    pb_glob = str(RAW / "hoopR-nba-data/nba/player_box/parquet/*.parquet")
    core_glob = str(RAW / "hoopR-nba-data/nba/player_core/parquet/*.parquet")
    honors = json.loads((SRC / "honors.json").read_text())
    aliases_src = json.loads((SRC / "aliases.json").read_text())
    overrides = json.loads((SRC / "overrides.json").read_text())
    colleges = json.loads((SRC / "colleges.json").read_text())
    history = json.loads((RAW / "nba_api/players.json").read_text())

    db = duckdb.connect()
    db.execute(
        f"""
        create table box as
        select game_id, season, season_type as st, game_date as d, athlete_id as pid,
               athlete_display_name as name, team_id as tid,
               case when team_id = 3 and season <= 2002 then 30 else team_id end as fid,
               team_abbreviation as tab, opponent_team_id as oid, opponent_team_abbreviation as oab,
               coalesce(points,0) pts, coalesce(rebounds,0) reb, coalesce(assists,0) ast,
               coalesce(steals,0) stl, coalesce(blocks,0) blk,
               coalesce(three_point_field_goals_made,0) fg3, coalesce(minutes,0) mins,
               coalesce(starter,false) starter, team_winner as won
        from '{pb_glob}'
        where season between {FIRST_SEASON} and {LAST_SEASON}
          and season_type in (2,3) and team_id between 1 and 30 and opponent_team_id between 1 and 30
          and not coalesce(did_not_play,false)
          and (minutes > 0 or (minutes is null and (coalesce(points,0)+coalesce(rebounds,0)+coalesce(assists,0)+coalesce(field_goals_attempted,0)) > 0))
        """
    )
    db.execute(
        f"""
        create table core as
        select * exclude (rn) from (
          select *, row_number() over (partition by athlete_id order by season desc) rn
          from '{core_glob}') where rn = 1
        """
    )

    # ---- player directory -------------------------------------------------
    rows = db.execute(
        """
        select b.pid, any_value(b.name) name, min(b.season) s0, max(b.season) s1,
               sum(case when b.st=2 then b.mins else 0 end) rs_min,
               count(*) filter (where b.st=2) rs_g
        from box b group by b.pid
        """
    ).fetchall()
    core = {r[0]: r for r in db.execute(
        "select athlete_id, first_name, last_name, full_name, birth_country, college_id, draft_year, draft_round, draft_selection, height, date_of_birth from core"
    ).fetchall()}

    players: dict[str, dict] = {}
    for pid, name, s0, s1, rs_min, rs_g in rows:
        c = core.get(pid)
        full = (c[3] if c and c[3] else name).strip()
        first = c[1] if c and c[1] else full.split(" ")[0]
        last = c[2] if c and c[2] else " ".join(full.split(" ")[1:])
        players[str(pid)] = {
            "id": str(pid), "name": full, "first": first, "last": last,
            "from": s0, "to": s1, "rsMin": round(rs_min or 0), "rsG": rs_g,
            "country": (c[4] if c else None), "collegeId": (c[5] if c else None),
            "draftYear": (c[6] if c else None), "draftRound": (c[7] if c else None),
            "draftPick": (c[8] if c else None), "height": (c[9] if c else None),
            "dob": (c[10] if c else None), "aliases": [],
        }

    # ---- name index for matching wiki honors / aliases ---------------------
    by_norm: dict[str, list[str]] = defaultdict(list)
    for p in players.values():
        by_norm[norm(p["name"])].append(p["id"])
    by_norm_ns: dict[str, list[str]] = defaultdict(list)
    for p in players.values():
        by_norm_ns[strip_suffix(norm(p["name"]))].append(p["id"])

    honor_alias = {norm(k): v for k, v in overrides.get("honorNameMap", {}).items()}
    alias_names = {norm(k): v for k, v in aliases_src["aliases"].items()}

    def resolve(name: str, link: str | None = None) -> str | None:
        key = norm(name)
        for hk in (key, norm(link) if link else None):
            if hk and hk in honor_alias:
                target = honor_alias[hk]
                return resolve(target.split(":", 1)[1]) if target.startswith("__resolve__:") else target
        cands = by_norm.get(key) or by_norm_ns.get(strip_suffix(key)) or []
        if link:
            lk = norm(re.sub(r"\s*\(.*\)$", "", link))
            if not cands:
                cands = by_norm.get(lk) or by_norm_ns.get(strip_suffix(lk)) or []
            ym = re.search(r"born (\d{4})", link)
            if ym and len(cands) > 1:
                cands = [c for c in cands if (players[c]["dob"] or "").startswith(ym.group(1))] or cands
        if len(cands) == 1:
            return cands[0]
        if not cands and key in alias_names and norm(alias_names[key]) != key:
            return resolve(alias_names[key])
        return None

    unmatched: list[str] = []
    ambiguous_honors: list[str] = []

    all_star: dict[str, dict] = {}
    for r in honors["allStar"]:
        pid = resolve(r["name"], r["link"])
        if pid is None:
            # Players whose careers ended before 1993-94 are expected to be absent.
            if any(y >= FIRST_SEASON for y in r["years"]):
                unmatched.append(f"All-Star: {r['name']} {r['years'][:3]}")
            continue
        all_star[pid] = {"count": r["count"], "years": r["years"]}

    season_honor: dict[str, dict[str, list[tuple[int, int]]]] = {"allDefensive": defaultdict(list), "allRookie": defaultdict(list)}
    for key in ("allDefensive", "allRookie"):
        for r in honors[key]:
            if r["season"] < FIRST_SEASON - 10:
                continue
            pid = resolve(r["name"], r["link"])
            if pid is None:
                if r["season"] >= FIRST_SEASON and len(r["name"].split()) >= 2 and r["name"][0].isupper():
                    unmatched.append(f"{key}: {r['name']} {r['season']}")
                continue
            season_honor[key][pid].append((r["season"], r["team"]))

    # ---- aliases ----------------------------------------------------------
    for alias, target in aliases_src["aliases"].items():
        pid = resolve(target)
        if pid is None:
            unmatched.append(f"alias target: {target}")
            continue
        players[pid]["aliases"].append(alias)

    # ---- prominence -------------------------------------------------------
    min_pct = midrank_pct({k: p["rsMin"] for k, p in players.items()})
    as_pct = midrank_pct({k: (all_star.get(k, {}).get("count") or 0) for k in players})
    for k, p in players.items():
        p["allStar"] = all_star.get(k, {}).get("count") or 0
        mp = min_pct[k]
        # Careers that began before coverage have truncated minutes. When the player's first
        # All-Star selection predates coverage, use the All-Star percentile as the minutes proxy.
        if k in all_star and all_star[k]["years"] and all_star[k]["years"][0] < FIRST_SEASON:
            mp = max(mp, as_pct[k])
            p["preCoverageCareer"] = True
        # Careers still in progress are truncated at the other end. Active multi-time All-Stars
        # get the same proxy so current stars don't score like deep cuts.
        elif p["to"] >= LAST_SEASON and p["allStar"] >= 2:
            mp = max(mp, as_pct[k])
        prom = 0.6 * mp + 0.4 * as_pct[k]
        ov = overrides.get("prominence", {}).get(p["name"])
        if ov is not None:
            prom = ov["value"]
            p["prominenceOverride"] = ov["reason"]
        p["prom"] = round(prom, 4)
    # Recognizable proxy (documented in docs/DATA.md): All-Star, or 15k+ covered RS minutes,
    # or top-15% prominence.
    for p in players.values():
        p["rec"] = bool(p["allStar"] >= 1 or p["rsMin"] >= 15000 or p["prom"] >= 0.85)

    # ---- helpers for questions -------------------------------------------
    def q(sql: str):
        return db.execute(sql).fetchall()

    def fmt_date(d) -> str:
        return d.strftime("%b %-d, %Y")

    team_season_games = {s: g for s, g in q(
        "select season, max(g) from (select season, tid, count(distinct game_id) g from box where st=2 group by all) group by season"
    )}

    # Season aggregates (RS)
    db.execute(
        """
        create table seas as
        select pid, season, count(distinct game_id) g, sum(pts) pts, sum(reb) reb, sum(ast) ast,
               sum(fg3) fg3, sum(stl) stl, sum(blk) blk, count(*) filter (where starter) gs,
               string_agg(distinct tab, '/') teams
        from box where st=2 group by pid, season
        """
    )
    season_min_games = {s: math.ceil(0.7 * g) for s, g in team_season_games.items()}
    db.execute("create table smin as select * from (values " + ",".join(f"({s},{g})" for s, g in season_min_games.items()) + ") t(season, ming)")

    # Champions: winner of the last playoff game each season.
    champs = {s: (tid, fid) for s, tid, fid in q(
        "select season, tid, fid from box where st=3 and won qualify row_number() over (partition by season order by d desc, game_id desc)=1"
    )}
    finals = {}
    for s, (tid, _fid) in champs.items():
        opp = q(f"select oid from box where st=3 and season={s} and tid={tid} order by d desc limit 1")[0][0]
        finals[s] = (tid, opp)

    questions: list[dict] = []

    def add(qid, family, prompt, definition, elig: dict[str, str], broad=True, intersection=False, single_team=False, notes=None, no_penalty=False):
        elig = {k: v for k, v in elig.items() if k in players}
        # Hand-checked additions for known gaps in the source data (overrides.json "extraEligible").
        for name, ev in overrides.get("extraEligible", {}).get(qid, {}).items():
            pid = resolve(name)
            if pid and pid in players:
                elig[pid] = ev
        questions.append({
            "id": qid, "family": family, "prompt": prompt, "definition": definition,
            "broad": broad, "intersection": intersection, "singleTeam": single_team,
            "eligible": elig, "notes": notes,
        } | ({"noPenalty": True} if no_penalty else {}))

    cov = f"Counts {COVERAGE_LABEL}."

    # Big nights (regular season single games)
    def big_night(qid, cond, label, prompt, stat_expr):
        res = q(f"""
            select pid, {stat_expr} v, d, tab, oab, count(*) over (partition by pid) n
            from box where st=2 and {cond}
            qualify row_number() over (partition by pid order by {stat_expr} desc, d) = 1
        """)
        elig = {str(pid): f"{v} {label} for {tab} vs {oab}, {fmt_date(d)}" + (f" ({n} such games)" if n > 1 else "") for pid, v, d, tab, oab, n in res}
        add(qid, "Big nights", prompt, f"Regular-season NBA game. {cov}", elig)

    big_night("pts40", "pts>=40", "pts", "Name someone who scored 40+ points in a regular-season game.", "pts")
    big_night("reb20", "reb>=20", "reb", "Name someone who grabbed 20+ rebounds in a regular-season game.", "reb")
    big_night("threes8", "fg3>=8", "threes", "Name someone who made 8+ threes in a regular-season game.", "fg3")
    big_night("ast15", "ast>=15", "ast", "Name someone who dished 15+ assists in a regular-season game.", "ast")
    big_night("blk7", "blk>=7", "blk", "Name someone who blocked 7+ shots in a regular-season game.", "blk")
    big_night("pts50", "pts>=50", "pts", "Name someone who scored 50+ points in a regular-season game.", "pts")
    big_night("stl6", "stl>=6", "stl", "Name someone who had 6+ steals in a regular-season game.", "stl")
    big_night("bench30", "pts>=30 and not starter", "pts off the bench", "Name someone who scored 30+ off the bench in a regular-season game.", "pts")
    res = q("""
        select pid, pts, reb, d, tab, oab, count(*) over (partition by pid) n from box
        where st=2 and pts>=20 and reb>=20
        qualify row_number() over (partition by pid order by d)=1
    """)
    add("twenty20", "Big nights", "Name someone who had a 20-point, 20-rebound game.",
        f"At least 20 points and 20 rebounds in one regular-season game. {cov}",
        {str(pid): f"{p} pts, {r} reb for {t} vs {o}, {fmt_date(d)}" + (f" ({n} total)" if n > 1 else "") for pid, p, r, d, t, o, n in res})
    res = q("""
        select pid, pts, reb, ast, d, tab, oab, count(*) over (partition by pid) n from box
        where st=2 and ((pts>=10)::int + (reb>=10)::int + (ast>=10)::int + (stl>=10)::int + (blk>=10)::int) >= 3
        qualify row_number() over (partition by pid order by d)=1
    """)
    add("tripdub", "Big nights", "Name someone who recorded a triple-double in a regular-season game.",
        f"Double figures in three of points, rebounds, assists, steals, blocks in one regular-season game. {cov}",
        {str(pid): f"{p}/{r}/{a} for {t} vs {o}, {fmt_date(d)}" + (f" ({n} total)" if n > 1 else "") for pid, p, r, a, d, t, o, n in res})

    # Season milestones (RS)
    def season_ms(qid, cond, prompt, definition, ev_expr, need_min=True):
        join = "join smin using (season)" if need_min else ""
        mincond = "and g >= ming" if need_min else ""
        res = q(f"""
            select pid, season, {ev_expr} ev, teams, count(*) over (partition by pid) n from seas {join}
            where {cond} {mincond}
            qualify row_number() over (partition by pid order by {ev_expr} desc)=1
        """)
        elig = {str(pid): f"{ev} in {season_label(s)} ({teams})" + (f", {n} seasons" if n > 1 else "") for pid, s, ev, teams, n in res}
        add(qid, "Season milestones", prompt, definition + f" {cov}", elig)

    min_rule = "Minimum 70% of the season's scheduled games (58 of 82)."
    season_ms("ppg20", "pts*1.0/g >= 20", "Name someone who averaged 20+ points in a season.", f"Regular season. {min_rule}", "round(pts*1.0/g,1) || ' ppg'")
    season_ms("rpg10", "reb*1.0/g >= 10", "Name someone who averaged 10+ rebounds in a season.", f"Regular season. {min_rule}", "round(reb*1.0/g,1) || ' rpg'")
    season_ms("apg8", "ast*1.0/g >= 8", "Name someone who averaged 8+ assists in a season.", f"Regular season. {min_rule}", "round(ast*1.0/g,1) || ' apg'")
    season_ms("threes150", "fg3 >= 150", "Name someone who made 150+ threes in a season.", "Regular-season total for one season, all teams combined.", "fg3 || ' threes'", need_min=False)
    season_ms("ppg25", "pts*1.0/g >= 25", "Name someone who averaged 25+ points in a season.", f"Regular season. {min_rule}", "round(pts*1.0/g,1) || ' ppg'")
    season_ms("apg10", "ast*1.0/g >= 10", "Name someone who averaged 10+ assists in a season.", f"Regular season. {min_rule}", "round(ast*1.0/g,1) || ' apg'")
    season_ms("spg2", "stl*1.0/g >= 2", "Name someone who averaged 2+ steals in a season.", f"Regular season. {min_rule}", "round(stl*1.0/g,1) || ' spg'")
    season_ms("bpg2", "blk*1.0/g >= 2.5", "Name someone who averaged 2.5+ blocks in a season.", f"Regular season. {min_rule}", "round(blk*1.0/g,1) || ' bpg'")
    season_ms("pts2000", "pts >= 2000", "Name someone who scored 2,000+ points in a season.", "Regular-season total for one season, all teams combined.", "pts || ' points'", need_min=False)
    season_ms("gs82", "gs >= 82", "Name someone who started all 82 games in a season.", "82 regular-season starts in one season, all teams combined.", "gs || ' starts'", need_min=False)

    # Teammates (shared a regular-season game on the same side)
    def teammates(qid, star_name, prompt_name):
        sid = resolve(star_name)
        if sid is None:
            return
        res = q(f"""
            select b.pid, count(distinct b.game_id) g, min(b.season) s0, max(b.season) s1, string_agg(distinct b.tab, '/') teams
            from box b join box s on s.game_id=b.game_id and s.tid=b.tid and s.pid={sid}
            where b.st=2 and b.pid<>{sid} group by b.pid
        """)
        elig = {str(pid): f"{g} games together ({teams}, {season_label(s0)}" + (f" to {season_label(s1)})" if s1 != s0 else ")") for pid, g, s0, s1, teams in res}
        add(qid, "Teammates", f"Name a regular-season teammate of {prompt_name}.",
            f"Both players appeared for the same team in the same regular-season game. {cov}", elig)

    teammates("tm_lebron", "LeBron James", "LeBron James")
    teammates("tm_curry", "Stephen Curry", "Steph Curry")
    teammates("tm_durant", "Kevin Durant", "Kevin Durant")
    teammates("tm_shaq", "Shaquille O'Neal", "Shaquille O'Neal")
    teammates("tm_kobe", "Kobe Bryant", "Kobe Bryant")
    teammates("tm_duncan", "Tim Duncan", "Tim Duncan")
    teammates("tm_dirk", "Dirk Nowitzki", "Dirk Nowitzki")
    teammates("tm_harden", "James Harden", "James Harden")
    teammates("tm_cp3", "Chris Paul", "Chris Paul")
    for star in ["Giannis Antetokounmpo", "Nikola Jokic", "Kawhi Leonard", "Russell Westbrook", "Kevin Garnett", "Dwyane Wade",
                 "Carmelo Anthony", "Damian Lillard", "Allen Iverson", "Paul Pierce", "Steve Nash", "Luka Doncic", "Anthony Davis", "Vince Carter"]:
        teammates("tm_" + re.sub(r"[^a-z]", "", star.lower().split()[-1]), star, star)

    # Draft stories (draft facts from ESPN player_core)
    def draft_ev(p):
        return f"{p['draftYear']} draft, round {p['draftRound']}, pick {p['draftPick']}"

    add("draft_r2", "Draft stories", "Name a second-round pick who played in the NBA.",
        f"Drafted in round 2 or later. Played at least one game {COVERAGE_LABEL}.",
        {k: draft_ev(p) for k, p in players.items() if (p["draftRound"] or 0) >= 2})
    started_undrafted = {str(pid): f"{n} career starts" for pid, n in q("select pid, count(*) from box where starter group by pid")}
    # Undrafted = no draft year recorded AND entered the league in 1995 or later (older players may simply lack draft data).
    add("draft_undrafted_start", "Draft stories", "Name an undrafted player who started an NBA game.",
        f"Undrafted (no draft selection on record) and started at least one regular-season or playoff game. Players who debuted before 1994-95 are excluded because their draft data is incomplete. {cov}",
        {k: f"Undrafted; {started_undrafted[k]}" for k, p in players.items() if p["draftYear"] is None and p["from"] >= 1996 and k in started_undrafted})
    def outside_lottery(p):
        if not p["draftYear"] or not p["draftPick"]:
            return False
        ls = lottery_size(p["draftYear"])
        return ls is not None and (p["draftRound"] or 1) >= 1 and (p["draftRound"] > 1 or p["draftPick"] > ls)
    add("draft_late_allstar", "Draft stories", "Name a player drafted outside the lottery who became an All-Star.",
        "Drafted after that year's lottery picks (1985+: 7, 1989: 9, 1990-94: 11, 1995-2004: 13, 2005+: 14) and selected to at least one All-Star team.",
        {k: f"{draft_ev(p)}; {p['allStar']}x All-Star" for k, p in players.items() if outside_lottery(p) and p["allStar"] >= 1},
        broad=True, intersection=True)
    fr_count = {str(pid): (n, names) for pid, n, names in q("select pid, count(distinct fid), string_agg(distinct tab, '/') from box group by pid")}
    add("draft_top5_3fr", "Draft stories", "Name a top-five pick who played for three or more franchises.",
        f"Top-five pick in any draft; appeared for 3+ franchises {COVERAGE_LABEL}.",
        {k: f"{draft_ev(p)}; {fr_count[k][0]} franchises ({fr_count[k][1]})" for k, p in players.items()
         if p["draftRound"] == 1 and (p["draftPick"] or 99) <= 5 and k in fr_count and fr_count[k][0] >= 3},
        intersection=True)
    add("draft_no1", "Draft stories", "Name a No. 1 overall draft pick.",
        f"First pick of any NBA draft. Played at least one game {COVERAGE_LABEL}.",
        {k: draft_ev(p) for k, p in players.items() if p["draftRound"] == 1 and p["draftPick"] == 1})

    # Playoffs
    res = q("""select pid, pts, d, tab, oab, count(*) over (partition by pid) n from box where st=3 and pts>=30
               qualify row_number() over (partition by pid order by pts desc, d)=1""")
    add("po_30", "Playoffs", "Name someone who scored 30+ in a playoff game.", f"NBA playoff game. {cov}",
        {str(pid): f"{p} pts for {t} vs {o}, {fmt_date(d)}" + (f" ({n} such games)" if n > 1 else "") for pid, p, d, t, o, n in res})
    # Game 7s: 7th playoff game between the same two teams in a season.
    res = q("""
        with g as (select distinct season, game_id, d, least(tid,oid) a, greatest(tid,oid) b from box where st=3),
        n as (select *, row_number() over (partition by season,a,b order by d, game_id) gn from g)
        select b.pid, n.season, b.tab, b.oab, count(*) over (partition by b.pid) cnt from n join box b using (game_id)
        where n.gn=7 qualify row_number() over (partition by b.pid order by n.season desc)=1
    """)
    add("po_game7", "Playoffs", "Name someone who played in a playoff Game 7.", f"Appeared in a seventh game of an NBA playoff series. {cov}",
        {str(pid): f"Game 7, {t} vs {o}, {season_label(s)}" + (f" ({c} Game 7s)" if c > 1 else "") for pid, s, t, o, c in res})
    champ_rows = defaultdict(list)
    for s, (tid, fid) in champs.items():
        for (pid, tab) in q(f"select distinct pid, tab from box where st=3 and season={s} and tid={tid}"):
            champ_rows[str(pid)].append((s, tab))
    def rings_ev(k):
        r = sorted(champ_rows[k])
        return f"{len(r)} title{'s' if len(r)>1 else ''}: " + ", ".join(f"{t} {season_label(s)}" for s, t in r)
    add("po_title", "Playoffs", "Name someone who won an NBA title.",
        f"Appeared in at least one playoff game for that season's champion. {cov}",
        {k: rings_ev(k) for k in champ_rows})
    finals_fr = defaultdict(set)
    finals_ev = defaultdict(list)
    for s, (t1, t2) in finals.items():
        for pid, fid, tab in q(f"""select distinct b.pid, b.fid, b.tab from box b where st=3 and season={s} and
                ((tid={t1} and oid={t2}) or (tid={t2} and oid={t1}))"""):
            finals_fr[str(pid)].add(fid)
            finals_ev[str(pid)].append(f"{tab} {season_label(s)}")
    add("po_finals_2fr", "Playoffs", "Name someone who played in the NBA Finals for two different franchises.",
        f"Appeared in NBA Finals games for at least two franchises. {cov}",
        {k: "Finals: " + ", ".join(sorted(set(finals_ev[k]))) for k, f in finals_fr.items() if len(f) >= 2}, intersection=True)
    add("po_finals", "Playoffs", "Name someone who played in the NBA Finals.", f"Appeared in at least one NBA Finals game. {cov}",
        {k: "Finals: " + ", ".join(sorted(set(v))[:4]) + ("…" if len(set(v)) > 4 else "") for k, v in finals_ev.items()})

    # Honors
    def as_ev(k):
        a = all_star[k]
        ys = a["years"]
        return f"{a['count']}x All-Star ({ys[0]}" + (f"–{ys[-1]})" if len(ys) > 1 else ")")
    add("hon_allstar", "Honors", "Name an NBA All-Star.", f"Selected to at least one NBA All-Star team. Player must have played {COVERAGE_LABEL}.",
        {k: as_ev(k) for k in all_star})
    add("hon_allstar_once", "Honors", "Name someone who made exactly one All-Star team.", f"Exactly one All-Star selection in their career. Player must have played {COVERAGE_LABEL}.",
        {k: f"1x All-Star ({all_star[k]['years'][0]})" for k in all_star if all_star[k]["count"] == 1})
    def season_honor_ev(key, label):
        out = {}
        for k, lst in season_honor[key].items():
            lst = sorted(lst)
            out[k] = f"{label}: " + ", ".join(f"{season_label(s)} ({'1st' if t==1 else '2nd'})" for s, t in lst[:4]) + ("…" if len(lst) > 4 else "")
        return out
    add("hon_alldef", "Honors", "Name someone who made an All-Defensive team.", f"First or second team, any season. Player must have played {COVERAGE_LABEL}.",
        season_honor_ev("allDefensive", "All-Defensive"))
    add("hon_allrookie", "Honors", "Name someone who made an All-Rookie team.", f"First or second team. Player must have played {COVERAGE_LABEL}.",
        season_honor_ev("allRookie", "All-Rookie"))

    # Journeys
    add("jr_5fr", "Journeys", "Name someone who played for five or more franchises.",
        f"Appeared in a game for 5+ different franchises (relocations count as one franchise). {cov}",
        {k: f"{n} franchises: {names}" for k, (n, names) in fr_count.items() if n >= 5})
    def both(qid, f1, f2, n1, n2):
        res = q(f"""select pid, min(season) filter (where fid={f1}), min(season) filter (where fid={f2}) from box
                    group by pid having count(*) filter (where fid={f1})>0 and count(*) filter (where fid={f2})>0""")
        add(qid, "Journeys", f"Name someone who played for both the {n1} and the {n2}.",
            f"Appeared in a game for each franchise (relocations count as the same franchise). {cov}",
            {str(pid): f"{n1} from {season_label(a)}, {n2} from {season_label(b)}" for pid, a, b in res}, intersection=True)
    both("jr_knicks_mavs", 18, 6, "Knicks", "Mavericks")
    both("jr_lakers_celtics", 13, 2, "Lakers", "Celtics")
    both("jr_heat_cavs", 14, 5, "Heat", "Cavaliers")
    both("jr_bulls_warriors", 4, 9, "Bulls", "Warriors")
    both("jr_spurs_rockets", 24, 10, "Spurs", "Rockets")
    both("jr_suns_lakers", 21, 13, "Suns", "Lakers")
    both("jr_nets_knicks", 17, 18, "Nets", "Knicks")
    both("jr_clippers_lakers", 12, 13, "Clippers", "Lakers")
    both("jr_pistons_bulls", 8, 4, "Pistons", "Bulls")
    both("jr_thunder_rockets", 25, 10, "Thunder (or SuperSonics)", "Rockets")
    both("jr_raptors_nuggets", 28, 7, "Raptors", "Nuggets")
    res = q("""
        with s as (select pid, season, fid, min(d) d0 from box group by all),
        o as (select *, lag(fid) over (partition by pid order by d0) prev from s),
        stints as (select pid, fid, season from o where prev is null or prev<>fid),
        c as (select pid, fid, count(*) n, min(season) s0, max(season) s1 from stints group by all having count(*)>=2)
        select pid, fid, s0, s1 from c qualify row_number() over (partition by pid order by s1 desc)=1
    """)
    add("jr_return", "Journeys", "Name someone who left a team and later returned to it.",
        f"Played for a franchise, then another franchise, then the first franchise again. {cov}",
        {str(pid): f"{FRANCHISE[fid]}: first stint {season_label(s0)}, back by {season_label(s1)}" for pid, fid, s0, s1 in res})

    # Basketball roots
    for cid_str, cname in colleges.items():
        cid = int(cid_str)
        slug = re.sub(r"[^a-z]", "", cname.lower())[:12]
        add(f"col_{slug}", "Basketball roots", f"Name an NBA player who played college ball at {cname}.",
            f"College listed as {cname} in the ESPN player record. Played {COVERAGE_LABEL}.",
            {k: f"College: {cname}" for k, p in players.items() if p["collegeId"] == cid})
    add("born_outside_us", "Basketball roots", "Name an NBA player born outside the United States.",
        f"Birth country is not the USA in the ESPN player record. Played {COVERAGE_LABEL}.",
        {k: f"Born in {p['country']}" for k, p in players.items() if p["country"] and p["country"] not in ("USA", "United States")}, no_penalty=True)

    for country, label in [("Canada", "Canada"), ("France", "France"), ("Australia", "Australia")]:
        add(f"born_{country.lower()}", "Basketball roots", f"Name an NBA player born in {label}.",
            f"Birth country listed as {label} in the ESPN player record. Played {COVERAGE_LABEL}.",
            {k: f"Born in {p['country']}" for k, p in players.items() if p["country"] == country}, no_penalty=True)
    for yr in (1996, 2003, 2009, 2018):
        add(f"draft_{yr}", "Draft stories", f"Name a player from the {yr} NBA draft.",
            f"Selected in the {yr} draft (either round). Played at least one game {COVERAGE_LABEL}.",
            {k: draft_ev(p) for k, p in players.items() if p["draftYear"] == yr})

    # Playoff big nights
    res = q("""
        select pid, pts, reb, ast, d, tab, oab, count(*) over (partition by pid) n from box
        where st=3 and ((pts>=10)::int + (reb>=10)::int + (ast>=10)::int + (stl>=10)::int + (blk>=10)::int) >= 3
        qualify row_number() over (partition by pid order by d)=1
    """)
    add("po_tripdub", "Playoffs", "Name someone who had a triple-double in a playoff game.",
        f"Double figures in three of points, rebounds, assists, steals, blocks in one playoff game. {cov}",
        {str(pid): f"{p}/{r}/{a} for {t} vs {o}, {fmt_date(d)}" + (f" ({n} total)" if n > 1 else "") for pid, p, r, a, d, t, o, n in res})
    res = q("""select pid, fg3, d, tab, oab, count(*) over (partition by pid) n from box where st=3 and fg3>=6
               qualify row_number() over (partition by pid order by fg3 desc, d)=1""")
    add("po_threes6", "Playoffs", "Name someone who made 6+ threes in a playoff game.", f"NBA playoff game. {cov}",
        {str(pid): f"{v} threes for {t} vs {o}, {fmt_date(d)}" + (f" ({n} such games)" if n > 1 else "") for pid, v, d, t, o, n in res})

    # Intersections
    add("x_allstar_title", "Intersections", "Name an All-Star who also won an NBA title.",
        f"At least one All-Star selection and a title (appeared in the playoffs for the champion). Can be different seasons. Title {cov}",
        {k: f"{as_ev(k)}; {rings_ev(k)}" for k in all_star if k in champ_rows}, intersection=True)
    add("x_ring_alldef", "Intersections", "Name someone with a ring and an All-Defensive selection.",
        f"Any All-Defensive team plus a title. Can be different seasons. Title {cov}",
        {k: f"{season_honor_ev('allDefensive','All-Defensive')[k]}; {rings_ev(k)}" for k in season_honor["allDefensive"] if k in champ_rows}, intersection=True)
    add("x_r2_title", "Intersections", "Name a second-round pick who won a title.",
        f"Drafted in round 2+ and appeared in the playoffs for a champion. {cov}",
        {k: f"{draft_ev(p)}; {rings_ev(k)}" for k, p in players.items() if (p["draftRound"] or 0) >= 2 and k in champ_rows}, intersection=True)
    threes = {str(pid): n for pid, n in q("select pid, sum(fg3) from box where st=2 group by pid")}
    add("x_7ft_100threes", "Intersections", "Name a seven-footer who made 100+ career threes.",
        f"Listed height 7'0\" or taller (ESPN) and 100+ regular-season threes {COVERAGE_LABEL}.",
        {k: f"Listed {int(p['height'])//12}'{int(p['height'])%12}\"; {threes[k]} threes" for k, p in players.items()
         if (p["height"] or 0) >= 84 and threes.get(k, 0) >= 100}, intersection=True)

    # ---- disable/tweak questions per overrides ----------------------------
    disabled = set(overrides.get("disabledQuestions", {}).keys())
    for qq in questions:
        if qq["id"] in disabled:
            qq["disabled"] = overrides["disabledQuestions"][qq["id"]]
        for qid, cfg in overrides.get("questionFlags", {}).items():
            if qq["id"] == qid:
                qq.update(cfg)

    # ---- scoring: rank prominence inside each pool ------------------------
    for qq in questions:
        pool = qq["eligible"]
        ranks = midrank_pct({k: players[k]["prom"] for k in pool}) if len(pool) > 1 else {k: 0.5 for k in pool}
        qq["eligible"] = {k: [100 - round(90 * ranks[k]), ev] for k, ev in pool.items()}
        qq["poolSize"] = len(pool)
        qq["recognizable"] = sum(1 for k in pool if players[k]["rec"])

    # ---- historical directory (names only; pre-coverage players) ---------
    covered_norm = {norm(p["name"]) for p in players.values()} | {strip_suffix(norm(p["name"])) for p in players.values()}
    hist = sorted({h["name"] for h in history if norm(h["name"]) not in covered_norm})

    out_players = []
    for p in sorted(players.values(), key=lambda x: x["name"]):
        out_players.append({k: p[k] for k in ("id", "name", "first", "last", "from", "to", "rsMin", "allStar", "prom", "rec", "aliases")
                            } | ({"override": p["prominenceOverride"]} if "prominenceOverride" in p else {}))

    data = {
        "meta": {
            "version": VERSION,
            "firstSeason": FIRST_SEASON, "lastSeason": LAST_SEASON,
            "coverageLabel": COVERAGE_LABEL,
            "generatedAt": datetime.now(timezone.utc).isoformat(timespec="seconds"),
            "sources": [
                {"name": "hoopR-nba-data (SportsDataverse)", "url": "https://github.com/sportsdataverse/hoopR-nba-data", "license": "CC BY 4.0", "use": "box scores, player bio, draft, college, height"},
                {"name": "English Wikipedia", "url": "https://en.wikipedia.org/wiki/List_of_NBA_All-Stars", "license": "CC BY-SA 4.0 (facts extracted)", "use": "All-Star, All-Defensive, All-Rookie selections"},
                {"name": "nba_api static player list", "url": "https://github.com/swar/nba_api", "license": "MIT", "use": "historical name directory for ambiguity and coverage messages"},
            ],
            "scoring": "Estimated Deep Bag score: prominence = 0.6 x percentile(career RS minutes in coverage) + 0.4 x percentile(All-Star selections); points = 100 - round(90 x rank of prominence within the prompt pool).",
        },
        "players": out_players,
        "historicalNames": hist,
        "questions": questions,
        "build": {"unmatchedHonors": unmatched},
    }
    OUT_DIR.mkdir(parents=True, exist_ok=True)
    out = OUT_DIR / f"deepbag-{VERSION}.json"
    out.write_text(json.dumps(data, ensure_ascii=False, separators=(",", ":")))
    print(f"wrote {out} ({out.stat().st_size/1e6:.1f} MB): players={len(out_players)} questions={len(questions)} historical={len(hist)}")
    for qq in questions:
        print(f"  {qq['id']:24s} {qq['family']:18s} pool={qq['poolSize']:5d} rec={qq['recognizable']:4d}{'  DISABLED' if qq.get('disabled') else ''}")
    print(f"unmatched honors ({len(unmatched)}):", unmatched[:40])
    return 0


if __name__ == "__main__":
    sys.exit(main())
