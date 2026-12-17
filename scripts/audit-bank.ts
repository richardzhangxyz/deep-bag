/**
 * Repeatable bank audit: `npm run audit:bank`.
 * Writes docs/BANK_REPORT.md and exits non-zero if spot checks fail or the bank is too thin.
 */
import { writeFileSync } from "node:fs";
import { loadBank } from "../src/data/loadIndex";
import { auditRows, runSpotChecks } from "../src/data/audit";
import { dealDeck } from "../src/data/deck";
import { GAME_CONFIG } from "../src/shared/config";

const bank = loadBank();
const rows = auditRows(bank);
const failures = runSpotChecks(bank);
const families = new Set(rows.filter((r) => r.playableFor.length).map((r) => r.family));
const lines: string[] = [];
lines.push(`# Deep Bag question bank report`, ``);
lines.push(`Data version **${bank.meta.version}**, generated ${bank.meta.generatedAt}. Coverage: **${bank.meta.coverageLabel}**.`, ``);
lines.push(`Sources:`);
for (const s of bank.meta.sources) lines.push(`- [${s.name}](${s.url}) (${s.license}): ${s.use}`);
lines.push(``, `Playable prompts (2-player room): ${rows.filter((r) => r.playableFor.includes(2)).length}. Families: ${families.size}.`);
for (let n = GAME_CONFIG.minPlayers; n <= GAME_CONFIG.maxPlayers; n++) {
  lines.push(`- Room of ${n}: ${rows.filter((r) => r.playableFor.includes(n)).length} playable prompts (needs pool ≥ ${GAME_CONFIG.minPoolFor(n)}, recognizable ≥ ${GAME_CONFIG.minRecognizableFor(n)})`);
}
lines.push(``, `Recognizable = All-Star, or 15,000+ covered regular-season minutes, or top-15% prominence (documented proxy; see docs/DATA.md).`, ``);
lines.push(`## Spot checks`, ``, failures.length ? failures.map((f) => `- ❌ ${f}`).join("\n") : `All ${"spot checks"} passed.`, ``);
lines.push(`## Prompts`, ``, `| id | family | prompt | pool | recognizable | room sizes | exclusion |`, `|---|---|---|---|---|---|---|`);
for (const r of rows) {
  const sizes = r.playableFor.length ? `${r.playableFor[0]}–${r.playableFor[r.playableFor.length - 1]}` : "none";
  const excl = r.disabled ?? (r.playableFor.length < 7 ? `too few ${r.poolSize < GAME_CONFIG.minPoolFor(8) ? "names" : "recognizable names"} for larger rooms` : "");
  lines.push(`| ${r.id} | ${r.family} | ${r.prompt} | ${r.poolSize} | ${r.recognizable} | ${sizes} | ${excl} |`);
}
lines.push(``, `## Samples and near misses (for human review)`, ``);
for (const r of rows) {
  lines.push(`**${r.id}**: ${r.prompt}`, ...r.samples.map((s) => `- ✅ ${s}`), `- Most prominent non-qualifiers (check these really don't count): ${r.nearMisses.join(", ")}`, ``);
}
lines.push(`## Example decks`, ``);
let seed = 7;
const rng = () => ((seed = (seed * 16807) % 2147483647) / 2147483647);
for (const n of [2, 4, 8]) {
  const deck = dealDeck(bank, { roomSize: n, rng });
  lines.push(`- Room of ${n}: ${deck.map((q) => `${q.prompt} _(${q.family}, ${q.poolSize})_`).join(" → ")}`);
}
writeFileSync("docs/BANK_REPORT.md", lines.join("\n") + "\n");
console.log(`bank: ${rows.length} prompts, ${families.size} playable families, spot-check failures: ${failures.length}`);
failures.forEach((f) => console.log("  FAIL", f));
if (failures.length || rows.filter((r) => r.playableFor.includes(2)).length < 30 || families.size < 6) process.exit(1);
