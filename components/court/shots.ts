import type { RoundView } from "@/src/shared/protocol";

/** Celebration moves for the round winner(s). */
export type ShotKind = "dunk" | "windmill" | "alley" | "layup" | "bank" | "floater" | "three" | "fadeaway" | "logo";

export const SHOT_LABEL: Record<ShotKind, string> = {
  dunk: "Two-hand slam",
  windmill: "Windmill dunk",
  alley: "Alley-oop",
  layup: "Smooth layup",
  bank: "Off the glass",
  floater: "Floater",
  three: "Splash from three",
  fadeaway: "Fadeaway jumper",
  logo: "Logo three",
};

/** Seats tied for the best banked pick this round (empty if nobody banked). */
export function roundWinners(r: RoundView, order: string[]): string[] {
  let best = -1;
  let seats: string[] = [];
  for (const s of order) {
    const pk = r.live[s];
    if (!pk || r.out.includes(s) || r.caught === s) continue;
    if (pk.points > best) {
      best = pk.points;
      seats = [s];
    } else if (pk.points === best) seats.push(s);
  }
  return seats;
}

function hash(str: string): number {
  let h = 2166136261;
  for (let i = 0; i < str.length; i++) h = Math.imul(h ^ str.charCodeAt(i), 16777619);
  return h >>> 0;
}

/**
 * Which move a winner makes. Deeper picks earn flashier moves; the choice is stable for a given
 * round and seat so every screen shows the same celebration.
 */
export function pickShot(round: number, seat: string, points: number): ShotKind {
  const pool: ShotKind[] = points >= 75 ? ["dunk", "windmill", "alley", "logo"] : points >= 45 ? ["three", "fadeaway", "dunk", "floater"] : ["layup", "bank", "floater", "three"];
  return pool[hash(`${round}:${seat}`) % pool.length];
}
