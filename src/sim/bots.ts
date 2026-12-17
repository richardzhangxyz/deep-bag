/**
 * Simulated clients for load and agreement checks. Bots read the local data index to find
 * valid answers (a real client never sees eligible lists).
 */
import { io, type Socket } from "socket.io-client";
import type { Bank } from "../data/bank";
import type { ClientToServer, JoinAck, RoomView, ServerToClient } from "../shared/protocol";

type Sock = Socket<ServerToClient, ClientToServer>;

export interface BotOptions {
  url: string;
  clients: number;
  matches: number;
  bank: Bank;
  /** Probability a bot answers on its turn (otherwise it lets the clock run). */
  answerRate?: number;
  /** Delay before answering, ms. */
  thinkMs?: number;
  timeoutMs?: number;
  log?: (msg: string) => void;
}

export interface BotResult {
  code: string;
  finalViews: RoomView[];
  matchesCompleted: number;
}

const COLORS = ["#e4572e", "#2e86de", "#f2c14e", "#3bb273", "#9b5de5", "#f15bb5", "#00bbf9", "#ff8c42"];

export async function runBots(opts: BotOptions): Promise<BotResult> {
  const { url, clients, matches, bank } = opts;
  const answerRate = opts.answerRate ?? 0.85;
  const think = opts.thinkMs ?? 30;
  const log = opts.log ?? (() => {});
  const socks: Sock[] = [];
  const views: (RoomView | null)[] = Array(clients).fill(null);
  const ids: string[] = [];
  const pending = new Set<string>();
  let completed = 0;

  const connect = () => io(url, { transports: ["websocket"], forceNew: true, reconnection: false }) as Sock;
  const profile = (i: number) => ({ nickname: `Bot${i + 1}`, jerseyColor: COLORS[i % COLORS.length], jerseyNumber: i + 1, avatar: "hooper" as const });
  const ack = <T,>(fn: (cb: (a: T) => void) => void) => new Promise<T>((res) => fn(res));

  const host = connect();
  socks.push(host);
  const created = await ack<JoinAck>((cb) => host.emit("room:create", { profile: profile(0) }, cb));
  if (!created.ok) throw new Error(created.error);
  const code = created.code!;
  ids.push(created.personId!);
  for (let i = 1; i < clients; i++) {
    const s = connect();
    socks.push(s);
    const j = await ack<JoinAck>((cb) => s.emit("room:join", { code, profile: profile(i) }, cb));
    if (!j.ok) throw new Error(j.error);
    ids.push(j.personId!);
  }
  log(`room ${code} with ${clients} bots`);

  return new Promise<BotResult>((resolve, reject) => {
    const timer = setTimeout(() => {
      socks.forEach((s) => s.close());
      reject(new Error(`bots timed out after ${completed} matches`));
    }, opts.timeoutMs ?? 120000);

    let lastMatchEndSeen = 0;
    socks.forEach((s, i) => {
      s.on("snapshot", (v) => {
        views[i] = v;
        const m = v.match;
        if (i === 0 && v.phase === "results" && v.matchesPlayed > lastMatchEndSeen) {
          lastMatchEndSeen = v.matchesPlayed;
          completed = v.matchesPlayed;
          log(`match ${completed} done: ${m!.standings!.map((x) => `${v.people.find((p) => p.id === x.seat)?.nickname}=${x.total}`).join(" ")}`);
          if (completed >= matches) {
            // give the other clients a moment to receive the final snapshot
            setTimeout(() => {
              clearTimeout(timer);
              const finals = views.slice() as RoomView[];
              socks.forEach((x) => x.close());
              resolve({ code, finalViews: finals, matchesCompleted: completed });
            }, 300);
          } else {
            socks.forEach((x) => x.emit("rematch:ready", { ready: true }));
          }
          return;
        }
        if (!m) return;
        const r = m.round;
        const me = ids[i];
        if ((r.stage === "opening" || r.stage === "hot") && r.holder === me) {
          const key = `${me}:${r.turnId}`;
          if (pending.has(key)) return;
          pending.add(key);
          if (Math.random() > answerRate) return; // let the clock run
          const wait = Math.max(0, r.catchAt - v.serverNow) + think;
          setTimeout(() => {
            const q = [...bank.questions.values()].find((x) => x.prompt === r.prompt);
            if (!q) return;
            const taken = new Set(r.taken.map((t) => t.name));
            const mine = new Set(m.lineups[me].map((sl) => sl.pick?.name));
            const choice = Object.keys(q.eligible)
              .map((id) => bank.player(id)!)
              .find((p) => !taken.has(p.name) && !mine.has(p.name) && bank.resolve(p.name).kind === "match" && (bank.resolve(p.name) as { playerId: string }).playerId === p.id);
            if (!choice) return;
            s.emit("answer:submit", { turnId: r.turnId, requestId: `${key}:1`, text: choice.name }, (a) => {
              if (!a.ok && a.code !== "stale_turn" && a.code !== "late") log(`bot ${i} rejected: ${a.code} ${a.message}`);
            });
          }, wait);
        }
        // Non-holders occasionally react and predict.
        if (r.holder && r.holder !== me && Math.random() < 0.05) s.emit("react", { emote: "WHO?" });
        if (r.holder && r.holder !== me && r.predictions.yours === null && Math.random() < 0.3) s.emit("predict", { turnId: r.turnId, call: Math.random() < 0.5 ? "survive" : "caught" });
      });
    });
    host.emit("match:start", (a) => {
      if (!a.ok) reject(new Error(a.error));
    });
  });
}
