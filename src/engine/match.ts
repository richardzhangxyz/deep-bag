import { GAME_CONFIG, openingTurnMs, type GameConfig } from "../shared/config";
import { tierFor } from "../shared/passes";
import type { Bank, IndexQuestion } from "../data/bank";
import type { EngineEvent, Phase, Pick, QuestionRef, RoundEndReason, RoundState, Slot, Standing, SubmitResult } from "./types";

export type Rng = () => number;

export interface MatchOptions {
  /** Seat ids in join order. The match shuffles them once. */
  seats: string[];
  questions: IndexQuestion[];
  bank: Bank;
  rng: Rng;
  now: number;
  config?: Partial<GameConfig>;
  /** Skip shuffling (tests / reproductions). */
  fixedOrder?: boolean;
}

export function shuffle<T>(arr: T[], rng: Rng): T[] {
  const a = arr.slice();
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}

/**
 * Authoritative, render-independent match state machine. Every method takes `now`
 * explicitly so the server clock (or a test clock) drives it. Single-threaded callers
 * serialize submissions and expiry naturally; expiry is resolved exactly once because
 * it transitions turnId.
 */
export class Match {
  readonly order: string[];
  readonly questions: IndexQuestion[];
  readonly cfg: GameConfig;
  private bank: Bank;
  private rng: Rng;
  phase: Phase = "preview";
  round!: RoundState;
  roundIndex = 0;
  lineups: Record<string, Slot[]> = {};
  /** Wrong-answer penalties per seat, per round index. */
  penalties: Record<string, number[]> = {};
  connected: Record<string, boolean> = {};
  pausedAt: number | null = null;
  private pausedRemaining: { deadline: number; catchAt: number; preview: number; recap: number; hot: number | null } | null = null;
  abandoned = false;
  endedAt: number | null = null;
  private seenRequests = new Map<string, SubmitResult>();
  private pendingSuggestions = new Map<string, { turnId: number; playerId: string }>();
  readonly startedAt: number;
  log: EngineEvent[] = [];

  constructor(opts: MatchOptions) {
    this.cfg = { ...GAME_CONFIG, ...(opts.config ?? {}) };
    this.bank = opts.bank;
    this.rng = opts.rng;
    this.order = opts.fixedOrder ? opts.seats.slice() : shuffle(opts.seats, opts.rng);
    this.questions = opts.questions;
    this.startedAt = opts.now;
    for (const s of this.order) {
      this.lineups[s] = [];
      this.penalties[s] = [];
      this.connected[s] = true;
    }
    this.emit({ type: "matchStart", at: opts.now, order: this.order.slice() });
    this.startRound(0, opts.now);
  }

  private emit(e: EngineEvent): EngineEvent {
    this.log.push(e);
    return e;
  }

  private qref(q: IndexQuestion): QuestionRef {
    return { id: q.id, family: q.family, prompt: q.prompt, definition: q.definition, poolSize: q.poolSize };
  }

  private startRound(index: number, now: number): EngineEvent[] {
    const q = this.questions[index];
    this.roundIndex = index;
    this.phase = "preview";
    const openerIndex = index % this.order.length;
    const queue: string[] = [];
    for (let i = 0; i < this.order.length; i++) queue.push(this.order[(openerIndex + i) % this.order.length]);
    const live: Record<string, Pick | null> = {};
    for (const s of this.order) live[s] = null;
    this.round = {
      index,
      question: this.qref(q),
      openerIndex,
      stage: "preview",
      previewEndsAt: now + (index === 0 ? this.cfg.firstPromptPreviewMs : this.cfg.promptPreviewMs),
      live,
      out: [],
      taken: [],
      openingQueue: queue,
      openingPos: -1,
      holder: null,
      turnId: 0,
      catchAt: 0,
      deadline: 0,
      hotStartedAt: null,
      hotDeadline: null,
      hotPasses: 0,
      survivors: [],
      caught: null,
      endReason: null,
      endedAt: null,
      recapEndsAt: null,
      turnsBySeat: {},
      timeoutsBySeat: {},
    };
    this.pendingSuggestions.clear();
    return [this.emit({ type: "roundPreview", at: now, round: index, question: this.round.question })];
  }

  get question(): IndexQuestion {
    return this.questions[this.roundIndex];
  }

  /** Earliest time at which advance() has work to do. */
  nextWakeAt(): number | null {
    if (this.pausedAt !== null || this.phase === "results") return null;
    const r = this.round;
    if (r.stage === "preview") return r.previewEndsAt;
    if (r.stage === "opening" || r.stage === "hot") return r.deadline;
    if (r.stage === "done" && r.recapEndsAt) return r.recapEndsAt;
    return null;
  }

  /** Process every scheduled transition due at `now`. */
  advance(now: number): EngineEvent[] {
    const out: EngineEvent[] = [];
    if (this.pausedAt !== null) return out;
    for (let guard = 0; guard < 64; guard++) {
      const r = this.round;
      if (this.phase === "results") break;
      if (r.stage === "preview" && now >= r.previewEndsAt) {
        out.push(...this.beginOpening(r.previewEndsAt));
        continue;
      }
      if ((r.stage === "opening" || r.stage === "hot") && now > r.deadline) {
        out.push(...this.expire(r.deadline));
        continue;
      }
      if (r.stage === "done" && r.recapEndsAt !== null && now >= r.recapEndsAt) {
        if (this.roundIndex + 1 >= this.cfg.rounds || this.abandoned) {
          this.phase = "results";
          this.endedAt = r.recapEndsAt;
          out.push(this.emit({ type: "matchEnd", at: r.recapEndsAt, abandoned: this.abandoned }));
        } else {
          out.push(...this.startRound(this.roundIndex + 1, r.recapEndsAt));
        }
        continue;
      }
      break;
    }
    return out;
  }

  private beginOpening(at: number): EngineEvent[] {
    this.phase = "opening";
    this.round.stage = "opening";
    return this.nextOpeningSeat(at, at);
  }

  /** Give the ball to the next connected seat in the opening queue, starting their clock at catchAt. */
  private nextOpeningSeat(at: number, catchAt: number): EngineEvent[] {
    const r = this.round;
    const out: EngineEvent[] = [];
    for (;;) {
      r.openingPos++;
      if (r.openingPos >= r.openingQueue.length) return out.concat(this.finishOpening(catchAt));
      const seat = r.openingQueue[r.openingPos];
      if (!this.connected[seat]) {
        // Absent seats are skipped and sit this round out.
        r.out.push(seat);
        continue;
      }
      r.holder = seat;
      r.turnId++;
      r.catchAt = catchAt;
      r.deadline = catchAt + (this.cfg.openingTurnMsByRoomSize[this.order.length] ?? openingTurnMs(this.order.length));
      r.turnsBySeat[seat] = (r.turnsBySeat[seat] ?? 0) + 1;
      out.push(this.emit({ type: "catch", at: catchAt, round: r.index, turnId: r.turnId, holder: seat, stage: "opening" }));
      return out;
    }
  }

  private finishOpening(at: number): EngineEvent[] {
    const r = this.round;
    r.survivors = r.openingQueue.filter((s) => !r.out.includes(s) && r.live[s]);
    if (r.survivors.length < 2) return this.endRound(at, "openingCollapse", null);
    // Hot ball: the last opening passer's pass goes to the next surviving seat.
    r.stage = "hot";
    this.phase = "hot";
    r.hotStartedAt = at;
    const span = this.cfg.hotBallMaxMs - this.cfg.hotBallMinMs;
    r.hotDeadline = at + this.cfg.hotBallMinMs + Math.floor(this.rng() * (span + 1));
    const out: EngineEvent[] = [this.emit({ type: "hotStart", at, round: r.index })];
    const lastPasser = r.openingQueue[r.openingQueue.length - 1];
    const receiver = this.nextSurvivorAfter(lastPasser);
    if (!receiver) return out.concat(this.endRound(at, "noReceivers", null));
    return out.concat(this.hotCatch(receiver, at));
  }

  private nextSurvivorAfter(seat: string): string | null {
    const r = this.round;
    const n = this.order.length;
    const start = this.order.indexOf(seat);
    for (let i = 1; i < n; i++) {
      const s = this.order[(start + i) % n];
      if (r.survivors.includes(s) && this.connected[s]) return s;
    }
    return null;
  }

  private hotCatch(seat: string, catchAt: number): EngineEvent[] {
    const r = this.round;
    r.holder = seat;
    r.turnId++;
    r.catchAt = catchAt;
    r.deadline = Math.max(r.hotDeadline!, catchAt + this.cfg.minTurnMs);
    r.turnsBySeat[seat] = (r.turnsBySeat[seat] ?? 0) + 1;
    const out: EngineEvent[] = [];
    const lapSize = r.survivors.length;
    if (this.cfg.maxExtraLaps > 0 && r.hotPasses === (this.cfg.maxExtraLaps - 1) * lapSize) {
      out.push(this.emit({ type: "finalLap", at: catchAt, round: r.index }));
    }
    out.push(this.emit({ type: "catch", at: catchAt, round: r.index, turnId: r.turnId, holder: seat, stage: "hot" }));
    return out;
  }

  get finalLap(): boolean {
    const r = this.round;
    return r.stage === "hot" && r.hotPasses >= (this.cfg.maxExtraLaps - 1) * r.survivors.length;
  }

  /** Resolve the current turn's expiry exactly once. */
  private expire(at: number): EngineEvent[] {
    const r = this.round;
    const holder = r.holder!;
    r.timeoutsBySeat[holder] = (r.timeoutsBySeat[holder] ?? 0) + 1;
    this.pendingSuggestions.clear();
    if (r.stage === "opening") {
      r.out.push(holder);
      r.live[holder] = null;
      const events: EngineEvent[] = [];
      const next = this.peekNextOpening();
      events.push(this.emit({ type: "openingTimeout", at, round: r.index, seat: holder, next }));
      return events.concat(this.nextOpeningSeat(at, at + this.cfg.passWindowMs));
    }
    // Hot ball buzzer: holder loses this round's pick.
    const lost = r.live[holder];
    r.caught = holder;
    r.live[holder] = null;
    return this.endRound(at, "caught", lost ?? null);
  }

  private peekNextOpening(): string | null {
    const r = this.round;
    for (let i = r.openingPos + 1; i < r.openingQueue.length; i++) if (this.connected[r.openingQueue[i]]) return r.openingQueue[i];
    return null;
  }

  private endRound(at: number, reason: RoundEndReason, lost: Pick | null): EngineEvent[] {
    const r = this.round;
    r.stage = "done";
    this.phase = "recap";
    r.endReason = reason;
    r.endedAt = at;
    r.holder = reason === "caught" ? r.holder : null;
    r.turnId++;
    r.recapEndsAt = at + this.cfg.recapRevealMs + this.cfg.recapReactMs;
    const banked: Record<string, Slot> = {};
    for (const s of this.order) {
      const keep = !r.out.includes(s) && r.caught !== s ? r.live[s] : null;
      const slot: Slot = { round: r.index, questionId: r.question.id, pick: keep };
      this.lineups[s][r.index] = slot;
      banked[s] = slot;
    }
    return [
      this.emit({ type: "buzzer", at, round: r.index, holder: r.caught, lostPick: lost, reason }),
      this.emit({ type: "roundEnd", at, round: r.index, reason, banked }),
    ];
  }

  /**
   * A holder submits answer text. `requestId` deduplicates retries: the same id always
   * returns the original result without re-applying it.
   */
  submit(seat: string, turnId: number, requestId: string, text: string, now: number, confirmPlayerId?: string): SubmitResult {
    const key = `${seat}:${requestId}`;
    const seen = this.seenRequests.get(key);
    if (seen) return seen;
    const res = this.submitInner(seat, turnId, text, now, confirmPlayerId);
    // Only remember outcomes that changed state or are final for that turn.
    this.seenRequests.set(key, res);
    if (this.seenRequests.size > 2000) this.seenRequests.delete(this.seenRequests.keys().next().value!);
    return res;
  }

  private submitInner(seat: string, turnId: number, text: string, now: number, confirmPlayerId?: string): SubmitResult {
    const r = this.round;
    if (!this.order.includes(seat)) return fail("not_playing", "Spectators can't submit. You're in next game.");
    if (this.pausedAt !== null) return fail("paused", "Game paused while we wait for friends to reconnect.");
    if (r.stage !== "opening" && r.stage !== "hot") return fail("stale_turn", "The ball isn't live.");
    if (r.holder !== seat) return fail("not_your_turn", "Wait for the ball.");
    if (turnId !== r.turnId) return fail("stale_turn", "That possession already ended.");
    if (now < r.catchAt) return fail("ball_in_air", "Catch the ball first.");
    if (now > r.deadline) return fail("late", "Too late. The clock ran out.");

    let playerId: string;
    if (confirmPlayerId) {
      const pend = this.pendingSuggestions.get(seat);
      if (!pend || pend.turnId !== turnId || pend.playerId !== confirmPlayerId) return fail("stale_turn", "That suggestion expired. Type it again.");
      playerId = confirmPlayerId;
      this.pendingSuggestions.delete(seat);
    } else {
      const q = this.question;
      const res = this.bank.resolve(text, (id) => id in q.eligible && !this.isTaken(id));
      if (res.kind === "empty") return fail("empty", "Type a player's name.");
      if (res.kind === "unknown") return fail("unknown", res.message);
      if (res.kind === "ambiguous") return fail("ambiguous", res.message);
      if (res.kind === "precoverage") return fail("precoverage", res.message);
      if (res.kind === "suggest") {
        this.pendingSuggestions.set(seat, { turnId, playerId: res.playerId });
        return { ok: false, code: "suggest", message: `Did you mean ${res.name}?`, suggestion: { playerId: res.playerId, name: res.name } };
      }
      playerId = res.playerId;
    }
    const player = this.bank.player(playerId)!;
    const taken = r.taken.find((t) => t.playerId === playerId);
    if (taken) {
      const who = taken.by === seat ? "you" : `@@${taken.by}@@`;
      return fail("taken", `Already taken by ${who}.`);
    }
    const inLineup = this.lineups[seat].find((s) => s?.pick?.playerId === playerId);
    if (inLineup) return fail("in_lineup", `${player.name} is already in your lineup from Round ${inLineup.round + 1}.`);
    const entry = this.question.eligible[playerId];
    if (!entry) {
      const pen = this.penalties[seat];
      const before = pen[r.index] ?? 0;
      // Prompts built on fields with known gaps (like birth country) never cost points.
      const add = this.question.noPenalty ? 0 : Math.max(0, Math.min(this.cfg.wrongAnswerPenalty, this.cfg.maxPenaltyPerRound - before));
      pen[r.index] = before + add;
      const msg = this.question.noPenalty ? `${player.name} isn't in our records for this prompt. No penalty.` : `${player.name} doesn't fit this prompt.${add ? ` −${add} pts` : ""}`;
      return { ok: false, code: "not_eligible", message: msg, penalty: add };
    }

    // Accept.
    const [points, evidence] = entry;
    const pick: Pick = { playerId, name: player.name, points, evidence, round: r.index, questionId: r.question.id, at: now };
    const replaced = r.live[seat];
    if (replaced) {
      const t = r.taken.find((x) => x.playerId === replaced.playerId);
      if (t) t.replaced = true;
    }
    r.live[seat] = pick;
    r.taken.push({ playerId, name: player.name, by: seat, replaced: false, at: now });
    this.pendingSuggestions.delete(seat);
    const events = this.passFrom(seat, pick, replaced, now);
    return { ok: true, pick, replaced, events };
  }

  isTaken(playerId: string): boolean {
    return this.round.taken.some((t) => t.playerId === playerId);
  }

  private passFrom(seat: string, pick: Pick, replaced: Pick | null, now: number): EngineEvent[] {
    const r = this.round;
    const passType = tierFor(pick.points).pass;
    const catchAt = now + this.cfg.passWindowMs;
    const events: EngineEvent[] = [];
    const poolExhausted = r.taken.length >= this.question.poolSize;
    if (r.stage === "opening") {
      const pass = this.emit({ type: "pass", at: now, round: r.index, turnId: r.turnId, from: seat, to: null, playerId: pick.playerId, name: pick.name, points: pick.points, passType, releaseAt: now, catchAt, replaced: replaced?.playerId ?? null });
      events.push(pass);
      if (poolExhausted) return events.concat(this.endRound(now, "poolExhausted", null));
      r.holder = null;
      r.turnId++;
      const next = this.nextOpeningSeat(now, catchAt);
      if (pass.type === "pass") pass.to = this.round.stage === "done" ? null : this.round.holder;
      return events.concat(next);
    }
    // Hot ball.
    r.hotPasses++;
    const lapSize = r.survivors.length;
    const finalLapDone = r.hotPasses >= this.cfg.maxExtraLaps * lapSize;
    const receiver = finalLapDone || poolExhausted ? null : this.nextSurvivorAfter(seat);
    events.push(this.emit({ type: "pass", at: now, round: r.index, turnId: r.turnId, from: seat, to: receiver, playerId: pick.playerId, name: pick.name, points: pick.points, passType, releaseAt: now, catchAt, replaced: replaced?.playerId ?? null }));
    if (poolExhausted) return events.concat(this.endRound(now, "poolExhausted", null));
    if (finalLapDone) return events.concat(this.endRound(now, "finalLapComplete", null));
    if (!receiver) return events.concat(this.endRound(now, "noReceivers", null));
    r.holder = null;
    r.turnId++;
    return events.concat(this.hotCatch(receiver, catchAt));
  }

  setConnected(seat: string, connected: boolean) {
    if (seat in this.connected) this.connected[seat] = connected;
  }

  connectedCount(): number {
    return this.order.filter((s) => this.connected[s]).length;
  }

  pause(now: number): EngineEvent[] {
    if (this.pausedAt !== null || this.phase === "results") return [];
    const r = this.round;
    this.pausedAt = now;
    this.pausedRemaining = {
      deadline: r.deadline - now,
      catchAt: r.catchAt - now,
      preview: r.previewEndsAt - now,
      recap: (r.recapEndsAt ?? now) - now,
      hot: r.hotDeadline !== null ? r.hotDeadline - now : null,
    };
    return [this.emit({ type: "paused", at: now })];
  }

  resume(now: number): EngineEvent[] {
    if (this.pausedAt === null || !this.pausedRemaining) return [];
    const r = this.round;
    const p = this.pausedRemaining;
    r.deadline = now + Math.max(p.deadline, this.cfg.minTurnMs / 2);
    r.catchAt = now + Math.max(0, p.catchAt);
    r.previewEndsAt = now + Math.max(0, p.preview);
    if (r.recapEndsAt !== null) r.recapEndsAt = now + Math.max(0, p.recap);
    if (p.hot !== null) r.hotDeadline = now + p.hot;
    this.pausedAt = null;
    this.pausedRemaining = null;
    return [this.emit({ type: "resumed", at: now })];
  }

  /** Everyone tapped Skip on the recap: move on almost right away. Returns true if it changed. */
  skipRecap(now: number, gapMs = 250): boolean {
    const r = this.round;
    if (this.pausedAt !== null || r.stage !== "done" || r.recapEndsAt === null) return false;
    if (r.recapEndsAt <= now + gapMs) return false;
    r.recapEndsAt = now + gapMs;
    return true;
  }

  /** End the match without a winner (e.g. everyone else left). */
  abandon(now: number): EngineEvent[] {
    this.abandoned = true;
    this.pausedAt = null;
    this.phase = "results";
    this.endedAt = now;
    return [this.emit({ type: "matchEnd", at: now, abandoned: true })];
  }

  standings(): Standing[] {
    return computeStandings(this.order, this.lineups, this.abandoned, this.penalties);
  }
}

/** Messages may contain @@seatId@@ tokens; the server replaces them with nicknames. */
function fail(code: Exclude<SubmitResult, { ok: true }>["code"], message: string): SubmitResult {
  return { ok: false, code, message };
}

export function penaltyTotal(p: number[] | undefined): number {
  return (p ?? []).reduce((a, b) => a + (b ?? 0), 0);
}

export function computeStandings(order: string[], lineups: Record<string, Slot[]>, abandoned = false, penalties: Record<string, number[]> = {}): Standing[] {
  const rows = order.map((seat) => {
    const slots = (lineups[seat] ?? []).filter(Boolean);
    const picks = slots.map((s) => s.pick?.points ?? 0);
    const penalty = penaltyTotal(penalties[seat]);
    return {
      seat,
      total: picks.reduce((a, b) => a + b, 0) - penalty,
      penalty,
      filled: slots.filter((s) => s.pick).length,
      best: picks.length ? Math.max(...picks) : 0,
      rank: 0,
      winner: false,
    };
  });
  const cmp = (a: Standing, b: Standing) => b.total - a.total || b.filled - a.filled || b.best - a.best;
  rows.sort(cmp);
  rows.forEach((r, i) => {
    r.rank = i > 0 && cmp(rows[i - 1], r) === 0 ? rows[i - 1].rank : i + 1;
  });
  if (!abandoned) rows.forEach((r) => (r.winner = r.rank === 1));
  return rows;
}
