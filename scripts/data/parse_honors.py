"""Extract NBA honors facts from cached Wikipedia wikitext.

Input:  data/raw/wikipedia/*.wiki (CC BY-SA 4.0 text; see docs/DATA.md)
Output: data/sources/honors.json (facts only: player, season, selection)

Run: python3 -I scripts/data/parse_honors.py
"""
from __future__ import annotations

import hashlib
import json
import re
import sys
from datetime import date
from pathlib import Path

ROOT = Path(__file__).resolve().parents[2]
RAW = ROOT / "data" / "raw" / "wikipedia"
OUT = ROOT / "data" / "sources" / "honors.json"


def strip_templates(text: str, names: tuple[str, ...]) -> str:
    """Remove {{name|...}} templates (brace-aware) for the given template names."""
    out = []
    i = 0
    lowered = text.lower()
    while i < len(text):
        if text.startswith("{{", i):
            head = lowered[i + 2 : i + 40]
            if any(head.startswith(n) for n in names):
                depth = 0
                j = i
                while j < len(text):
                    if text.startswith("{{", j):
                        depth += 1
                        j += 2
                    elif text.startswith("}}", j):
                        depth -= 1
                        j += 2
                        if depth == 0:
                            break
                    else:
                        j += 1
                i = j
                continue
        out.append(text[i])
        i += 1
    return "".join(out)


def strip_refs(text: str) -> str:
    text = re.sub(r"<ref[^>/]*/>", "", text)
    text = re.sub(r"<ref[^>]*>.*?</ref>", "", text, flags=re.S)
    return re.sub(r"<!--.*?-->", "", text, flags=re.S)


LINK = re.compile(r"\[\[([^\]|]+)(?:\|([^\]]+))?\]\]")


def parse_all_stars(text: str):
    text = strip_refs(text)
    rows = []
    # Each player row starts with "| ... {{sortname|First|Last...}}" and is a single line.
    for line in text.splitlines():
        m = re.search(r"\{\{sortname\|([^}]*)\}\}", line)
        if not m or "||" not in line:
            continue
        parts = m.group(1).split("|")
        positional = [p for p in parts if "=" not in p]
        named = dict(p.split("=", 1) for p in parts if "=" in p)
        first, last = positional[0], positional[1] if len(positional) > 1 else ""
        display = f"{first} {last}".strip()
        link_target = positional[2] if len(positional) > 2 and positional[2] else display
        if "dab" in named:
            link_target = f"{display} ({named['dab']})"
        cells = [c.strip() for c in line.split("||")]
        count = None
        for c in cells[1:3]:
            cm = re.search(r"(\d+)\s*$", c)
            if cm:
                count = int(cm.group(1))
                break
        years: list[int] = []
        if len(cells) > 2:
            sel = cells[2]
            sel = LINK.sub(lambda mm: mm.group(2) or mm.group(1), sel)
            sel = re.sub(r"\{\{[^}]*\}\}", "", sel)
            for seg in re.split(r"[;,]", sel):
                ym = re.findall(r"(\d{4})", seg)
                if len(ym) == 1:
                    years.append(int(ym[0]))
                elif len(ym) >= 2:
                    a, b = int(ym[0]), int(ym[1])
                    years.extend(y for y in range(a, b + 1) if y != 1999)  # no 1999 game (lockout)
        rows.append(
            {
                "name": display,
                "link": link_target,
                "count": count,
                "years": sorted(set(years)),
                "yearsMatchCount": count == len(set(years)),
            }
        )
    return rows


def parse_season_teams(text: str, honor: str):
    """Parse All-Defensive / All-Rookie season tables into (season_end, team, player)."""
    text = strip_refs(text)
    text = strip_templates(text, ("efn", "ref label", "flagicon", "refn", "sfn", "note"))
    out = []
    season = None
    for raw_row in text.split("\n|-"):
        row = raw_row.split("\n|}")[0]
        sm = re.search(r"\{\{nbay\|(\d{4})", row)
        if sm:
            season = int(sm.group(1)) + 1  # {{nbay|2014}} renders 2014–15 => season ending 2015
        if season is None:
            continue
        # Keep only body cells; drop the season cell text.
        row = re.sub(r"\{\{nbay\|[^}]*\}\}", "", row)
        lines = [l for l in row.split("\n") if l.startswith("|") and not l.startswith("|}")]
        if not lines:
            continue
        cells: list[str] = []
        for l in lines:
            for c in l[1:].split("||"):
                cells.append(c)
        # Cells alternate player, team (first team), player, team (second team).
        body = []
        for c in cells:
            c2 = re.sub(r"^\s*(rowspan|colspan|style|bgcolor|align)[^|]*\|", "", c.strip())
            c2 = re.sub(r"^\s*(rowspan|colspan|style|bgcolor|align)[^|]*\|", "", c2.strip())
            if not c2.strip() or "No second team" in c2:
                continue
            body.append(c2)
        links = []
        for c in body:
            m = LINK.search(c)
            if m:
                links.append((m.group(1).strip(), (m.group(2) or m.group(1)).strip()))
        players = links[0::2]
        for idx, (target, disp) in enumerate(players[:2]):
            out.append({"honor": honor, "season": season, "team": idx + 1, "link": target, "name": re.sub(r"'''", "", disp)})
    return out


def main() -> int:
    files = {
        "allStar": RAW / "List_of_NBA_All-Stars.wiki",
        "allDefensive": RAW / "NBA_All-Defensive_Team.wiki",
        "allRookie": RAW / "NBA_All-Rookie_Team.wiki",
    }
    for f in files.values():
        if not f.exists():
            print(f"missing {f}; run scripts/data/fetch_sources.sh", file=sys.stderr)
            return 1
    all_star = parse_all_stars(files["allStar"].read_text())
    all_def = parse_season_teams(files["allDefensive"].read_text(), "allDefensive")
    all_rook = parse_season_teams(files["allRookie"].read_text(), "allRookie")
    data = {
        "generatedOn": date.today().isoformat(),
        "license": "Facts extracted from English Wikipedia (CC BY-SA 4.0): 'List of NBA All-Stars', 'NBA All-Defensive Team', 'NBA All-Rookie Team'.",
        "sourceSha256": {k: hashlib.sha256(v.read_bytes()).hexdigest() for k, v in files.items()},
        "allStar": all_star,
        "allDefensive": all_def,
        "allRookie": all_rook,
    }
    OUT.parent.mkdir(parents=True, exist_ok=True)
    OUT.write_text(json.dumps(data, indent=1, ensure_ascii=False))
    bad = [r["name"] for r in all_star if not r["yearsMatchCount"]]
    print(f"allStar players={len(all_star)} yearMismatches={len(bad)} {bad[:10]}")
    for h, rows in (("allDefensive", all_def), ("allRookie", all_rook)):
        by = {}
        for r in rows:
            by.setdefault(r["season"], 0)
            by[r["season"]] += 1
        odd = {s: n for s, n in by.items() if n not in (10,) and s >= 1990}
        print(f"{h} rows={len(rows)} seasons={len(by)} odd(>=1990)={odd}")
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
