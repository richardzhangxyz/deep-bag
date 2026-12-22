"use client";
import { useCallback, useEffect, useRef, useState } from "react";
import { io, type Socket } from "socket.io-client";
import type { ClientToServer, Emote, JoinAck, Profile, RoomEvent, RoomView, ServerToClient, SubmitAck } from "@/src/shared/protocol";
import type { CourtSetting } from "@/src/shared/courts";
import { loadToken, saveToken } from "./storage";
import { visitorId } from "./visitor";

type Sock = Socket<ServerToClient, ClientToServer>;

export type ConnState = "connecting" | "joined" | "reconnecting" | "error";

export interface RoomApi {
  view: RoomView | null;
  conn: ConnState;
  error: string | null;
  /** Server time estimate (ms). */
  now: () => number;
  /** Subscribe to ordered room events (for animations and sounds). */
  onEvent: (fn: (e: RoomEvent) => void) => () => void;
  submit: (text: string, confirmPlayerId?: string) => Promise<SubmitAck>;
  start: () => Promise<{ ok: boolean; error?: string }>;
  react: (emote: Emote) => void;
  predict: (call: "survive" | "caught") => void;
  ready: (ready: boolean) => void;
  updateProfile: (p: Profile) => void;
  dispute: (round: number, seat: string, note: string) => Promise<boolean>;
  addBot: () => Promise<{ ok: boolean; error?: string }>;
  removeBot: (id: string) => Promise<{ ok: boolean; error?: string }>;
  setCourt: (court: CourtSetting) => void;
  togglePause: () => Promise<{ ok: boolean; error?: string }>;
  skipRecap: () => void;
  leave: () => void;
}

let reqCounter = 0;

/**
 * Join (or create, when code is "new") a room and keep a live snapshot. A private reconnect
 * token in localStorage restores the same seat after refresh or a dropped connection.
 */
export function useRoom(code: string, profile: Profile | null, onCreated?: (code: string) => void): RoomApi {
  const [view, setView] = useState<RoomView | null>(null);
  const [conn, setConn] = useState<ConnState>("connecting");
  const [error, setError] = useState<string | null>(null);
  const sockRef = useRef<Sock | null>(null);
  const offsetRef = useRef(0);
  const listeners = useRef(new Set<(e: RoomEvent) => void>());
  const codeRef = useRef(code);
  const lastSeq = useRef(0);
  const viewRef = useRef<RoomView | null>(null);

  useEffect(() => {
    if (!profile) return;
    const s: Sock = io({ auth: { visitor: visitorId() }, transports: ["websocket", "polling"], reconnectionDelay: 500, reconnectionDelayMax: 3000 });
    sockRef.current = s;

    const syncClock = () => {
      const samples: number[] = [];
      let n = 0;
      const once = () => {
        const t0 = Date.now();
        s.emit("time:ping", t0, (serverNow: number) => {
          const t1 = Date.now();
          samples.push(serverNow - (t0 + t1) / 2);
          if (++n < 5) setTimeout(once, 120);
          else {
            samples.sort((a, b) => a - b);
            offsetRef.current = samples[Math.floor(samples.length / 2)];
          }
        });
      };
      once();
    };

    const join = () => {
      const c = codeRef.current;
      const done = (a: JoinAck) => {
        if (!a.ok) {
          setError(a.error ?? "Could not join.");
          setConn("error");
          return;
        }
        codeRef.current = a.code!;
        saveToken(a.code!, a.token!);
        setConn("joined");
        setError(null);
        if (c === "new") onCreated?.(a.code!);
      };
      if (c === "new") s.emit("room:create", { profile }, done);
      else s.emit("room:join", { code: c, profile, token: loadToken(c) }, done);
    };

    s.on("connect", () => {
      syncClock();
      join();
    });
    s.on("disconnect", () => setConn("reconnecting"));
    s.on("connect_error", () => setConn("reconnecting"));
    s.on("snapshot", (v) => {
      if (viewRef.current && v.revision < viewRef.current.revision && v.code === viewRef.current.code) return;
      if (!offsetRef.current) offsetRef.current = v.serverNow - Date.now();
      viewRef.current = v;
      setView(v);
    });
    s.on("event", (e) => {
      if (e.seq <= lastSeq.current && e.kind !== "joined") return;
      lastSeq.current = e.seq;
      listeners.current.forEach((fn) => fn(e));
    });
    return () => {
      s.close();
      sockRef.current = null;
    };
    // Profile changes after joining go through updateProfile; only (re)connect on first profile.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [!!profile]);

  const now = useCallback(() => Date.now() + offsetRef.current, []);
  const onEvent = useCallback((fn: (e: RoomEvent) => void) => {
    listeners.current.add(fn);
    return () => void listeners.current.delete(fn);
  }, []);

  const submit = useCallback(
    (text: string, confirmPlayerId?: string) =>
      new Promise<SubmitAck>((resolve) => {
        const s = sockRef.current;
        const v = viewRef.current;
        if (!s || !v?.match) return resolve({ ok: false, message: "Not connected." });
        const requestId = `${Date.now().toString(36)}-${++reqCounter}`;
        let settled = false;
        const send = () =>
          s.emit("answer:submit", { turnId: v.match!.round.turnId, requestId, text, confirmPlayerId }, (a) => {
            if (settled) return;
            settled = true;
            resolve(a);
          });
        send();
        // Retry once with the same requestId if the ack is slow; the server deduplicates.
        setTimeout(() => !settled && s.connected && send(), 1500);
        setTimeout(() => {
          if (!settled) {
            settled = true;
            resolve({ ok: false, message: "Connection hiccup. Try again." });
          }
        }, 5000);
      }),
    [],
  );

  const start = useCallback(
    () => new Promise<{ ok: boolean; error?: string }>((resolve) => sockRef.current?.emit("match:start", resolve) ?? resolve({ ok: false })),
    [],
  );
  const react = useCallback((emote: Emote) => sockRef.current?.emit("react", { emote }), []);
  const predict = useCallback((call: "survive" | "caught") => {
    const v = viewRef.current;
    if (v?.match) sockRef.current?.emit("predict", { turnId: v.match.round.turnId, call });
  }, []);
  const ready = useCallback((r: boolean) => sockRef.current?.emit("rematch:ready", { ready: r }), []);
  const updateProfile = useCallback((p: Profile) => sockRef.current?.emit("profile:update", { profile: p }), []);
  const dispute = useCallback(
    (round: number, seat: string, note: string) =>
      new Promise<boolean>((resolve) => sockRef.current?.emit("dispute", { round, seat, note }, (a) => resolve(a.ok)) ?? resolve(false)),
    [],
  );

  const addBot = useCallback(
    () => new Promise<{ ok: boolean; error?: string }>((resolve) => sockRef.current?.emit("bot:add", resolve) ?? resolve({ ok: false })),
    [],
  );
  const removeBot = useCallback(
    (id: string) => new Promise<{ ok: boolean; error?: string }>((resolve) => sockRef.current?.emit("bot:remove", { id }, resolve) ?? resolve({ ok: false })),
    [],
  );
  const setCourt = useCallback((court: CourtSetting) => sockRef.current?.emit("room:court", { court }), []);
  const togglePause = useCallback(
    () => new Promise<{ ok: boolean; error?: string }>((resolve) => sockRef.current?.emit("match:pause", resolve) ?? resolve({ ok: false })),
    [],
  );
  const leave = useCallback(() => {
    const s = sockRef.current;
    if (!s) return;
    s.emit("room:leave");
    const c = viewRef.current?.code;
    if (c) saveToken(c, "");
    setTimeout(() => s.close(), 150);
  }, []);
  const skipRecap = useCallback(() => {
    sockRef.current?.emit("match:skip");
  }, []);
  return { view, conn, error, now, onEvent, submit, start, react, predict, ready, updateProfile, dispute, addBot, removeBot, setCourt, togglePause, skipRecap, leave };
}
