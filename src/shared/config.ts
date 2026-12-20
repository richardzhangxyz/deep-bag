/**
 * Tunable playtest defaults. Keep every gameplay timing knob here.
 * All durations are milliseconds unless the name says otherwise.
 */
export interface GameConfig {
  minPlayers: number;
  maxPlayers: number;
  rounds: number;
  promptPreviewMs: number;
  firstPromptPreviewMs: number;
  openingTurnMsByRoomSize: Record<number, number>;
  hotBallMinMs: number;
  hotBallMaxMs: number;
  minTurnMs: number;
  passWindowMs: number;
  maxExtraLaps: number;
  recapRevealMs: number;
  recapReactMs: number;
  aloneGraceMs: number;
  reactionCooldownMs: number;
  wrongAnswerPenalty: number;
  maxPenaltyPerRound: number;
  minPoolFor: (n: number) => number;
  minRecognizableFor: (n: number) => number;
}

export const GAME_CONFIG: GameConfig = {
  minPlayers: 2,
  maxPlayers: 8,
  rounds: 5,
  /** Prompt is shown to everyone before the first possession. */
  promptPreviewMs: 3000,
  /** Round 1 also shows the rules, so it stays up longer. */
  firstPromptPreviewMs: 6000,
  /**
   * Opening lap: each seat gets this long to make one pass. Scaled to room size so an
   * 8-person opening lap doesn't drag (coordinator rule default; tune with real groups).
   */
  openingTurnMsByRoomSize: { 2: 10000, 3: 10000, 4: 10000, 5: 9000, 6: 8000, 7: 7000, 8: 7000 },
  /** Hidden hot-ball timer, sampled uniformly once per round after the opening lap. */
  hotBallMinMs: 35000,
  hotBallMaxMs: 55000,
  /** Every receiver gets at least this much playable time after the catch. */
  minTurnMs: 6000,
  /** Identical pass animation window for every pass tier. */
  passWindowMs: 600,
  /** Additional laps allowed after the opening lap. The last one is announced as the final lap. */
  maxExtraLaps: 2,
  /** Buzzer + turnover + saved picks walking to the sideline, then the room reacts. */
  recapRevealMs: 5000,
  recapReactMs: 6000,
  /** If only one person is connected mid-match, pause this long, then end with no winner. */
  aloneGraceMs: 20000,
  /** Reaction rate limit per person. */
  reactionCooldownMs: 1200,
  /** A real player who doesn't fit the prompt costs a little, so guesses aren't free. */
  wrongAnswerPenalty: 2,
  maxPenaltyPerRound: 6,
  /** Answer bank depth requirements for a room of N. */
  minPoolFor: (n: number) => Math.max(18, 4 * n),
  minRecognizableFor: (n: number) => 2 * n,
};

export function openingTurnMs(roomSize: number): number {
  const clamped = Math.min(GAME_CONFIG.maxPlayers, Math.max(GAME_CONFIG.minPlayers, roomSize));
  return GAME_CONFIG.openingTurnMsByRoomSize[clamped] ?? 10000;
}
