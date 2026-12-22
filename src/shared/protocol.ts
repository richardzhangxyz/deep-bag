import type { CourtId, CourtSetting } from "./courts";
import type { PassType } from "./passes";

export const AVATARS = ["hooper", "baller", "captain", "rook", "vet", "sniper", "big", "spark"] as const;
export type AvatarId = (typeof AVATARS)[number];

export const JERSEY_COLORS = ["#e4572e", "#2e86de", "#f2c14e", "#3bb273", "#9b5de5", "#f15bb5", "#00bbf9", "#ff8c42", "#222831", "#f4f4f4"] as const;

export const EMOTES = ["WHO?", "Knows ball", "😂", "🧱", "🔥", "😱"] as const;
export type Emote = (typeof EMOTES)[number];
/** Picture for each reaction (text reactions get an emoji too). */
export const EMOTE_ICON: Record<Emote, string> = { "WHO?": "🤔", "Knows ball": "🐐", "😂": "😂", "🧱": "🧱", "🔥": "🔥", "😱": "😱" };
export const EMOTE_LABEL: Record<Emote, string> = { "WHO?": "WHO?", "Knows ball": "Knows ball", "😂": "LOL", "🧱": "Brick", "🔥": "Fire", "😱": "Wow" };

export interface Profile {
  nickname: string;
  jerseyColor: string;
  jerseyNumber: number;
  avatar: AvatarId;
}

export interface PersonView extends Profile {
  id: string;
  connected: boolean;
  seated: boolean;
  ready: boolean;
  wins: number;
  calls: { right: number; total: number };
  /** Server-run practice friend. */
  bot?: boolean;
}

export interface PickView {
  playerId: string;
  name: string;
  points: number;
  evidence: string;
}

export interface SlotView {
  round: number;
  prompt: string;
  pick: PickView | null;
}

export interface TakenView {
  name: string;
  by: string;
  replaced: boolean;
}

export interface RoundView {
  index: number;
  total: number;
  prompt: string;
  definition: string;
  family: string;
  stage: "preview" | "opening" | "hot" | "done";
  previewEndsAt: number;
  holder: string | null;
  turnId: number;
  catchAt: number;
  /** Exact opening-lap deadline. Null during the hot ball (hidden). */
  openingDeadline: number | null;
  /** Length of one opening-lap turn, for the turn bar. */
  openingTurnMs: number;
  /** Hot ball: the holder is guaranteed to have the ball until at least this time. */
  safeUntil: number | null;
  /** Hot ball lap (1-based) and how many laps the round can last. */
  lap: number | null;
  laps: number;
  hotStartedAt: number | null;
  finalLap: boolean;
  live: Record<string, PickView | null>;
  out: string[];
  taken: TakenView[];
  caught: string | null;
  lostPick: PickView | null;
  endReason: string | null;
  recapEndsAt: number | null;
  /** People who tapped Skip on this round's recap (the next round starts once everyone has). */
  skipped: string[];
  /** When the round ended (server time). */
  endedAt: number | null;
  predictions: { survive: number; caught: number; yours: "survive" | "caught" | null };
}

export interface Awards {
  deepestBag: string[];
  pullOfTheGame: { seat: string; pick: PickView } | null;
  bestBySeat: Record<string, PickView | null>;
}

export interface StandingView {
  seat: string;
  total: number;
  penalty: number;
  filled: number;
  best: number;
  rank: number;
  winner: boolean;
}

export interface MatchView {
  order: string[];
  round: RoundView;
  lineups: Record<string, SlotView[]>;
  /** Banked points minus wrong-answer penalties. */
  totals: Record<string, number>;
  penalties: Record<string, number>;
  standings: StandingView[] | null;
  awards: Awards | null;
  paused: boolean;
  /** The host paused a practice game (only possible when everyone else is a bot). */
  manualPause: boolean;
  /** You may pause or resume right now. */
  canPause: boolean;
  aloneUntil: number | null;
  abandoned: boolean;
}

export type RoomPhase = "lobby" | "preview" | "opening" | "hot" | "recap" | "results";

export interface RoomView {
  code: string;
  revision: number;
  serverNow: number;
  you: string;
  hostId: string;
  phase: RoomPhase;
  people: PersonView[];
  match: MatchView | null;
  dataVersion: string;
  coverageLabel: string;
  matchesPlayed: number;
  /** Court to draw right now, and the host's choice. */
  court: CourtId;
  courtSetting: CourtSetting;
}

export type RoomEvent =
  | { kind: "pass"; seq: number; at: number; from: string; to: string | null; name: string; points: number; passType: PassType; releaseAt: number; catchAt: number; replaced: string | null }
  | { kind: "catch"; seq: number; at: number; holder: string; stage: "opening" | "hot" }
  | { kind: "openingTimeout"; seq: number; at: number; seat: string; next: string | null }
  | { kind: "hotStart"; seq: number; at: number }
  | { kind: "finalLap"; seq: number; at: number }
  | { kind: "buzzer"; seq: number; at: number; holder: string | null; lostName: string | null; reason: string }
  | { kind: "roundPreview"; seq: number; at: number; round: number; prompt: string }
  | { kind: "roundEnd"; seq: number; at: number; round: number }
  | { kind: "matchStart"; seq: number; at: number }
  | { kind: "matchEnd"; seq: number; at: number; abandoned: boolean }
  | { kind: "reaction"; seq: number; at: number; from: string; emote: Emote }
  | { kind: "joined"; seq: number; at: number; person: string }
  | { kind: "left"; seq: number; at: number; person: string };

export interface SubmitAck {
  ok: boolean;
  code?: string;
  message?: string;
  suggestion?: { playerId: string; name: string };
  accepted?: PickView;
  penalty?: number;
}

export interface JoinAck {
  ok: boolean;
  error?: string;
  code?: string;
  personId?: string;
  token?: string;
}

export interface ClientToServer {
  "room:create": (p: { profile: Profile }, ack: (a: JoinAck) => void) => void;
  "room:join": (p: { code: string; profile: Profile; token?: string }, ack: (a: JoinAck) => void) => void;
  "profile:update": (p: { profile: Profile }) => void;
  "match:start": (ack: (a: { ok: boolean; error?: string }) => void) => void;
  "answer:submit": (p: { turnId: number; requestId: string; text: string; confirmPlayerId?: string }, ack: (a: SubmitAck) => void) => void;
  react: (p: { emote: Emote }) => void;
  predict: (p: { turnId: number; call: "survive" | "caught" }) => void;
  "rematch:ready": (p: { ready: boolean }) => void;
  "bot:add": (ack: (a: { ok: boolean; error?: string }) => void) => void;
  "bot:remove": (p: { id: string }, ack: (a: { ok: boolean; error?: string }) => void) => void;
  "room:court": (p: { court: CourtSetting }) => void;
  "room:leave": () => void;
  "match:pause": (ack: (a: { ok: boolean; error?: string }) => void) => void;
  "match:skip": () => void;
  dispute: (p: { round: number; seat: string; note: string }, ack: (a: { ok: boolean }) => void) => void;
  "time:ping": (t0: number, ack: (serverNow: number) => void) => void;
}

export interface ServerToClient {
  snapshot: (v: RoomView) => void;
  event: (e: RoomEvent) => void;
}

export function sanitizeProfile(p: Partial<Profile> | undefined): Profile {
  const nickname = String(p?.nickname ?? "")
    .replace(/[^\p{L}\p{N} _.'-]/gu, "")
    .trim()
    .slice(0, 14) || "Hooper";
  const jerseyColor = JERSEY_COLORS.includes(p?.jerseyColor as (typeof JERSEY_COLORS)[number]) ? (p!.jerseyColor as string) : JERSEY_COLORS[0];
  const n = Math.floor(Number(p?.jerseyNumber));
  const jerseyNumber = Number.isFinite(n) && n >= 0 && n <= 99 ? n : 0;
  const avatar = AVATARS.includes(p?.avatar as AvatarId) ? (p!.avatar as AvatarId) : AVATARS[0];
  return { nickname, jerseyColor, jerseyNumber, avatar };
}
