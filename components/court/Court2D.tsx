"use client";
import { useEffect, useRef, useState } from "react";
import { courtSeats, seatLayout } from "@/lib/seats";
import type { RoomEvent, RoomView } from "@/src/shared/protocol";

/** Lightweight SVG court used when WebGL is unavailable or the player picks low graphics. */
export function Court2D({ view, now, onEvent }: { view: RoomView; now: () => number; onEvent: (fn: (e: RoomEvent) => void) => () => void }) {
  const seats = courtSeats(view);
  const layout = seatLayout(seats.length);
  const people = new Map(view.people.map((p) => [p.id, p]));
  const r = view.match?.round;
  const [flight, setFlight] = useState<{ from: string; to: string; start: number; end: number; bounce: boolean } | null>(null);
  const [, force] = useState(0);
  const raf = useRef(0);

  useEffect(
    () =>
      onEvent((e) => {
        if (e.kind === "pass" && e.to) setFlight({ from: e.from, to: e.to, start: e.releaseAt, end: e.catchAt, bounce: e.passType === "bounce" });
      }),
    [onEvent],
  );
  useEffect(() => {
    const loop = () => {
      force((x) => x + 1);
      raf.current = requestAnimationFrame(loop);
    };
    if (flight) raf.current = requestAnimationFrame(loop);
    return () => cancelAnimationFrame(raf.current);
  }, [flight]);

  const pos = (id: string | null) => {
    const i = id ? seats.indexOf(id) : -1;
    if (i < 0) return { x: 50, y: 70 };
    return { x: 50 + layout[i].x * 9, y: 62 + layout[i].z * 11 };
  };
  let ball = pos(r?.holder ?? null);
  const t = now();
  if (flight && t < flight.end) {
    const a = pos(flight.from);
    const b = pos(flight.to);
    const f = Math.min(1, Math.max(0, (t - flight.start) / (flight.end - flight.start)));
    const arc = flight.bounce ? -Math.abs(Math.sin(f * Math.PI * 2)) * -6 : Math.sin(f * Math.PI) * -10;
    ball = { x: a.x + (b.x - a.x) * f, y: a.y + (b.y - a.y) * f + arc };
  }

  return (
    <svg className="stage-fallback" viewBox="0 0 100 100" preserveAspectRatio="xMidYMid meet" role="img" aria-label="Court view">
      <defs>
        <radialGradient id="asphalt" cx="50%" cy="40%" r="70%">
          <stop offset="0%" stopColor="#5a4636" />
          <stop offset="100%" stopColor="#2a1e17" />
        </radialGradient>
      </defs>
      <rect x="0" y="0" width="100" height="100" fill="url(#asphalt)" />
      <ellipse cx="50" cy="35" rx="18" ry="8" fill="none" stroke="#f3e3c5" strokeOpacity="0.5" strokeWidth="0.6" />
      <rect x="44" y="10" width="12" height="2" fill="#f3e3c5" opacity="0.6" />
      {seats.map((id, i) => {
        const p = people.get(id);
        const { x, y } = pos(id);
        const isHolder = r?.holder === id;
        const out = r?.out.includes(id) || r?.caught === id;
        const live = r?.live[id];
        return (
          <g key={id} opacity={p?.connected ? 1 : 0.45}>
            {isHolder && <ellipse cx={x} cy={y + 4} rx="6" ry="2" fill="none" stroke="#ffd166" strokeWidth="0.8" />}
            <circle cx={x} cy={y} r="4" fill={p?.jerseyColor ?? "#888"} stroke={isHolder ? "#ffd166" : "#0008"} strokeWidth="0.6" />
            <text x={x} y={y + 1.3} textAnchor="middle" fontSize="3.4" fontWeight="900" fill="#fff">{p?.jerseyNumber}</text>
            <text x={x} y={y - 6} textAnchor="middle" fontSize="3" fontWeight="800" fill="#fff4e6">{p?.nickname}</text>
            <text x={x} y={y + 8.5} textAnchor="middle" fontSize="2.4" fill={out ? "#ff9b8a" : "#7dd3fc"}>
              {out ? "🪑 empty" : live ? `${live.name} · ${live.points}` : ""}
            </text>
            <text x={x} y={y + 11.5} textAnchor="middle" fontSize="2" fill="#c9b6a3">{i === 0 && r ? "" : ""}</text>
          </g>
        );
      })}
      {r?.holder && <circle cx={ball.x} cy={ball.y - 3} r="1.8" fill="#ff8a2a" stroke="#5a2a00" strokeWidth="0.3" />}
    </svg>
  );
}
