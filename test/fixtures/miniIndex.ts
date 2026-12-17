import type { DataIndex, IndexPlayer, IndexQuestion } from "../../src/data/bank";

/** Small deterministic fixture, separate from live data. */
const P = (id: string, name: string, prom: number, aliases: string[] = []): IndexPlayer => {
  const [first, ...rest] = name.split(" ");
  return { id, name, first, last: rest.join(" "), from: 2000, to: 2020, rsMin: 20000, allStar: 1, prom, rec: true, aliases };
};

export const players: IndexPlayer[] = [
  P("curry", "Stephen Curry", 0.99, ["Steph Curry"]),
  P("lebron", "LeBron James", 1.0, ["Bron"]),
  P("durant", "Kevin Durant", 0.98, ["KD"]),
  P("rip", "Richard Hamilton", 0.7, ["Rip Hamilton"]),
  P("bosh", "Chris Bosh", 0.85),
  P("jokic", "Nikola Jokić", 0.95, ["Joker"]),
  P("gp", "Gary Payton", 0.9),
  P("gp2", "Gary Payton II", 0.3),
  P("mt1", "Marcus Thornton", 0.4),
  P("mt2", "Marcus Thornton", 0.2),
  P("ajohnson", "Avery Johnson", 0.5),
  P("mjohnson", "Magic Johnson", 0.6),
  P("pjt", "P.J. Tucker", 0.55),
  P("giannis", "Giannis Antetokounmpo", 0.97, ["Giannis"]),
  P("filler1", "Filler One", 0.1),
  P("filler2", "Filler Two", 0.11),
  P("filler3", "Filler Three", 0.12),
  P("filler4", "Filler Four", 0.13),
];

const pts = (id: string) => {
  const p = players.find((x) => x.id === id)!;
  return 100 - Math.round(90 * p.prom);
};

const q = (id: string, family: string, prompt: string, ids: string[], intersection = false): IndexQuestion => ({
  id,
  family,
  prompt,
  definition: "Fixture definition.",
  broad: !intersection,
  intersection,
  singleTeam: false,
  eligible: Object.fromEntries(ids.map((i) => [i, [pts(i), `fixture evidence for ${i}`]])),
  poolSize: ids.length,
  recognizable: ids.length,
});

export const questions: IndexQuestion[] = [
  q("allstar_title", "Intersections", "Name someone who made an NBA All-Star team and won an NBA title.", ["curry", "lebron", "durant", "rip", "bosh", "jokic", "gp", "giannis", "mt1"], true),
  q("tiny", "Honors", "Tiny pool prompt.", ["curry", "lebron", "durant"]),
  q("big", "Big nights", "Everyone counts.", players.map((p) => p.id)),
  q("big2", "Journeys", "Everyone counts again.", players.map((p) => p.id)),
  q("big3", "Playoffs", "Everyone counts once more.", players.map((p) => p.id)),
];

export const miniIndex: DataIndex = {
  meta: {
    version: "fixture",
    firstSeason: 1994,
    lastSeason: 2026,
    coverageLabel: "1993–94 through 2025–26",
    generatedAt: "2026-01-01T00:00:00Z",
    sources: [],
    scoring: "fixture",
  },
  players,
  historicalNames: ["Bill Russell", "Larry Bird", "Kareem Abdul-Jabbar", "Dennis Johnson"],
  questions,
};
