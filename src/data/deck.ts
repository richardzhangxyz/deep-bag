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
  const byFamily = new Map<string, IndexQuestion[]>();
  for (const q of pool) byFamily.set(q.family, [...(byFamily.get(q.family) ?? []), q]);
  const families = [...byFamily.keys()];
  if (families.length < rounds) return null;
  const wantIntersections = 1 + Math.floor(rng() * 2); // 1 or 2
  const shuffledFamilies = families.sort(() => rng() - 0.5);
  const chosen: IndexQuestion[] = [];
  let intersections = 0;
  for (const fam of shuffledFamilies) {
    if (chosen.length >= rounds) break;
    const options = byFamily.get(fam)!.slice().sort(() => rng() - 0.5);
    const needBroad = rounds - chosen.length <= Math.max(0, 3 - chosen.filter((q) => !q.intersection).length);
    const pick =
      options.find((q) => (needBroad ? !q.intersection : true) && (!q.intersection || intersections < wantIntersections)) ?? null;
    if (!pick) continue;
    if (pick.intersection) intersections++;
    chosen.push(pick);
  }
  if (chosen.length < rounds) return null;
  if (intersections < 1 || intersections > 2) return null;
  if (chosen.filter((q) => !q.intersection).length < 3) return null;
  // Deepest broad prompt last; keep the rest in dealt order.
  const broad = chosen.filter((q) => !q.intersection).sort((a, b) => b.recognizable - a.recognizable)[0];
  return [...chosen.filter((q) => q !== broad), broad];
}
