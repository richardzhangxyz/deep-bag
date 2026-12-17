# Deep Bag data

Data version **2026.1**, frozen. Coverage: **1993–94 through 2025–26** (regular season and playoffs). The in-progress 2026–27 season is excluded, so answers can't change mid-season. The UI shows the coverage on every prompt.

## Sources and why

| Source | License | Used for |
| --- | --- | --- |
| [sportsdataverse/hoopR-nba-data](https://github.com/sportsdataverse/hoopR-nba-data), pinned commit `c8a16a5` | CC BY 4.0 | Every regular-season and playoff player box score since 1993–94 (`player_box`); player bio, birth country, college id, listed height and draft year/round/pick (`player_core`) |
| English Wikipedia: [List of NBA All-Stars](https://en.wikipedia.org/wiki/List_of_NBA_All-Stars), [NBA All-Defensive Team](https://en.wikipedia.org/wiki/NBA_All-Defensive_Team), [NBA All-Rookie Team](https://en.wikipedia.org/wiki/NBA_All-Rookie_Team) | CC BY-SA 4.0 | All-Star selections (count and years), All-Defensive and All-Rookie selections by season. Only facts are extracted (`data/sources/honors.json`). |
| [swar/nba_api](https://github.com/swar/nba_api) static player list (v1.12.0) | MIT | Names of every NBA player, used only so surname ambiguity checks cover the full history and pre-1994 players get a "before our coverage" message instead of a silent reject |

**Rejected:**
- **Basketball-Reference / Sports Reference.** Their [data use policy](https://www.sports-reference.com/data_use.html) prohibits scraping without permission and building tools from scraped data. Custom licensed datasets start at $1,000.
- **stats.nba.com via nba_api (live).** This is an unofficial API, and NBA.com's terms restrict reuse.
- **Kaggle mirrors.** Most are scraped from Basketball-Reference, and many have unclear licenses.
- **Wikidata (CC0).** It would be the cleanest license, but NBA honors coverage is too sparse. Only about 39 players carry an All-Defensive statement.

Individual sports facts aren't copyrightable in the US. We still use only openly licensed compilations and credit them in the app footer and README.

## Pipeline

```bash
pip install duckdb                     # one-time, for the import scripts
bash scripts/data/fetch_sources.sh     # downloads raw sources into data/raw (gitignored)
python3 -I scripts/data/parse_honors.py   # -> data/sources/honors.json
python3 -I scripts/data/build_index.py    # -> data/index/deepbag-2026.1.json
npm run audit:bank                     # -> docs/BANK_REPORT.md (+ spot checks)
```

Hand-maintained, versioned inputs:
- `data/sources/aliases.json`: nicknames and alternate names (Steph, Rip Hamilton, Shaq, Ron Artest…).
- `data/sources/colleges.json`: ESPN college ids for colleges used in prompts (Kentucky 96, Duke 150, North Carolina 153, Kansas 2305, UCLA 26). These were verified by spot checks (Anthony Davis → Kentucky, Kyrie Irving → Duke).
- `data/sources/overrides.json`: prominence overrides with reasons (currently Cooper Flagg), name mappings for honors, and disabled prompts.

The tests use a separate fixture (`test/fixtures/miniIndex.ts`) and never depend on live data, except `test/bank.real.test.ts`, which audits the real index.

## Definitions (shown on tap in-game)

- **Appearance:** in a box score with minutes, or stats if minutes are missing. DNPs don't count.
- **Teammate:** both players appeared for the same team in the same regular-season game.
- **Title:** appeared in at least one playoff game for that season's champion. The champion is the winner of the season's last playoff game.
- **Finals:** games between the two teams in the season's last playoff game.
- **Game 7:** the seventh game between the same two teams in one postseason.
- **Franchise:** ESPN team ids, which already merge relocations (Sonics → Thunder, Nets, Grizzlies). The original Charlotte Hornets (1988–2002) count as today's Charlotte franchise, following the NBA's own history.
- **Season averages:** at least 70% of that season's scheduled games (58 of 82, scaled for 1999, 2012, 2020 and 2021).
- **Lottery:** draft-year boundaries are 1985–88: 7, 1989: 9, 1990–94: 11, 1995: 13 (including the expansion picks), 1996–2004: 13, 2005+: 14. Players drafted before 1985 are excluded from "outside the lottery".
- **Undrafted:** no draft selection on record. Players who debuted before 1995–96 are excluded from that prompt because older ESPN draft data is incomplete.
- **Seven-footer:** ESPN listed height of 84 inches or more.

## Scoring (estimated Deep Bag score)

`prominence = 0.6 × percentile(career regular-season minutes in coverage) + 0.4 × percentile(All-Star selections)`, using midranks and a 0–1 scale over the covered player universe. Within each prompt's eligible pool, prominence is ranked again (0 = least prominent, 1 = most), and **points = 100 − round(90 × rank)**. Scores are precomputed in the index and frozen per data version. The UI labels them "estimated Deep Bag score" and never shows crowd percentages.

Documented adjustments:
- **Careers that began before 1993–94** have truncated minutes. When a player's first All-Star selection predates coverage, the All-Star percentile replaces the minutes percentile if it's higher. This fixes Drexler, Parish and similar players scoring as "Legendary".
- **Active multi-time All-Stars** (2+ selections, active in 2025–26) get the same proxy because their careers are still in progress. Without it, Shai Gilgeous-Alexander scored like a deep cut.
- **Cooper Flagg** is overridden to 0.9 prominence (2025 No. 1 pick; rookie minutes understate how well known he is).

**Recognizable proxy** (for the "2 × N recognizable names" rule): an All-Star, or 15,000+ covered regular-season minutes, or top-15% prominence.

## Known gaps

- Coverage starts in 1993–94. Older answers (Magic, Bird, Kareem) get a clear "played before Deep Bag's coverage" message. Career-total prompts (for example the seven-footer threes prompt) only count covered seasons, and the definition says so.
- Some honors rows on Wikipedia with tie notes may have been skipped. The audit lists unmatched names (currently Walter Herrmann's 2007 All-Rookie selection, because he has no ESPN box score match).
- Single-team prompts (for example "played for the Lakers") are intentionally left out of the default deck.
- Familiarity is a proxy, not survey data. Later calibration should use aggregated first guesses (`round_end` logs) as the brief suggests.
- Disputed answers are written to the JSON log (`type: "dispute"`) for human review. Nothing is auto-corrected.
