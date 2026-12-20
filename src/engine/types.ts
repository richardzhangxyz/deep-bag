import type { PassType } from "../shared/passes";

export type Phase = "lobby" | "preview" | "opening" | "hot" | "recap" | "results";

export interface QuestionRef {
  id: string;
  family: string;
  prompt: string;
  definition: string;
  poolSize: number;
}

export interface Pick {
  playerId: string;
  name: string;
  points: number;
  evidence: string;
  round: number;
  questionId: string;
  at: number;
}

/** One banked lineup slot. playerId null = empty folding chair worth 0. */
export interface Slot {
  round: number;
  questionId: string;
  pick: Pick | null;
}

export interface TakenEntry {
  playerId: string;
  name: string;
  by: string;
  replaced: boolean;
  at: number;
}

export type RoundEndReason = "caught" | "finalLapComplete" | "poolExhausted" | "openingCollapse" | "noReceivers" | "abandoned";

export interface RoundState {
  index: number;
  question: QuestionRef;
  openerIndex: number;
  stage: "preview" | "opening" | "hot" | "done";
  previewEndsAt: number;
  live: Record<string, Pick | null>;
  out: string[];
  taken: TakenEntry[];
  openingQueue: string[];
  openingPos: number;
  holder: string | null;
  turnId: number;
  /** Ball is in the air until catchAt; nobody can submit before it. */
  catchAt: number;
  deadline: number;
  hotStartedAt: number | null;
  hotDeadline: number | null;
  hotPasses: number;
  survivors: string[];
  caught: string | null;
  endReason: RoundEndReason | null;
  endedAt: number | null;
  recapEndsAt: number | null;
  /** Fairness metrics. */
  turnsBySeat: Record<string, number>;
  timeoutsBySeat: Record<string, number>;
}

export type EngineEvent =
  | { type: "matchStart"; at: number; order: string[] }
  | { type: "roundPreview"; at: number; round: number; question: QuestionRef }
  | { type: "catch"; at: number; round: number; turnId: number; holder: string; stage: "opening" | "hot" }
  | {
      type: "pass";
      at: number;
      round: number;
      turnId: number;
      from: string;
      to: string | null;
      playerId: string;
      name: string;
      points: number;
      passType: PassType;
      releaseAt: number;
      catchAt: number;
      replaced: string | null;
    }
  | { type: "openingTimeout"; at: number; round: number; seat: string; next: string | null }
  | { type: "hotStart"; at: number; round: number }
  | { type: "finalLap"; at: number; round: number }
  | { type: "buzzer"; at: number; round: number; holder: string | null; lostPick: Pick | null; reason: RoundEndReason }
  | { type: "roundEnd"; at: number; round: number; reason: RoundEndReason; banked: Record<string, Slot> }
  | { type: "matchEnd"; at: number; abandoned: boolean }
  | { type: "paused"; at: number }
  | { type: "resumed"; at: number };

export type SubmitResult =
  | { ok: true; pick: Pick; replaced: Pick | null; events: EngineEvent[] }
  | { ok: false; code: SubmitError; message: string; suggestion?: { playerId: string; name: string }; penalty?: number };

export type SubmitError =
  | "not_your_turn"
  | "stale_turn"
  | "ball_in_air"
  | "late"
  | "empty"
  | "unknown"
  | "ambiguous"
  | "precoverage"
  | "suggest"
  | "taken"
  | "in_lineup"
  | "not_eligible"
  | "duplicate"
  | "not_playing"
  | "paused";

export interface Standing {
  seat: string;
  total: number;
  /** Points lost to wrong answers (already subtracted from total). */
  penalty: number;
  filled: number;
  best: number;
  rank: number;
  winner: boolean;
}
