import { GAME_CONFIG } from "../shared/config";
import type { Bank, IndexQuestion } from "./bank";

export interface DeckOptions {
  roomSize: number;
  rng: () => number;
  /** Question ids already dealt in this room; avoided until the eligible bank cycles. */
  used?: Set<string>;
  rounds?: number;
}

export function playable(q: IndexQuestion, roomSize: number): boolean {
  return (
    !q.disabled &&
    !q.singleTeam &&
    q.poolSize >= GAME_CONFIG.minPoolFor(roomSize) &&
    q.recognizable >= GAME_CONFIG.minRecognizableFor(roomSize)
  );
}

/**
 * Deal a mixed, casual-friendly deck: five different families, at least three broad
 * prompts, one or two simple intersections, no single-team prompts. The deepest broad
 * prompt goes last so a trailing friend has a real shot.
 */
export function dealDeck(bank: Bank, opts: DeckOptions): IndexQuestion[] {
  const rounds = opts.rounds ?? GAME_CONFIG.rounds;
  const all = [...bank.questions.values()].filter((q) => playable(q, opts.roomSize));
  let fresh = all.filter((q) => !opts.used?.has(q.id));
  if (opts.used && fresh.length < 12) {
    opts.used.clear(); // the eligible bank cycled
    fresh = all;
  }
  for (let attempt = 0; attempt < 200; attempt++) {
    const deck = tryDeal(fresh, rounds, opts.rng);
    if (deck) {
      deck.forEach((q) => opts.used?.add(q.id));
      return deck;
    }
  }
  // Fall back to the whole playable bank if the fresh subset can't satisfy the constraints.
  const deck = tryDeal(all, rounds, opts.rng);
  if (!deck) throw new Error(`Not enough playable prompts for a room of ${opts.roomSize}`);
  deck.forEach((q) => opts.used?.add(q.id));
  return deck;
}

function tryDeal(pool: IndexQuestion[], rounds: number, rng: () => number): IndexQuestion[] | null {
  const shuffled = pool
    .map((q) => ({ q, k: rng() }))
    .sort((a, b) => a.k - b.k)
    .map((x) => x.q);
  const wantIntersections = 1 + Math.floor(rng() * 2); // 1 or 2
  const chosen: IndexQuestion[] = [];
  const families = new Set<string>();
  // Intersections first (one or two simple ones), then broad prompts from other families.
  for (const q of shuffled) {
    if (chosen.length >= wantIntersections) break;
    if (q.intersection && !families.has(q.family)) {
      chosen.push(q);
      families.add(q.family);
    }
  }
  if (chosen.length === 0) return null;
  for (const q of shuffled) {
    if (chosen.length >= rounds) break;
    if (!q.intersection && !families.has(q.family)) {
      chosen.push(q);
      families.add(q.family);
    }
  }
  if (chosen.length < rounds) return null;
  // Deepest broad prompt last; the rest in a shuffled order.
  const broad = chosen.filter((q) => !q.intersection).sort((a, b) => b.recognizable - a.recognizable)[0];
  const rest = chosen.filter((q) => q !== broad).sort(() => rng() - 0.5);
  return [...rest, broad];
}
