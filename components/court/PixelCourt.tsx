"use client";
import { useEffect, useLayoutEffect, useMemo, useRef, useState, type CSSProperties, type ReactNode } from "react";
import { courtSeats } from "@/lib/seats";
import { heatLevel } from "@/lib/useNow";
import { tierFor } from "@/src/shared/passes";
import { EMOTE_ICON, EMOTE_LABEL, type Emote, type PersonView, type RoomEvent, type RoomView } from "@/src/shared/protocol";
import { sfx } from "@/lib/sound";
import { Director, WINDUP_MS, clamp01, easeInOut } from "./director";
import { drawLive, layoutFor, renderBackdrop, type Layout } from "./pixel/scene";
import { INK, drawBall, inkOn, px, stampPlayer, type Expr, type PoseName } from "./pixel/sprites";

interface Props {
  view: RoomView;
  now: () => number;
  onEvent: (fn: (e: RoomEvent) => void) => () => void;
  reducedMotion: boolean;
}

/** Art pixels from the feet to just above the tallest hairstyle. */
const HEAD_ROOM = 46;

const TIER_TRAIL: Record<string, string> = { behindBack: "#b388ff", noLook: "#ffd166", bounce: "#7ee0a1", chest: "#cfd8e3" };

interface SeatPx {
  id: string;
  x: number;
  y: number;
}

function seatPixels(ids: string[], L: Layout): SeatPx[] {
  // Even spacing along a shallow arc that opens toward the viewer: middle seats stand deeper on
  // court, the ends come forward. Same pass order as the 3D layout (left to right).
  const n = ids.length;
  const top = L.horizon + 28;
  const bottom = L.H - 24;
  const spacing = n <= 1 ? 0 : Math.min(44, (L.W - 30) / (n - 1));
  return ids.map((id, i) => {
    const u = n <= 1 ? 0 : (i / (n - 1)) * 2 - 1;
    const depth = 1 - u * u;
    return { id, x: Math.round(L.W / 2 + (i - (n - 1) / 2) * spacing), y: Math.round(bottom - depth * Math.max(0, bottom - top) * 0.75 - (n <= 2 ? 10 : 0)) };
  });
}

/** Original pixel-art street court: the default Deep Bag stage. */
export default function PixelCourt({ view, now, onEvent, reducedMotion }: Props) {
  const wrap = useRef<HTMLDivElement>(null);
  const canvas = useRef<HTMLCanvasElement>(null);
  const [size, setSize] = useState<{ w: number; h: number } | null>(null);
  const [fresh, setFresh] = useState<Set<string>>(new Set());
  const [bubbles, setBubbles] = useState<{ id: number; seat: string; emote: string }[]>([]);
  const director = useMemo(() => new Director(), []);
  director.now = now;
  director.reducedMotion = reducedMotion;

  // Integer upscale keeps every art pixel square and crisp.
  const scale = size ? Math.max(2, Math.floor(Math.min(size.w / 190, size.h / 150))) : 2;
  const L = useMemo(() => (size ? layoutFor(Math.ceil(size.w / scale), Math.ceil(size.h / scale)) : null), [size, scale]);

  useEffect(() => {
    const el = wrap.current;
    if (!el) return;
    const ro = new ResizeObserver(() => setSize({ w: el.clientWidth, h: el.clientHeight }));
    ro.observe(el);
    setSize({ w: el.clientWidth, h: el.clientHeight });
    return () => ro.disconnect();
  }, []);

  const r = view.match?.round;
  director.holder = r?.holder ?? null;
  director.stage = r?.stage ?? "lobby";
  director.phase = view.phase;
  director.winners = new Set(view.match?.standings?.filter((s) => s.winner).map((s) => s.seat) ?? []);
  if (r?.stage !== "done") {
    director.deadBallAt = null;
    director.deadBallSeat = null;
  }

  useEffect(
    () =>
      onEvent((e) => {
        const t = now();
        switch (e.kind) {
          case "pass":
            setFresh((f) => new Set(f).add(e.from));
            setTimeout(() => setFresh((f) => { const n = new Set(f); n.delete(e.from); return n; }), 5000);
            director.seat(e.from).pass = { type: e.passType, release: e.releaseAt, catchAt: e.catchAt, to: e.to };
            if (e.to) {
              director.seat(e.to).receive = { from: e.from, release: e.releaseAt, catchAt: e.catchAt };
              director.flight = { from: e.from, to: e.to, type: e.passType, release: e.releaseAt, catchAt: e.catchAt };
            }
            break;
          case "openingTimeout":
            director.seat(e.seat).timeoutAt = t;
            break;
          case "buzzer":
            director.buzzAt = e.at;
            if (e.holder) {
              director.seat(e.holder).caughtAt = e.at;
              director.deadBallAt = e.at;
              director.deadBallSeat = e.holder;
            }
            break;
          case "roundPreview":
            director.seats.forEach((s) => {
              s.caughtAt = undefined;
              s.timeoutAt = undefined;
            });
            director.flight = null;
            break;
          case "reaction":
            director.seat(e.from).reaction = { emote: e.emote, at: t };
            // One bubble per person at a time; the newest replaces the last.
            setBubbles((bs) => [...bs.filter((b) => b.seat !== e.from), { id: e.seq, seat: e.from, emote: e.emote }]);
            setTimeout(() => setBubbles((bs) => bs.filter((b) => b.id !== e.seq)), 3200);
            break;
          case "joined":
            director.seat(e.person).enteredAt = t;
            break;
        }
      }),
    [onEvent, director, now],
  );

  const seats = courtSeats(view);
  const seatKey = seats.join(",");
  const placed = useMemo(() => (L ? seatPixels(seatKey ? seatKey.split(",") : [], L) : []), [L, seatKey]);
  const progress = view.phase === "results" ? 1 : view.match ? Math.min(1, (r?.index ?? 0) / Math.max(1, (r?.total ?? 5) - 1)) : 0;

  // Latest props for the render loop without restarting it.
  const live = useRef({ view, placed, progress });
  live.current = { view, placed, progress };

  const court = view.court;
  const backdrop = useMemo(() => (L && typeof document !== "undefined" ? renderBackdrop(L, progress, court) : null), [L, progress, court]);

  useEffect(() => {
    const cv = canvas.current;
    if (!cv || !L || !backdrop) return;
    const c = cv.getContext("2d")!;
    c.imageSmoothingEnabled = false;
    const hands = new Map<string, [number, number]>();
    const chest = new Map<string, [number, number]>();
    let raf = 0;

    const frame = () => {
      raf = requestAnimationFrame(frame);
      const { view: v, placed: P, progress: prog } = live.current;
      const t = director.now();
      const rd = v.match?.round;
      const heat = rd?.stage === "hot" ? heatLevel(rd.hotStartedAt, t) : 0;
      const reduced = director.reducedMotion;
      if (!backdrop.width || !backdrop.height || !cv.width || !cv.height) return;
      c.drawImage(backdrop, 0, 0);
      drawLive(c, L, prog, t, reduced, court);

      const people = new Map(v.people.map((p) => [p.id, p]));
      const xOf = (id: string | null | undefined) => P.find((p) => p.id === id)?.x;
      const inPlay = rd && (rd.stage === "opening" || rd.stage === "hot");
      const next = nextReceiver(v, P.map((p) => p.id));
      const flight = director.flight && t < director.flight.catchAt + 40 ? director.flight : null;

      // Round winner (best banked pick) takes a celebration shot: dunk, layup or three.
      if (rd?.stage === "done" && v.phase !== "results" && (!director.shot || director.shot.round !== rd.index)) {
        let best: string | null = null;
        for (const p of P) {
          const pk = rd.live[p.id];
          if (pk && !rd.out.includes(p.id) && rd.caught !== p.id && (!best || pk.points > rd.live[best]!.points)) best = p.id;
        }
        if (best) {
          const pts = rd.live[best]!.points;
          const at = (director.buzzAt ?? t) + (rd.caught ? 1500 : 700);
          director.shot = { round: rd.index, seat: best, at, kind: pts >= 75 ? "dunk" : pts >= 45 ? "three" : "layup" };
          if (!reduced) setTimeout(() => sfx.cheer(), Math.max(0, at + SHOT.make - t));
        } else director.shot = { round: rd.index, seat: "", at: 0, kind: "layup" };
      }
      if (rd?.stage !== "done") director.shot = null;
      let shotBall: [number, number] | null = null;

      const order = [...P].sort((a, b) => a.y - b.y);
      for (const seat of order) {
        const person = people.get(seat.id);
        if (!person) continue;
        const s = director.seat(seat.id);
        const isHolder = inPlay && rd!.holder === seat.id;
        const out = !!rd && (rd.out.includes(seat.id) || rd.caught === seat.id);
        let x = seat.x;
        let pose: PoseName = "idle";
        let expr: Expr = "neutral";
        let facing: -1 | 0 | 1 = 0;
        let lift = 0;
        let phase = 0;
        const faceTo = (other: string | null | undefined): -1 | 0 | 1 => {
          const ox = xOf(other);
          return ox == null || ox === x ? 0 : ox > x ? 1 : -1;
        };

        // Walk in from the street side.
        const walkT = (t - s.enteredAt) / 1600;
        if (walkT < 1 && v.phase === "lobby" && !reduced) {
          const k = 1 - Math.pow(1 - walkT, 2);
          x = Math.round(L.W + 14 + (seat.x - L.W - 14) * k);
          pose = "walk";
          phase = (walkT * 5) % 1;
          facing = -1;
          expr = "happy";
        }

        // Waiting for the ball: everyone still in gets in a stance and tracks the holder; whoever
        // is next asks for it. In the lobby, people fidget and wave now and then.
        if (pose === "idle" && inPlay && !out && !isHolder) {
          const flightTo = flight && t < flight.catchAt ? flight.to : null;
          facing = faceTo(flightTo ?? rd!.holder);
          if (next === seat.id) {
            pose = "callBall";
            phase = ((t / 1000) * 2.2) % 1;
            expr = "focus";
          } else {
            pose = "ready";
            phase = ((t / 1000) * 0.9 + seat.x * 0.05) % 1;
            lift = !reduced && Math.floor(t / 280 + seat.x) % 2 === 0 ? 1 : 0;
            expr = heat >= 4 ? "shock" : "neutral";
          }
        } else if (pose === "idle" && !inPlay && v.phase === "lobby" && !reduced) {
          const cyc = (t / 1000 + seat.x * 0.53) % 9;
          if (cyc < 1.1) {
            pose = "wave";
            phase = cyc / 1.1;
            expr = "happy";
          } else if (cyc > 4.5 && cyc < 5.3) {
            pose = "ready";
            lift = Math.round(Math.abs(Math.sin((cyc - 4.5) * Math.PI * 2.5)) * 3);
            expr = "happy";
          }
        }

        if (isHolder && !s.receive && !s.pass) {
          pose = "dribble";
          phase = ((t / 1000) * (1.6 + heat * 0.45)) % 1;
          expr = heat >= 4 ? "shock" : "focus";
        }
        if (s.receive) {
          const { catchAt, from } = s.receive;
          facing = faceTo(from);
          if (t < catchAt) {
            pose = "receive";
            expr = "focus";
          } else if (t < catchAt + 320) {
            pose = "absorb";
            expr = "happy";
          } else s.receive = undefined;
        }
        if (s.pass) {
          const el = t - s.pass.release;
          facing = faceTo(s.pass.to);
          if (el > 760) s.pass = undefined;
          else if (el < WINDUP_MS) pose = s.pass.type === "behindBack" ? "behindWind" : "windup";
          else {
            pose = s.pass.type === "bounce" ? "bounceRelease" : s.pass.type === "behindBack" ? "behindRelease" : s.pass.type === "noLook" ? "noLook" : "release";
            expr = s.pass.type === "noLook" || s.pass.type === "behindBack" ? "happy" : "focus";
          }
        }
        if (s.timeoutAt && t - s.timeoutAt < 1500) {
          pose = "timeout";
          expr = "sad";
        }
        if (s.caughtAt && t - s.caughtAt < 9000) {
          pose = "caught";
          expr = t - s.caughtAt < 1400 ? "shock" : "sad";
        }
        if (s.reaction && t - s.reaction.at < 1500) {
          const f = (t - s.reaction.at) / 1500;
          switch (s.reaction.emote) {
            case "Knows ball":
            case "🔥":
              pose = "cheer";
              expr = "happy";
              lift = reduced ? 0 : Math.round(Math.max(0, Math.sin(f * Math.PI * 3)) * 4);
              break;
            case "WHO?":
              pose = "shrug";
              expr = "shock";
              break;
            case "😂":
              pose = "laughing";
              expr = "laugh";
              lift = reduced ? 0 : Math.round(Math.abs(Math.sin(f * Math.PI * 8)));
              break;
            case "🧱":
              pose = "facepalm";
              expr = "sad";
              break;
            default:
              pose = "timeout";
              expr = "shock";
          }
        }
        if (v.phase === "results") {
          if (director.winners.has(seat.id)) {
            pose = "cheer";
            expr = "happy";
            lift = reduced ? 0 : Math.round(Math.max(0, Math.sin((t / 1000) * 6 + seat.x)) * 5);
          } else {
            pose = "clap";
            phase = ((t / 1000) * 2.5 + seat.x * 0.1) % 1;
            expr = "happy";
          }
        }
        let y = seat.y;
        const shot = director.shot;
        let shooting = false;
        if (shot && shot.seat === seat.id && rd?.stage === "done" && v.phase !== "results") {
          const e = t - shot.at;
          if (e >= 0 && e < SHOT.end) {
            shooting = true;
            const [rx] = L.rim;
            const side = seat.x < rx ? -1 : 1;
            const tx = shot.kind === "three" ? Math.round(rx + side * L.W * 0.24) : rx + side * 9;
            const ty = shot.kind === "three" ? L.horizon + Math.round((L.H - L.horizon) * 0.55) : L.horizon + 16;
            const k = e < SHOT.back ? easeInOut(e / SHOT.run) : 1 - easeInOut((e - SHOT.back) / (SHOT.end - SHOT.back));
            x = Math.round(seat.x + (tx - seat.x) * k);
            y = Math.round(seat.y + (ty - seat.y) * k);
            const fx: -1 | 0 | 1 = e < SHOT.back ? (tx > seat.x ? 1 : tx < seat.x ? -1 : 0) : tx > seat.x ? -1 : 1;
            facing = e > SHOT.run && e < SHOT.back ? 0 : fx;
            const jumpH = shot.kind === "dunk" ? 24 : shot.kind === "layup" ? 12 : 8;
            if (e < SHOT.run) {
              pose = "dribble";
              phase = (e / 260) % 1;
              expr = "focus";
            } else if (e < SHOT.run + 600) {
              const j = (e - SHOT.run) / 600;
              lift = Math.round(Math.sin(j * Math.PI) * jumpH);
              pose = shot.kind === "dunk" ? (j < 0.55 ? "cheer" : "hold") : j < 0.45 ? "windup" : "release";
              expr = "focus";
            } else if (e < SHOT.back) {
              pose = "cheer";
              expr = "happy";
              lift = Math.round(Math.max(0, Math.sin((e / 1000) * 9)) * 4);
            } else {
              pose = "walk";
              phase = (e / 250) % 1;
              expr = "happy";
            }
            if (reduced) lift = 0;
            // Ball path.
            const handY = ty - 40;
            const rel = SHOT.run + 300;
            const [rimX, rimY] = L.rim;
            if (e < SHOT.run) shotBall = null; // drawn by the dribble pose below
            else if (shot.kind === "dunk") {
              const peak = SHOT.run + 330;
              if (e < peak) shotBall = [x, y - 44 - lift];
              else if (e < SHOT.make) shotBall = [rimX, rimY - 6 + ((e - peak) / (SHOT.make - peak)) * 10];
              else shotBall = dropBall(e - SHOT.make, rimX, rimY + 6, L.horizon + 8);
            } else if (e < rel) shotBall = [x + side * -2, y - 42 - lift];
            else if (e < SHOT.make) {
              const f = clamp01((e - rel) / (SHOT.make - rel));
              const sx = tx;
              const sy = handY - 4;
              const arc = shot.kind === "three" ? 40 : 14;
              shotBall = [sx + (rimX - sx) * f, sy + (rimY - 6 - sy) * f - Math.sin(f * Math.PI) * arc];
            } else shotBall = dropBall(e - SHOT.make, rimX, rimY - 6, L.horizon + 8);
          }
        }
        if (expr === "neutral" && ((t / 1000 + seat.x * 0.37) % 4) < 0.14) expr = "blink";
        const bob = !reduced && pose === "idle" && Math.floor(t / 600 + seat.x) % 2 === 0 ? 1 : 0;

        // Ground markers: holder ring pulses and heats up; next receiver gets a soft ring.
        if (isHolder) {
          const hot = heat >= 3 && Math.floor(t / 180) % 2 === 0;
          ring(c, x, y, 11, 3, hot ? "#ff4d4d" : "#ffd166", Math.floor(t / 250) % 2 === 0 ? 1 : 0);
        } else if (next === seat.id) {
          ring(c, x, y, 10, 3, "#7dd3fc", 0);
        }
        // Shadow.
        c.globalAlpha = 0.35;
        px(c, x - 7, y - 1, 14, 2, INK);
        c.globalAlpha = 1;

        const benched = out && v.phase !== "results" && !(s.timeoutAt && t - s.timeoutAt < 1500) && !(s.caughtAt && t - s.caughtAt < 2500) && !shooting;
        if (benched && pose !== "caught") {
          pose = "idle";
          expr = "sad";
        }
        if (!person.connected || benched) c.globalAlpha = 0.45;
        const res = stampPlayer(c, x, y - bob, { avatar: person.avatar, jersey: person.jerseyColor, number: person.jerseyNumber, pose, expr, facing, phase, lift });
        c.globalAlpha = 1;
        hands.set(seat.id, [x + res.hand[0], y - bob + res.hand[1] - lift]);
        chest.set(seat.id, [x, y - bob - 18 - lift]);

        // Ball in hand (not while it is in the air).
        const flying = flight && t >= flight.release + WINDUP_MS && t < flight.catchAt;
        const passerHolding = flight && flight.from === seat.id && t < flight.release + WINDUP_MS;
        if ((shooting && pose === "dribble") || (isHolder && !flying && !(flight && flight.from === seat.id && t >= flight.release + WINDUP_MS)) || passerHolding) {
          if (pose === "dribble") {
            const [hx, hy] = hands.get(seat.id)!;
            const d = Math.abs(Math.sin(phase * Math.PI));
            const floor = y - 6;
            const by = floor - d * (floor - (hy + 4));
            c.globalAlpha = 0.3;
            px(c, hx - 2, y - 1, 5, 1, INK);
            c.globalAlpha = 1;
            drawBall(c, hx + 1, by);
          } else if (res.ballAtChest || pose === "receive" || pose === "absorb") {
            drawBall(c, x, y - bob - 18);
          } else if (pose !== "caught") {
            const [hx, hy] = hands.get(seat.id)!;
            drawBall(c, hx, hy - 2);
          }
        }

      }
      if (shotBall) drawBall(c, shotBall[0], shotBall[1]);

      // Ball in flight: world-space trajectory between the passer's and receiver's hands.
      if (flight) {
        const start = flight.release + WINDUP_MS;
        if (t >= start && t < flight.catchAt) {
          const a = hands.get(flight.from) ?? chest.get(flight.from);
          const b = chest.get(flight.to);
          const fy = Math.max(P.find((p) => p.id === flight.from)?.y ?? 0, P.find((p) => p.id === flight.to)?.y ?? 0) - 3;
          if (a && b) {
            const at = (f: number): [number, number] => {
              const x = a[0] + (b[0] - a[0]) * f;
              if (flight.type === "bounce") {
                // One floor contact at the midpoint.
                return f < 0.5 ? [x, a[1] + (fy - a[1]) * (f / 0.5) ** 1.6] : [x, fy + (b[1] - fy) * (1 - (1 - (f - 0.5) / 0.5) ** 1.6)];
              }
              const arc = flight.type === "behindBack" ? 14 : flight.type === "noLook" ? 9 : 5;
              return [x, a[1] + (b[1] - a[1]) * f - Math.sin(f * Math.PI) * arc];
            };
            const f = (t - start) / (flight.catchAt - start);
            const fancy = flight.type === "behindBack" || flight.type === "noLook";
            if (fancy) {
              for (let k = 6; k >= 1; k--) {
                const g = f - k * 0.035;
                if (g <= 0) continue;
                const [tx, ty] = at(g);
                c.globalAlpha = 0.12 * (7 - k);
                px(c, tx - 2, ty - 2, 4, 4, TIER_TRAIL[flight.type]);
              }
              c.globalAlpha = 1;
              if (flight.type === "noLook" && !reduced) {
                const [sx, sy] = at(f);
                for (let k = 0; k < 4; k++) {
                  const ang = t / 90 + (k * Math.PI) / 2;
                  px(c, sx + Math.cos(ang) * 7, sy + Math.sin(ang) * 5, 1, 1, "#fff6c2");
                }
              }
            }
            const [bx, by] = at(f);
            drawBall(c, bx, by);
          }
        }
      }

      // Dead ball at the buzzer.
      if (director.deadBallSeat && rd?.stage === "done") {
        const p = P.find((q) => q.id === director.deadBallSeat);
        if (p) drawBall(c, p.x + 9, p.y - 1, true);
      }

      // Heat: flashing frame at the top levels.
      if (heat >= 4 && !reduced && Math.floor(t / 220) % 2 === 0) {
        const col = heat >= 5 ? "#ff3b3b" : "#ff8a3b";
        px(c, 0, 0, L.W, 2, col);
        px(c, 0, L.H - 2, L.W, 2, col);
        px(c, 0, 0, 2, L.H, col);
        px(c, L.W - 2, 0, 2, L.H, col);
      }

      // Results confetti.
      if (v.phase === "results" && !reduced) {
        const cols = ["#ffd166", "#ef476f", "#06d6a0", "#118ab2", "#ffffff"];
        for (let i = 0; i < 60; i++) {
          const sx = (i * 73.13) % L.W;
          const sp = 18 + (i % 7) * 5;
          const sy = ((t / 1000) * sp + i * 37) % (L.H + 10) - 5;
          px(c, sx + Math.sin(t / 400 + i) * 3, sy, 2, i % 3 === 0 ? 1 : 2, cols[i % cols.length]);
        }
      }
    };
    raf = requestAnimationFrame(frame);
    return () => cancelAnimationFrame(raf);
  }, [L, backdrop, director, court]);

  const people = new Map(view.people.map((p) => [p.id, p]));
  return (
    <div ref={wrap} className="pixel-court" aria-label="Court view" role="img">
      {L && (
        <canvas
          ref={canvas}
          width={L.W}
          height={L.H}
          style={{ width: L.W * scale, height: L.H * scale }}
        />
      )}
      {L &&
        placed.map((p) => {
          const person = people.get(p.id);
          if (!person) return null;
          const crowded = placed.length > 1 && (placed[1].x - placed[0].x) * scale < 96;
          const i = placed.indexOf(p);
          const lift = crowded && i % 2 === 1 ? 22 : 0;
          const bubble = bubbles.find((b) => b.seat === p.id);
          const tagTop = (p.y - HEAD_ROOM) * scale - lift;
          return [
            bubble && (
              <Clamped key={`b${bubble.id}`} x={p.x * scale} width={L.W * scale} top={tagTop - 28} above className="px-bubble">
                <span className="ico">{EMOTE_ICON[bubble.emote as Emote] ?? bubble.emote}</span>
                <span className="lbl">{EMOTE_LABEL[bubble.emote as Emote] ?? ""}</span>
              </Clamped>
            ),
            <SeatTag key={p.id} person={person} view={view} x={p.x * scale} width={L.W * scale} top={(p.y - HEAD_ROOM) * scale - lift} feet={(p.y + 2) * scale + (crowded && i % 2 === 1 ? 16 : 0)} compact={crowded} fresh={fresh.has(p.id)} />,
          ];
        })}
    </div>
  );
}

function SeatTag({ person, view, x, width, top, feet, compact, fresh }: { person: PersonView; view: RoomView; x: number; width: number; top: number; feet: number; compact: boolean; fresh: boolean }) {
  const r = view.match?.round;
  const id = person.id;
  const isHolder = r?.holder === id && (r.stage === "opening" || r.stage === "hot");
  const out = !!r && (r.out.includes(id) || r.caught === id);
  const live = r?.live[id];
  // Everyone's live pick stays under their feet for the whole round. A pick that was just made is
  // highlighted; on a crowded phone court older picks shorten to the surname.
  const showPick = out || !!live;
  const surname = live ? live.name.split(" ").slice(1).join(" ") || live.name : "";
  const label = live ? `${compact && !fresh && !isHolder ? surname : live.name} · ${live.points}${tierFor(live.points).label === "Legendary" ? " ★" : ""}` : "";
  return (
    <>
      <Clamped x={x} width={width} top={top} above className={`px-tag ${isHolder ? "holder" : ""} ${compact ? "compact" : ""}`} style={{ opacity: person.connected ? 1 : 0.55 }}>
        <span className="num" style={{ background: person.jerseyColor, color: inkOn(person.jerseyColor) }}>{person.jerseyNumber}</span>
        <span className="nick">
          {person.nickname}
          {id === view.you ? " (you)" : ""}
        </span>
      </Clamped>
      {r && view.phase !== "results" && showPick && (
        <Clamped x={x} width={width} top={feet} className={`px-pick ${out ? "out" : ""} ${compact ? "compact" : ""} ${fresh ? "fresh" : ""}`}>
          {out ? "OUT · 0 pts this round" : label}
        </Clamped>
      )}
      {!person.connected && (
        <Clamped x={x} width={width} top={feet + 18} className="px-pick">
          reconnecting…
        </Clamped>
      )}
    </>
  );
}

/** An overlay label centered on x, measured after layout and nudged so it never spills off the court. */
function Clamped({ x, width, top, above, className, style, children }: { x: number; width: number; top: number; above?: boolean; className: string; style?: CSSProperties; children: ReactNode }) {
  const ref = useRef<HTMLDivElement>(null);
  const [w, setW] = useState(0);
  useLayoutEffect(() => {
    const el = ref.current;
    if (!el) return;
    setW(el.offsetWidth);
    const ro = new ResizeObserver(() => setW(el.offsetWidth));
    ro.observe(el);
    return () => ro.disconnect();
  }, []);
  const half = w / 2;
  const left = w ? Math.min(Math.max(x, half + 8), width - half - 8) : x;
  return (
    <div ref={ref} className={className} style={{ ...style, left, top, transform: above ? "translate(-50%, -100%)" : "translateX(-50%)" }}>
      {children}
    </div>
  );
}

/** Winner's shot timeline (ms after it starts). */
const SHOT = { run: 900, make: 1900, back: 3400, end: 4300 };

/** Ball falls through the net and bounces to rest. */
function dropBall(e: number, x: number, y0: number, floor: number): [number, number] {
  const f = e / 1000;
  const fall = Math.min(1, f / 0.35);
  if (fall < 1) return [x, y0 + (floor - y0) * fall * fall];
  const b = (f - 0.35) / 0.5;
  return [x + Math.min(1, b) * 6, floor - Math.max(0, Math.sin(Math.min(1, b) * Math.PI)) * 6];
}

function nextReceiver(view: RoomView, seats: string[]): string | null {
  const r = view.match?.round;
  if (!r?.holder || (r.stage !== "opening" && r.stage !== "hot")) return null;
  const n = seats.length;
  const start = seats.indexOf(r.holder);
  for (let k = 1; k < n; k++) {
    const s = seats[(start + k) % n];
    if (!r.out.includes(s) && view.people.find((p) => p.id === s)?.connected) return s;
  }
  return null;
}

function ring(c: CanvasRenderingContext2D, x: number, y: number, rx: number, ry: number, color: string, grow: number) {
  const RX = rx + grow;
  for (let i = 0; i < 48; i++) {
    const a = (i / 48) * Math.PI * 2;
    px(c, Math.round(x + Math.cos(a) * RX), Math.round(y - 1 + Math.sin(a) * ry), 1, 1, color);
  }
}

