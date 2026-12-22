import type { Server, Socket } from "socket.io";
import type { Bank } from "../data/bank";
import type { ClientToServer, ServerToClient } from "../shared/protocol";
import { Room, realClock, type Clock } from "./room";
import type { GameLog } from "./log";
import { isVisitorId, type Stats } from "./stats";
import type { GameConfig } from "../shared/config";

const CODE_ALPHABET = "BCDFGHJKLMNPQRSTVWXZ"; // no vowels: no accidental words, no 0/O confusion
const ROOM_IDLE_MS = 2 * 60 * 60 * 1000;

type IO = Server<ClientToServer, ServerToClient>;
type Sock = Socket<ClientToServer, ServerToClient>;

/** Single authoritative process with an in-memory room store. Restarting the server clears rooms. */
export class RoomRegistry {
  rooms = new Map<string, Room>();

  constructor(
    private io: IO,
    private bank: Bank,
    private log?: GameLog,
    private clock: Clock = realClock,
    private config?: Partial<GameConfig>,
    private playStats?: Stats,
  ) {
    setInterval(() => this.sweep(), 10 * 60 * 1000).unref();
  }

  create(): Room {
    let code = "";
    do {
      code = Array.from({ length: 4 }, () => CODE_ALPHABET[Math.floor(Math.random() * CODE_ALPHABET.length)]).join("");
    } while (this.rooms.has(code));
    const room = new Room(
      code,
      this.bank,
      {
        snapshot: (personId, view) => this.io.to(`p:${code}:${personId}`).emit("snapshot", view),
        event: (e) => this.io.to(`r:${code}`).emit("event", e),
      },
      this.clock,
      Math.random,
      this.log,
      this.config,
    );
    room.stats = this.playStats;
    this.rooms.set(code, room);
    return room;
  }

  get(code: string): Room | undefined {
    return this.rooms.get(String(code ?? "").toUpperCase().trim());
  }

  /** Count play time in games that a restart is about to end. */
  recordOpenGames() {
    for (const r of this.rooms.values()) r.recordPlay(this.clock.now(), "restart");
  }

  /** Live counts for the home page. */
  stats() {
    let playing = 0;
    let courts = 0;
    for (const r of this.rooms.values()) {
      const n = r.humansConnected();
      playing += n;
      if (n) courts++;
    }
    return { playing, courts };
  }

  sweep() {
    const now = this.clock.now();
    for (const [code, room] of this.rooms) {
      if (room.isIdle(now, ROOM_IDLE_MS)) {
        room.dispose();
        this.rooms.delete(code);
      }
    }
  }
}

export function attachSockets(io: IO, registry: RoomRegistry) {
  io.on("connection", (socket: Sock) => {
    let room: Room | null = null;
    let personId: string | null = null;
    const visitor = isVisitorId(socket.handshake.auth?.visitor) ? socket.handshake.auth.visitor : undefined;

    const enter = (r: Room, ack: ReturnType<Room["join"]>) => {
      room = r;
      personId = ack.personId!;
      socket.join(`r:${r.code}`);
      socket.join(`p:${r.code}:${personId}`);
      socket.emit("snapshot", r.view(personId));
    };

    socket.on("time:ping", (_t0, ack) => typeof ack === "function" && ack(Date.now()));

    socket.on("room:create", ({ profile }, ack) => {
      if (room) return ack({ ok: false, error: "Already in a room." });
      const r = registry.create();
      const res = r.join(profile, undefined, visitor);
      enter(r, res);
      ack(res);
    });

    socket.on("room:join", ({ code, profile, token }, ack) => {
      if (room) return ack({ ok: false, error: "Already in a room." });
      const r = registry.get(code);
      if (!r) return ack({ ok: false, error: "That room doesn't exist (or the server restarted). Start a new pickup." });
      const res = r.join(profile, token, visitor);
      enter(r, res);
      ack(res);
    });

    socket.on("profile:update", ({ profile }) => room && personId && room.updateProfile(personId, profile));
    socket.on("match:start", (ack) => {
      const res = room && personId ? room.startMatch(personId) : { ok: false, error: "Not in a room." };
      if (typeof ack === "function") ack(res);
    });
    socket.on("answer:submit", (p, ack) => {
      if (typeof ack !== "function") return;
      if (!room || !personId) return ack({ ok: false, code: "not_playing", message: "Not in a room." });
      ack(room.submit(personId, Number(p?.turnId), String(p?.requestId ?? ""), String(p?.text ?? ""), p?.confirmPlayerId ? String(p.confirmPlayerId) : undefined));
    });
    socket.on("react", (p) => room && personId && room.react(personId, p?.emote));
    socket.on("predict", (p) => room && personId && room.predict(personId, Number(p?.turnId), p?.call));
    socket.on("bot:add", (ack) => {
      const res = room && personId ? room.addBot(personId) : { ok: false, error: "Not in a room." };
      if (typeof ack === "function") ack(res);
    });
    socket.on("bot:remove", (p, ack) => {
      const res = room && personId ? room.removeBot(personId, String(p?.id ?? "")) : { ok: false, error: "Not in a room." };
      if (typeof ack === "function") ack(res);
    });
    socket.on("room:court", (p) => room && personId && room.setCourt(personId, p?.court));
    socket.on("match:skip", () => {
      if (room && personId) room.skipRecap(personId);
    });
    socket.on("match:pause", (ack) => {
      const res = room && personId ? room.togglePause(personId) : { ok: false, error: "Not in a room." };
      if (typeof ack === "function") ack(res);
    });
    socket.on("room:leave", () => {
      if (!room || !personId) return;
      room.leave(personId);
      socket.leave(`r:${room.code}`);
      socket.leave(`p:${room.code}:${personId}`);
      room = null;
      personId = null;
    });
    socket.on("rematch:ready", (p) => room && personId && room.setReady(personId, !!p?.ready));
    socket.on("dispute", (p, ack) => {
      const ok = !!(room && personId && room.dispute(personId, Number(p?.round), String(p?.seat ?? ""), String(p?.note ?? "")));
      if (typeof ack === "function") ack({ ok });
    });
    socket.on("disconnect", () => {
      if (room && personId) room.disconnect(personId);
    });
  });
}
