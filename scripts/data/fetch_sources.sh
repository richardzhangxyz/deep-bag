#!/usr/bin/env bash
# Downloads the raw inputs for the Deep Bag data index into data/raw (gitignored).
# Sources and licenses are documented in docs/DATA.md.
set -euo pipefail
cd "$(dirname "$0")/../.."
RAW=data/raw
mkdir -p "$RAW/wikipedia" "$RAW/nba_api"

# 1) hoopR-nba-data (CC BY 4.0). Pinned commit for reproducibility.
HOOPR_COMMIT="${HOOPR_COMMIT:-c8a16a59d0129d7f8eb767c48ac16d9cfa884c9c}"
if [ ! -d "$RAW/hoopR-nba-data/.git" ]; then
  git clone -q --filter=blob:none --no-checkout https://github.com/sportsdataverse/hoopR-nba-data "$RAW/hoopR-nba-data"
fi
(
  cd "$RAW/hoopR-nba-data"
  git fetch -q --depth 1 origin "$HOOPR_COMMIT" || true
  git checkout -q "$HOOPR_COMMIT" -- LICENSE nba/player_box/parquet nba/player_core/parquet
)

# 2) Wikipedia honors pages (CC BY-SA 4.0). Raw wikitext; facts are extracted by build_index.py.
UA="DeepBagDataImport/0.1 (trivia game data import)"
for page in List_of_NBA_All-Stars NBA_All-Defensive_Team NBA_All-Rookie_Team; do
  if [ ! -s "$RAW/wikipedia/$page.wiki" ]; then
    curl -sfL -A "$UA" -o "$RAW/wikipedia/$page.wiki" "https://en.wikipedia.org/w/index.php?title=$page&action=raw"
    sleep 2
  fi
done

# 3) nba_api static player list (MIT), used only as a historical name directory.
if [ ! -s "$RAW/nba_api/players.json" ]; then
  tmp=$(mktemp -d)
  python3 -m pip download -q --no-deps nba_api==1.12.0 -d "$tmp"
  python3 -I - "$tmp" "$RAW/nba_api/players.json" <<'PY'
import sys, zipfile, glob, json, ast
whl = glob.glob(sys.argv[1] + "/*.whl")[0]
src = zipfile.ZipFile(whl).read("nba_api/stats/library/data.py").decode()
start = src.index("players = [")
end = src.index("\n]", start) + 2
players = ast.literal_eval(src[start + len("players = "):end])
json.dump([{"id": p[0], "name": p[3], "active": p[4]} for p in players], open(sys.argv[2], "w"))
print("nba_api players:", len(players))
PY
  rm -rf "$tmp"
fi
echo "Sources ready in $RAW"
