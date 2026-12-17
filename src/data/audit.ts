import type { Bank, IndexQuestion } from "./bank";
import { playable } from "./deck";
import { GAME_CONFIG } from "../shared/config";

/** Known facts checked on every audit run: representative positives and near misses. */
export const SPOT_CHECKS: { q: string; yes: string[]; no: string[] }[] = [
  { q: "pts40", yes: ["Kobe Bryant", "Devin Booker", "Tony Delk"], no: ["Ben Wallace", "Rajon Rondo"] },
  { q: "tripdub", yes: ["Russell Westbrook", "Nikola Jokic"], no: ["Kyle Korver"] },
  { q: "threes8", yes: ["Stephen Curry", "Klay Thompson"], no: ["Shaquille O'Neal"] },
  { q: "tm_lebron", yes: ["Kyrie Irving", "Dwyane Wade", "Anthony Davis"], no: ["Kobe Bryant", "Stephen Curry"] },
  { q: "tm_curry", yes: ["Klay Thompson", "Kevin Durant"], no: ["LeBron James"] },
  { q: "po_title", yes: ["Robert Horry", "Andre Iguodala", "Kawhi Leonard"], no: ["Charles Barkley", "Karl Malone", "Steve Nash"] },
  { q: "po_finals_2fr", yes: ["LeBron James", "Kevin Durant"], no: ["Tim Duncan"] },
  { q: "draft_late_allstar", yes: ["Giannis Antetokounmpo", "Steve Nash", "Nikola Jokic", "Draymond Green"], no: ["Kobe Bryant", "LeBron James"] },
  { q: "draft_r2", yes: ["Manu Ginobili", "Draymond Green", "Nikola Jokic"], no: ["Kobe Bryant"] },
  { q: "draft_no1", yes: ["LeBron James", "Tim Duncan", "Allen Iverson"], no: ["Kobe Bryant"] },
  { q: "hon_allstar", yes: ["Stephen Curry", "Mo Williams"], no: ["Robert Horry"] },
  { q: "hon_allstar_once", yes: ["Mo Williams"], no: ["LeBron James"] },
  { q: "hon_alldef", yes: ["Tony Allen", "Draymond Green"], no: ["Stephen Curry"] },
  { q: "hon_allrookie", yes: ["Stephen Curry", "James Harden"], no: [] },
  { q: "x_allstar_title", yes: ["Stephen Curry", "Chris Bosh", "Richard Hamilton"], no: ["Charles Barkley", "Robert Horry"] },
  { q: "x_ring_alldef", yes: ["Draymond Green", "Tony Allen", "Kawhi Leonard"], no: ["Robert Horry"] },
  { q: "x_7ft_100threes", yes: ["Dirk Nowitzki", "Brook Lopez"], no: ["Shaquille O'Neal"] },
  { q: "col_duke", yes: ["Kyrie Irving", "Zion Williamson", "Grant Hill"], no: ["Anthony Davis"] },
  { q: "col_kentucky", yes: ["Anthony Davis", "Devin Booker"], no: ["Kyrie Irving"] },
  { q: "born_outside_us", yes: ["Dirk Nowitzki", "Giannis Antetokounmpo", "Luka Doncic"], no: ["LeBron James"] },
  { q: "jr_knicks_mavs", yes: ["Jason Kidd", "Tyson Chandler"], no: ["LeBron James"] },
  { q: "jr_lakers_celtics", yes: ["Rajon Rondo", "Isaiah Thomas"], no: ["Kobe Bryant"] },
  { q: "jr_5fr", yes: ["Chris Paul", "Jeff Green"], no: ["Tim Duncan"] },
  { q: "ppg20", yes: ["Kobe Bryant", "Allen Iverson"], no: ["Ben Wallace"] },
];

export interface AuditRow {
  id: string;
  family: string;
  prompt: string;
  poolSize: number;
  recognizable: number;
  playableFor: number[];
  disabled?: string;
  samples: string[];
  nearMisses: string[];
}

export function findByName(bank: Bank, name: string): string | null {
  const r = bank.resolve(name);
  return r.kind === "match" ? r.playerId : null;
}

export function runSpotChecks(bank: Bank): string[] {
  const failures: string[] = [];
  for (const c of SPOT_CHECKS) {
    const q = bank.questions.get(c.q);
    if (!q) {
      failures.push(`${c.q}: question missing`);
      continue;
    }
    for (const n of c.yes) {
      const id = findByName(bank, n);
      if (!id) failures.push(`${c.q}: could not resolve ${n}`);
      else if (!(id in q.eligible)) failures.push(`${c.q}: expected ${n} to qualify`);
    }
    for (const n of c.no) {
      const id = findByName(bank, n);
      if (id && id in q.eligible) failures.push(`${c.q}: expected ${n} NOT to qualify`);
    }
  }
  return failures;
}

export function auditRows(bank: Bank): AuditRow[] {
  const players = [...bank.players.values()].sort((a, b) => b.prom - a.prom);
  return [...bank.questions.values()].map((q: IndexQuestion) => {
    const elig = Object.entries(q.eligible)
      .map(([id, [pts, ev]]) => ({ p: bank.player(id)!, pts, ev }))
      .sort((a, b) => b.p.prom - a.p.prom);
    const samples = [0, Math.floor(elig.length / 2), elig.length - 1]
      .filter((i, k, arr) => i >= 0 && arr.indexOf(i) === k)
      .map((i) => elig[i])
      .filter(Boolean)
      .map((e) => `${e.p.name} (${e.pts} pts): ${e.ev}`);
    const nearMisses = players.filter((p) => !(p.id in q.eligible)).slice(0, 3).map((p) => p.name);
    const playableFor: number[] = [];
    for (let n = GAME_CONFIG.minPlayers; n <= GAME_CONFIG.maxPlayers; n++) if (playable(q, n)) playableFor.push(n);
    return { id: q.id, family: q.family, prompt: q.prompt, poolSize: q.poolSize, recognizable: q.recognizable, playableFor, disabled: q.disabled, samples, nearMisses };
  });
}
