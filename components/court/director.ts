"use client";
import type { PassType } from "@/src/shared/passes";
import type { ShotKind } from "./shots";

/** Time (ms) the passer winds up with the ball still in hand, inside the fixed pass window. */
export const WINDUP_MS = 160;

export interface SeatAnim {
  pass?: { type: PassType; release: number; catchAt: number; to: string | null };
  receive?: { from: string; release: number; catchAt: number };
  caughtAt?: number;
  reaction?: { emote: string; at: number };
  enteredAt: number;
  timeoutAt?: number;
}

/** Shared, mutable animation state read every frame (no React re-renders per frame). */
export class Director {
  seats = new Map<string, SeatAnim>();
  holder: string | null = null;
  stage: string = "lobby";
  heat = 0;
  phase = "lobby";
  winners = new Set<string>();
  reducedMotion = false;
  /** Server-time clock. */
  now: () => number = () => Date.now();
  flight: { from: string; to: string; type: PassType; release: number; catchAt: number } | null = null;
  deadBallAt: number | null = null;
  deadBallSeat: string | null = null;
  /** When the round ended (server time), for the winner's shot. */
  buzzAt: number | null = null;
  /** Round winners' celebration shots at the hoop (more than one on a tie). */
  shots: { seat: string; at: number; kind: ShotKind; side: -1 | 1; passer: string | null; dx: number }[] = [];
  shotRound: number | null = null;

  seat(id: string): SeatAnim {
    let s = this.seats.get(id);
    if (!s) {
      s = { enteredAt: this.now() };
      this.seats.set(id, s);
    }
    return s;
  }
}

export const clamp01 = (x: number) => Math.min(1, Math.max(0, x));
export const easeOut = (x: number) => 1 - Math.pow(1 - clamp01(x), 3);
export const easeInOut = (x: number) => {
  const t = clamp01(x);
  return t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2;
};
/** 0 -> 1 -> 0 bump over [a, b]. */
export const bump = (x: number, a: number, b: number) => {
  if (x <= a || x >= b) return 0;
  return Math.sin(((x - a) / (b - a)) * Math.PI);
};
export const lerp = (a: number, b: number, t: number) => a + (b - a) * t;
