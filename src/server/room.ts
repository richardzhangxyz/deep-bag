import { randomBytes, randomUUID } from "node:crypto";
import type { Bank } from "../data/bank";
import { dealDeck } from "../data/deck";
import { Match, penaltyTotal, shuffle, type Rng } from "../engine/match";
import type { EngineEvent, Pick } from "../engine/types";
import { GAME_CONFIG, openingTurnMs, type GameConfig } from "../shared/config";
import { COURTS, isCourt, type CourtId, type CourtSetting } from "../shared/courts";
import {
  EMOTES,
  sanitizeProfile,
  type Awards,
  type Emote,
  type JoinAck,
  type PersonView,
  type PickView,
  type Profile,
  type RoomEvent,
  type RoomView,
  type SlotView,
  type SubmitAck,
} from "../shared/protocol";
import type { GameLog } from "./log";
import type { Stats } from "./stats";

export interface Clock {
  now(): number;
  setTimer(at: number, fn: () => void): () => void;
}

export const realClock: Clock = {
  now: () => Date.now(),
  setTimer(at, fn) {
    const t = setTimeout(fn, Math.max(0, at - Date.now()));
    return () => clearTimeout(t);
  },
};

export interface Transport {
  /** Send a fresh per-person snapshot. */
  snapshot(personId: string, view: RoomView): void;
  /** Broadcast an ordered room event to everyone in the room. */
  event(e: RoomEvent): void;
}

interface Person extends Profile {
  id: string;
  token: string;
  connections: number;
  joinedAt: number;
  seated: boolean;
  ready: boolean;
  wins: number;
  calls: { right: number; total: number };
  lastReactionAt: number;
  /** Anonymous browser id, for the private stats page only. Never sent to other players. */
  visitor?: string;
  /** When they last dropped out of the current match. */
  goneAt?: number;
  /** Practice bot run by the server. Always connected, never host. */
  bot?: boolean;
}

const BOT_NAMES = ["Swish", "Buckets", "Dime", "Boards", "Splash", "Hops", "Handles", "Glass"];
const BOT_AVATARS = ["captain", "spark", "vet", "sniper", "big", "rook", "baller", "hooper"] as const;
const BOT_COLORS = ["#2e86de", "#f2c14e", "#3bb273", "#9b5de5", "#f15bb5", "#00bbf9", "#ff8c42", "#e4572e"];

export class Room {
  readonly code: string;
  people = new Map<string, Person>();
  hostId = "";
  match: Match | null = null;
  revision = 0;
  seq = 0;
  matchesPlayed = 0;
  lastActivity: number;
  private usedQuestions = new Set<string>();
  private cancelTimer: (() => void) | null = null;
  private aloneUntil: number | null = null;
  private predictions = new Map<number, Map<string, "survive" | "caught">>();
  private lostPick: Pick | null = null;
  /** Next practice-bot move, folded into the room's single timer. */
  private botPlan: { seat: string; turnId: number; at: number; stall: boolean } | null = null;
  /** Host's court choice; "random" gives every round a different court. */
  courtSetting: CourtSetting = "random";
  private lobbyCourt: CourtId;
  private courtPlan: CourtId[] = [];
  stats?: Stats;
  private playStartedAt: number | null = null;
  /** The host paused a practice game. */
  private manualPause = false;
  /** People who tapped Skip on the current round's recap. */
  private recapSkips = new Set<string>();
  private recapSkipsRound = -1;

  constructor(
    code: string,
    private bank: Bank,
    private transport: Transport,
    private clock: Clock = realClock,
    private rng: Rng = Math.random,
    private log?: GameLog,
    private config?: Partial<GameConfig>,
  ) {
    this.code = code;
    this.lastActivity = clock.now();
    this.lobbyCourt = COURTS[Math.floor(this.rng() * COURTS.length)].id;
  }

  // ---------------------------------------------------------------- membership

  /** Join or rejoin. A valid reconnect token restores the same seat. */
  join(profileIn: Partial<Profile>, token?: string, visitor?: string): JoinAck & { personId?: string } {
    const now = this.clock.now();
    this.lastActivity = now;
    if (token) {
      const existing = [...this.people.values()].find((p) => p.token === token);
      if (existing) {
        existing.connections++;
        this.onConnectionChange(existing, now);
        return { ok: true, code: this.code, personId: existing.id, token: existing.token };
      }
    }
    const profile = sanitizeProfile(profileIn);
    const seatedCount = [...this.people.values()].filter((p) => p.seated).length;
    const inMatch = this.match && this.match.phase !== "results";
    const person: Person = {
      ...profile,
      nickname: this.uniqueNickname(profile.nickname),
      id: randomUUID().slice(0, 8),
      token: randomBytes(16).toString("hex"),
      connections: 1,
      joinedAt: now,
      // New arrivals during a match watch until the next game.
      seated: !inMatch && seatedCount < GAME_CONFIG.maxPlayers,
      visitor,
      ready: false,
      wins: 0,
      calls: { right: 0, total: 0 },
      lastReactionAt: 0,
    };
    this.people.set(person.id, person);
    if (visitor) this.stats?.look(visitor, person);
    if (!this.hostId || !this.people.get(this.hostId)?.connections) this.hostId = person.id;
    this.pushEvent({ kind: "joined", seq: 0, at: now, person: person.id });
    this.broadcast();
    return { ok: true, code: this.code, personId: person.id, token: person.token };
  }

  private uniqueNickname(n: string): string {
    const taken = new Set([...this.people.values()].map((p) => p.nickname.toLowerCase()));
    if (!taken.has(n.toLowerCase())) return n;
    for (let i = 2; i < 99; i++) if (!taken.has(`${n} ${i}`.toLowerCase())) return `${n} ${i}`;
    return n;
  }

  // ---------------------------------------------------------------- practice bots

  /** Host adds a server-run practice friend (lobby or results only). */
  addBot(personId: string): { ok: boolean; error?: string } {
    if (personId !== this.hostId) return { ok: false, error: "Only the host can add bots." };
    if (this.match && this.match.phase !== "results") return { ok: false, error: "Add bots between games." };
    const seated = [...this.people.values()].filter((p) => p.seated && p.connections > 0).length;
    if (seated >= GAME_CONFIG.maxPlayers) return { ok: false, error: "The court is full." };
    const n = [...this.people.values()].filter((p) => p.bot).length;
    const now = this.clock.now();
    const bot: Person = {
      ...sanitizeProfile({ nickname: BOT_NAMES[n % BOT_NAMES.length], jerseyColor: BOT_COLORS[n % BOT_COLORS.length], jerseyNumber: Math.floor(this.rng() * 99), avatar: BOT_AVATARS[n % BOT_AVATARS.length] }),
      id: randomUUID().slice(0, 8),
      token: randomBytes(16).toString("hex"),
      connections: 1,
      joinedAt: now,
      seated: true,
      ready: !!this.match,
      wins: 0,
      calls: { right: 0, total: 0 },
      lastReactionAt: 0,
      bot: true,
    };
    bot.nickname = this.uniqueNickname(bot.nickname);
    this.people.set(bot.id, bot);
    this.pushEvent({ kind: "joined", seq: 0, at: now, person: bot.id });
    this.broadcast();
    return { ok: true };
  }

  removeBot(personId: string, botId: string): { ok: boolean; error?: string } {
    if (personId !== this.hostId) return { ok: false, error: "Only the host can remove bots." };
    if (this.match && this.match.phase !== "results") return { ok: false, error: "Remove bots between games." };
    const b = this.people.get(botId);
    if (!b?.bot) return { ok: false, error: "Not a bot." };
    this.people.delete(botId);
    this.pushEvent({ kind: "left", seq: 0, at: this.clock.now(), person: botId });
    this.broadcast();
    return { ok: true };
  }

  /** Host picks the court between games. */
  setCourt(personId: string, setting: CourtSetting) {
    if (personId !== this.hostId) return;
    if (this.match && this.match.phase !== "results") return;
    if (setting !== "random" && !isCourt(setting)) return;
    this.courtSetting = setting;
    if (setting !== "random") this.lobbyCourt = setting;
    this.broadcast();
  }

  /** Practice pause: only when everyone else on the court is a bot. */
  private canPause(personId: string): boolean {
    const m = this.match;
    if (!m || m.phase === "results" || personId !== this.hostId) return false;
    if (m.pausedAt !== null && !this.manualPause) return false;
    return m.order.every((s) => s === personId || this.people.get(s)?.bot);
  }

  togglePause(personId: string): { ok: boolean; error?: string } {
    const m = this.match;
    if (!m || !this.canPause(personId)) return { ok: false, error: "You can only pause a practice game with bots." };
    const now = this.clock.now();
    if (m.pausedAt !== null) {
      this.manualPause = false;
      this.handleEngineEvents(m.resume(now));
    } else {
      this.manualPause = true;
      this.handleEngineEvents(m.pause(now));
    }
    this.schedule();
    this.broadcast();
    return { ok: true };
  }

  /** Skip the recap. Once every connected player in the game has skipped, the next round starts. */
  skipRecap(personId: string): { ok: boolean; error?: string } {
    const m = this.match;
    if (!m || m.phase !== "recap" || !m.order.includes(personId)) return { ok: false, error: "Nothing to skip." };
    if (this.recapSkipsRound !== m.round.index) {
      this.recapSkipsRound = m.round.index;
      this.recapSkips.clear();
    }
    this.recapSkips.add(personId);
    const waiting = m.order.filter((s) => {
      const p = this.people.get(s);
      return p && !p.bot && p.connections > 0 && !this.recapSkips.has(s);
    });
    if (!waiting.length && m.skipRecap(this.clock.now())) this.schedule();
    this.broadcast();
    return { ok: true };
  }

  /** Someone taps Exit. In the lobby they free their spot; mid-game they count as gone. */
  leave(personId: string) {
    const p = this.people.get(personId);
    if (!p) return;
    const now = this.clock.now();
    if (!this.match) {
      this.people.delete(personId);
      this.pushEvent({ kind: "left", seq: 0, at: now, person: personId });
      if (this.hostId === personId) this.hostId = "";
      this.transferHostIfNeeded();
      this.broadcast();
      return;
    }
    p.connections = 0;
    p.ready = false;
    this.onConnectionChange(p, now);
  }

  humansConnected() {
    return [...this.people.values()].filter((p) => !p.bot && p.connections > 0).length;
  }

  /** Decide when the bot holding the ball (if any) answers. Sometimes it freezes and gets caught. */
  private planBots(now: number) {
    const m = this.match;
    const r = m?.round;
    if (!m || !r || (r.stage !== "opening" && r.stage !== "hot") || !r.holder || !this.people.get(r.holder)?.bot || m.pausedAt !== null) {
      this.botPlan = null;
      return;
    }
    if (this.botPlan && this.botPlan.turnId === r.turnId) return;
    const minTurn = this.config?.minTurnMs ?? GAME_CONFIG.minTurnMs;
    const think = Math.min(minTurn * 0.6, 1200 + this.rng() * 2300);
    let at = Math.max(now, r.catchAt) + think;
    if (r.stage === "opening") at = Math.min(at, r.deadline - 500);
    this.botPlan = { seat: r.holder, turnId: r.turnId, at, stall: r.stage === "hot" && this.rng() < 0.12 };
  }

  private runBot(now: number) {
    const plan = this.botPlan;
    const m = this.match;
    if (!plan || plan.stall || now < plan.at || !m) return;
    this.botPlan = null;
    const r = m.round;
    if (r.holder !== plan.seat || r.turnId !== plan.turnId) return;
    const taken = new Set(r.taken.map((t) => t.name));
    const mine = new Set(m.lineups[plan.seat].map((sl) => sl?.pick?.name));
    const q = this.bank.questions.get(r.question.id);
    if (!q) return;
    const names = Object.keys(q.eligible)
      .map((id) => this.bank.player(id))
      .filter((p): p is NonNullable<typeof p> => !!p && !taken.has(p.name) && !mine.has(p.name));
    // Mostly familiar names with the odd deep cut, like a real friend.
    names.sort((a, b) => b.prom - a.prom);
    for (let tries = 0; tries < 4 && names.length; tries++) {
      const k = Math.floor(Math.pow(this.rng(), 1.8) * names.length);
      const [p] = names.splice(k, 1);
      const res = this.submit(plan.seat, plan.turnId, `bot:${plan.turnId}:${tries}`, p.name);
      if (res.ok) return;
    }
  }

  private botReact(emote: Emote, chance: number) {
    const bots = [...this.people.values()].filter((p) => p.bot && p.seated);
    if (!bots.length || this.rng() > chance) return;
    this.react(bots[Math.floor(this.rng() * bots.length)].id, emote);
  }

  disconnect(personId: string) {
    const p = this.people.get(personId);
    if (!p) return;
    p.connections = Math.max(0, p.connections - 1);
    this.onConnectionChange(p, this.clock.now());
  }

  private onConnectionChange(p: Person, now: number) {
    const connected = p.connections > 0;
    if (this.match) this.match.setConnected(p.id, connected);
    p.goneAt = connected ? undefined : now;
    if (!connected) {
      this.pushEvent({ kind: "left", seq: 0, at: now, person: p.id });
      // In the lobby, someone who leaves before a match frees their seat after they are gone.
    }
    this.transferHostIfNeeded();
    this.checkAlone(now);
    this.broadcast();
  }

  private transferHostIfNeeded() {
    const host = this.people.get(this.hostId);
    if (host && host.connections > 0 && !host.bot) return;
    const next = [...this.people.values()]
      .filter((p) => p.connections > 0 && !p.bot)
      .sort((a, b) => Number(b.seated) - Number(a.seated) || a.joinedAt - b.joinedAt)[0];
    if (next) this.hostId = next.id;
  }

  updateProfile(personId: string, profileIn: Partial<Profile>) {
    const p = this.people.get(personId);
    if (!p) return;
    const prof = sanitizeProfile(profileIn);
    const others = new Set([...this.people.values()].filter((o) => o.id !== personId).map((o) => o.nickname.toLowerCase()));
    p.nickname = others.has(prof.nickname.toLowerCase()) ? p.nickname : prof.nickname;
    p.jerseyColor = prof.jerseyColor;
    p.jerseyNumber = prof.jerseyNumber;
    p.avatar = prof.avatar;
    if (p.visitor) this.stats?.look(p.visitor, p);
    this.broadcast();
  }

  connectedCount() {
    return [...this.people.values()].filter((p) => p.connections > 0).length;
  }

  // ---------------------------------------------------------------- match flow

  startMatch(personId: string): { ok: boolean; error?: string } {
    const now = this.clock.now();
    if (personId !== this.hostId) return { ok: false, error: "Only the host can start." };
    if (this.match && this.match.phase !== "results") return { ok: false, error: "A game is already running." };
    // Rematch: everyone connected who tapped Run It Back (or everyone, from the lobby).
    const fromResults = !!this.match;
    let candidates = [...this.people.values()].filter((p) => p.connections > 0);
    if (fromResults) candidates = candidates.filter((p) => p.ready || p.id === personId);
    candidates = candidates.sort((a, b) => Number(b.seated) - Number(a.seated) || a.joinedAt - b.joinedAt).slice(0, GAME_CONFIG.maxPlayers);
    if (candidates.length < GAME_CONFIG.minPlayers) return { ok: false, error: `Need at least ${GAME_CONFIG.minPlayers} friends ready.` };
    for (const p of this.people.values()) {
      p.seated = candidates.includes(p);
      p.ready = false;
    }
    const seats = candidates.map((p) => p.id);
    const questions = dealDeck(this.bank, { roomSize: seats.length, rng: this.rng, used: this.usedQuestions });
    this.match = new Match({ seats, questions, bank: this.bank, rng: this.rng, now, config: this.config });
    this.predictions.clear();
    this.lostPick = null;
    this.aloneUntil = null;
    this.manualPause = false;
    const ids = COURTS.map((c) => c.id);
    this.courtPlan = questions.map(() => this.courtSetting as CourtId);
    if (this.courtSetting === "random") {
      // No court twice in a row.
      const order = shuffle(ids.filter((c) => c !== this.lobbyCourt), this.rng);
      this.courtPlan = questions.map((_, i) => order[i % order.length]);
    }
    this.playStartedAt = now;
    for (const p of candidates) p.goneAt = undefined;
    this.stats?.track("start", null, { humans: candidates.filter((p) => !p.bot).length, bots: candidates.filter((p) => p.bot).length });
    this.log?.write({ type: "match_start", room: this.code, at: now, seats: seats.length, dataVersion: this.bank.meta.version, questions: questions.map((q) => q.id) });
    this.handleEngineEvents(this.match.log.slice());
    this.schedule();
    this.broadcast();
    return { ok: true };
  }

  setReady(personId: string, ready: boolean) {
    const p = this.people.get(personId);
    if (!p || !this.match || this.match.phase !== "results") return;
    p.ready = ready;
    // Everyone connected is ready: run it back automatically.
    const connected = [...this.people.values()].filter((x) => x.connections > 0);
    if (connected.length >= GAME_CONFIG.minPlayers && connected.every((x) => x.ready)) {
      this.startMatch(this.hostId);
      return;
    }
    this.broadcast();
  }

  submit(personId: string, turnId: number, requestId: string, text: string, confirmPlayerId?: string): SubmitAck {
    const now = this.clock.now();
    this.lastActivity = now;
    if (!this.match) return { ok: false, code: "not_playing", message: "No game running." };
    // Resolve any expiry that is already due (the deadline is inclusive), then submit.
    this.advance(now, false);
    const res = this.match.submit(personId, turnId, requestId, String(text ?? "").slice(0, 60), now, confirmPlayerId);
    if (!res.ok) {
      if (res.penalty) this.broadcast();
      return { ok: false, code: res.code, message: this.names(res.message), suggestion: res.suggestion, penalty: res.penalty };
    }
    this.handleEngineEvents(res.events);
    this.advance(now, false);
    this.schedule();
    this.broadcast();
    return { ok: true, accepted: pickView(res.pick) };
  }

  react(personId: string, emote: Emote) {
    const now = this.clock.now();
    const p = this.people.get(personId);
    if (!p || !EMOTES.includes(emote)) return;
    if (now - p.lastReactionAt < GAME_CONFIG.reactionCooldownMs) return;
    p.lastReactionAt = now;
    this.pushEvent({ kind: "reaction", seq: 0, at: now, from: personId, emote });
  }

  predict(personId: string, turnId: number, call: "survive" | "caught") {
    const m = this.match;
    if (!m || !this.people.has(personId)) return;
    const r = m.round;
    if ((r.stage !== "opening" && r.stage !== "hot") || r.turnId !== turnId || r.holder === personId) return;
    if (call !== "survive" && call !== "caught") return;
    const map = this.predictions.get(turnId) ?? new Map();
    if (map.has(personId)) return; // one call per possession
    map.set(personId, call);
    this.predictions.set(turnId, map);
    this.broadcast();
  }

  dispute(personId: string, round: number, seat: string, note: string): boolean {
    const m = this.match;
    if (!m) return false;
    const slot = m.lineups[seat]?.[round];
    this.log?.write({
      type: "dispute",
      room: this.code,
      at: this.clock.now(),
      reporter: personId,
      dataVersion: this.bank.meta.version,
      round,
      questionId: slot?.questionId ?? m.questions[round]?.id,
      playerId: slot?.pick?.playerId ?? null,
      playerName: slot?.pick?.name ?? null,
      evidence: slot?.pick?.evidence ?? null,
      note: String(note ?? "").slice(0, 300),
    });
    return true;
  }

  // ---------------------------------------------------------------- timers

  private schedule() {
    this.cancelTimer?.();
    this.cancelTimer = null;
    const times: number[] = [];
    this.planBots(this.clock.now());
    if (this.botPlan && !this.botPlan.stall) times.push(this.botPlan.at);
    const w = this.match?.nextWakeAt();
    if (w !== null && w !== undefined) times.push(w + 1);
    if (this.aloneUntil !== null) times.push(this.aloneUntil);
    if (!times.length) return;
    const at = Math.min(...times);
    this.cancelTimer = this.clock.setTimer(at, () => {
      this.cancelTimer = null;
      this.tick();
    });
  }

  /** Called by timers (and tests). */
  tick() {
    const now = this.clock.now();
    if (this.aloneUntil !== null && now >= this.aloneUntil && this.match) {
      this.aloneUntil = null;
      this.handleEngineEvents(this.match.abandon(now));
      this.log?.write({ type: "match_abandoned", room: this.code, at: now });
    }
    this.advance(now, false);
    this.runBot(now);
    this.schedule();
    this.broadcast();
  }

  private advance(now: number, rebroadcast: boolean) {
    if (!this.match) return;
    const events = this.match.advance(now);
    if (events.length) this.handleEngineEvents(events);
    if (rebroadcast) {
      this.schedule();
      this.broadcast();
    }
  }

  private checkAlone(now: number) {
    const m = this.match;
    if (!m || m.phase === "results") return;
    if (m.connectedCount() <= 1 || this.humansConnected() === 0) {
      if (this.aloneUntil === null) {
        this.aloneUntil = now + (this.config?.aloneGraceMs ?? GAME_CONFIG.aloneGraceMs);
        this.handleEngineEvents(m.pause(now));
      }
    } else if (this.aloneUntil !== null) {
      this.aloneUntil = null;
      if (!this.manualPause) this.handleEngineEvents(m.resume(now));
    }
    this.schedule();
  }

  // ---------------------------------------------------------------- events

  private handleEngineEvents(events: EngineEvent[]) {
    const m = this.match!;
    for (const e of events) {
      switch (e.type) {
        case "pass":
          this.resolvePredictions(e.turnId, "survive");
          if (!this.people.get(e.from)?.bot && e.points >= 85) this.botReact("Knows ball", 0.5);
          else if (!this.people.get(e.from)?.bot && e.points < 25) this.botReact("🧱", 0.25);
          this.pushEvent({ kind: "pass", seq: 0, at: e.at, from: e.from, to: e.to, name: e.name, points: e.points, passType: e.passType, releaseAt: e.releaseAt, catchAt: e.catchAt, replaced: e.replaced });
          break;
        case "catch":
          this.pushEvent({ kind: "catch", seq: 0, at: e.at, holder: e.holder, stage: e.stage });
          break;
        case "openingTimeout":
          this.resolvePredictions(m.round.turnId - 1, "caught");
          this.pushEvent({ kind: "openingTimeout", seq: 0, at: e.at, seat: e.seat, next: e.next });
          break;
        case "hotStart":
          this.pushEvent({ kind: "hotStart", seq: 0, at: e.at });
          break;
        case "finalLap":
          this.pushEvent({ kind: "finalLap", seq: 0, at: e.at });
          break;
        case "buzzer":
          if (e.reason === "caught") this.resolvePredictions(m.round.turnId - 1, "caught");
          this.lostPick = e.lostPick;
          if (e.reason === "caught" && e.holder && !this.people.get(e.holder)?.bot) this.botReact("😂", 0.6);
          this.pushEvent({ kind: "buzzer", seq: 0, at: e.at, holder: e.holder, lostName: e.lostPick?.name ?? null, reason: e.reason });
          break;
        case "roundPreview":
          this.lostPick = null;
          this.pushEvent({ kind: "roundPreview", seq: 0, at: e.at, round: e.round, prompt: e.question.prompt });
          break;
        case "roundEnd": {
          this.pushEvent({ kind: "roundEnd", seq: 0, at: e.at, round: e.round });
          const r = m.round;
          const openerIdx = r.openerIndex;
          const pos = (seat: string) => (m.order.indexOf(seat) - openerIdx + m.order.length) % m.order.length;
          this.log?.write({
            type: "round_end",
            room: this.code,
            at: e.at,
            round: e.round,
            questionId: r.question.id,
            reason: e.reason,
            seats: m.order.length,
            durationMs: e.at - r.previewEndsAt,
            turnsBySeatPosition: Object.fromEntries(m.order.map((s) => [pos(s), r.turnsBySeat[s] ?? 0])),
            timeoutsBySeatPosition: Object.fromEntries(m.order.map((s) => [pos(s), r.timeoutsBySeat[s] ?? 0])),
            pointsBySeatPosition: Object.fromEntries(m.order.map((s) => [pos(s), e.banked[s]?.pick?.points ?? 0])),
            emptyChairs: m.order.filter((s) => !e.banked[s]?.pick).length,
            takenCount: r.taken.length,
          });
          break;
        }
        case "matchStart":
          this.pushEvent({ kind: "matchStart", seq: 0, at: e.at });
          break;
        case "matchEnd": {
          this.matchesPlayed++;
          this.recordPlay(e.at, e.abandoned ? "abandoned" : "finished");
          const st = m.standings();
          if (!e.abandoned) for (const s of st) if (s.winner) this.people.get(s.seat)!.wins++;
          for (const p of this.people.values()) if (p.bot) p.ready = true;
          this.pushEvent({ kind: "matchEnd", seq: 0, at: e.at, abandoned: e.abandoned });
          this.log?.write({ type: "match_end", room: this.code, at: e.at, abandoned: e.abandoned, standings: st.map((s) => ({ total: s.total, filled: s.filled, rank: s.rank, seatIndex: m.order.indexOf(s.seat) })) });
          break;
        }
        case "paused":
        case "resumed":
          break;
      }
    }
  }

  /** Save how long each person played this match. Runs once per match. */
  recordPlay(now: number, end: "finished" | "abandoned" | "restart") {
    const from = this.playStartedAt;
    if (from === null || !this.match) return;
    this.playStartedAt = null;
    for (const seat of this.match.order) {
      const p = this.people.get(seat);
      if (!p?.visitor) continue;
      this.stats?.track("play", p.visitor, { seconds: Math.max(0, Math.round(((p.goneAt ?? now) - from) / 1000)), end });
    }
    this.stats?.track("finish", null, { abandoned: end !== "finished" });
  }

  private resolvePredictions(turnId: number, outcome: "survive" | "caught") {
    const map = this.predictions.get(turnId);
    if (!map) return;
    for (const [pid, call] of map) {
      const p = this.people.get(pid);
      if (!p) continue;
      p.calls.total++;
      if (call === outcome) p.calls.right++;
    }
    this.predictions.delete(turnId);
  }

  private pushEvent(e: RoomEvent) {
    e.seq = ++this.seq;
    this.transport.event(e);
  }

  private names(msg: string): string {
    return msg.replace(/@@([^@]+)@@/g, (_, id) => this.people.get(id)?.nickname ?? "someone");
  }

  // ---------------------------------------------------------------- views

  broadcast() {
    this.revision++;
    for (const p of this.people.values()) if (p.connections > 0) this.transport.snapshot(p.id, this.view(p.id));
  }

  view(personId: string): RoomView {
    const m = this.match;
    const people: PersonView[] = [...this.people.values()]
      .sort((a, b) => a.joinedAt - b.joinedAt)
      .map((p) => ({
        id: p.id,
        nickname: p.nickname,
        jerseyColor: p.jerseyColor,
        jerseyNumber: p.jerseyNumber,
        avatar: p.avatar,
        connected: p.connections > 0,
        seated: p.seated,
        ready: p.ready,
        wins: p.wins,
        calls: { ...p.calls },
        bot: !!p.bot,
      }));
    const base = {
      code: this.code,
      revision: this.revision,
      serverNow: this.clock.now(),
      you: personId,
      hostId: this.hostId,
      people,
      dataVersion: this.bank.meta.version,
      coverageLabel: this.bank.meta.coverageLabel,
      matchesPlayed: this.matchesPlayed,
      courtSetting: this.courtSetting,
      court: this.lobbyCourt,
    };
    if (!m) return { ...base, phase: "lobby", match: null };
    base.court = this.courtPlan[Math.min(m.round.index, this.courtPlan.length - 1)] ?? this.lobbyCourt;
    const r = m.round;
    const preds = this.predictions.get(r.turnId);
    const lineups: Record<string, SlotView[]> = {};
    const totals: Record<string, number> = {};
    const penalties: Record<string, number> = {};
    for (const s of m.order) {
      lineups[s] = m.lineups[s].filter(Boolean).map((slot) => ({
        round: slot.round,
        prompt: m.questions[slot.round].prompt,
        pick: slot.pick ? pickView(slot.pick) : null,
      }));
      penalties[s] = penaltyTotal(m.penalties[s]);
      totals[s] = m.lineups[s].reduce((a, slot) => a + (slot?.pick?.points ?? 0), 0) - penalties[s];
    }
    const results = m.phase === "results";
    return {
      ...base,
      phase: m.phase,
      match: {
        order: m.order.slice(),
        round: {
          index: r.index,
          total: m.questions.length,
          prompt: r.question.prompt,
          definition: r.question.definition,
          family: r.question.family,
          stage: r.stage,
          previewEndsAt: r.previewEndsAt,
          holder: r.holder,
          turnId: r.turnId,
          catchAt: r.catchAt,
          openingDeadline: r.stage === "opening" ? r.deadline : null,
          openingTurnMs: m.cfg.openingTurnMsByRoomSize[m.order.length] ?? openingTurnMs(m.order.length),
          safeUntil: r.stage === "hot" ? r.catchAt + m.cfg.minTurnMs : null,
          lap: r.stage === "hot" && r.survivors.length ? Math.min(m.cfg.maxExtraLaps, Math.floor(r.hotPasses / r.survivors.length) + 1) : null,
          laps: m.cfg.maxExtraLaps,
          hotStartedAt: r.hotStartedAt,
          finalLap: m.finalLap,
          live: Object.fromEntries(m.order.map((s) => [s, r.live[s] ? pickView(r.live[s]!) : null])),
          out: r.out.slice(),
          taken: r.taken.map((t) => ({ name: t.name, by: t.by, replaced: t.replaced })),
          caught: r.caught,
          lostPick: this.lostPick ? pickView(this.lostPick) : null,
          endReason: r.endReason,
          recapEndsAt: r.recapEndsAt,
          skipped: this.recapSkipsRound === r.index ? [...this.recapSkips] : [],
          endedAt: r.endedAt,
          predictions: {
            survive: preds ? [...preds.values()].filter((c) => c === "survive").length : 0,
            caught: preds ? [...preds.values()].filter((c) => c === "caught").length : 0,
            yours: preds?.get(personId) ?? null,
          },
        },
        lineups,
        totals,
        penalties,
        standings: results ? m.standings() : null,
        awards: results ? awards(m) : null,
        paused: m.pausedAt !== null,
        manualPause: this.manualPause && m.pausedAt !== null,
        canPause: this.canPause(personId),
        aloneUntil: this.aloneUntil,
        abandoned: m.abandoned,
      },
    };
  }

  isIdle(now: number, maxIdleMs: number) {
    return this.humansConnected() === 0 && now - this.lastActivity > maxIdleMs;
  }

  dispose() {
    this.cancelTimer?.();
  }
}

function pickView(p: Pick): PickView {
  return { playerId: p.playerId, name: p.name, points: p.points, evidence: p.evidence };
}

function awards(m: Match): Awards {
  const st = m.standings();
  let pull: { seat: string; pick: Pick } | null = null;
  const bestBySeat: Awards["bestBySeat"] = {};
  for (const s of m.order) {
    let best: Pick | null = null;
    for (const slot of m.lineups[s]) {
      const pk = slot?.pick;
      if (!pk) continue;
      if (!best || pk.points > best.points) best = pk;
      if (!pull || pk.points > pull.pick.points || (pk.points === pull.pick.points && pk.at < pull.pick.at)) pull = { seat: s, pick: pk };
    }
    bestBySeat[s] = best ? pickView(best) : null;
  }
  return {
    deepestBag: m.abandoned ? [] : st.filter((x) => x.winner).map((x) => x.seat),
    pullOfTheGame: pull ? { seat: pull.seat, pick: pickView(pull.pick) } : null,
    bestBySeat,
  };
}
