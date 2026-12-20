"use client";
import { useEffect, useRef, useState } from "react";
import { COURTS } from "@/src/shared/courts";
import type { AvatarId } from "@/src/shared/protocol";
import { drawLive, layoutFor, renderBackdrop } from "./court/pixel/scene";
import { drawBall, stampPlayer, type PoseName } from "./court/pixel/sprites";

const CAST: { avatar: AvatarId; jersey: string; number: number }[] = [
  { avatar: "captain", jersey: "#2e86de", number: 3 },
  { avatar: "spark", jersey: "#f15bb5", number: 11 },
  { avatar: "vet", jersey: "#3bb273", number: 24 },
  { avatar: "sniper", jersey: "#f2c14e", number: 7 },
];
const PASS_MS = 1700;
const COURT_MS = 7000;

/** Home page hero: a little pickup game that never stops, touring every court. */
export function HomeCourt() {
  const wrap = useRef<HTMLDivElement>(null);
  const canvas = useRef<HTMLCanvasElement>(null);
  const [court, setCourt] = useState(0);

  useEffect(() => {
    const id = setInterval(() => setCourt((c) => (c + 1) % COURTS.length), COURT_MS);
    return () => clearInterval(id);
  }, []);

  useEffect(() => {
    const el = wrap.current;
    const cv = canvas.current;
    if (!el || !cv) return;
    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    let raf = 0;
    let backdrop: HTMLCanvasElement | null = null;
    let key = "";
    const id = COURTS[court].id;
    const frame = () => {
      raf = requestAnimationFrame(frame);
      const w = el.clientWidth;
      const h = el.clientHeight;
      if (!w || !h) return;
      const scale = Math.max(2, Math.floor(Math.min(w / 170, h / 110)));
      const L = layoutFor(Math.ceil(w / scale), Math.ceil(h / scale));
      const k = `${L.W}x${L.H}`;
      if (k !== key || !backdrop) {
        key = k;
        backdrop = renderBackdrop(L, 0.15, id);
        cv.width = L.W;
        cv.height = L.H;
        cv.style.width = `${L.W * scale}px`;
        cv.style.height = `${L.H * scale}px`;
      }
      const c = cv.getContext("2d")!;
      c.imageSmoothingEnabled = false;
      const t = performance.now();
      c.drawImage(backdrop, 0, 0);
      drawLive(c, L, 0.15, t, reduced, id);
      const n = CAST.length;
      const spacing = Math.min(40, (L.W - 40) / (n - 1));
      const xs = CAST.map((_, i) => Math.round(L.W / 2 + (i - (n - 1) / 2) * spacing));
      const ys = CAST.map((_, i) => {
        const u = (i / (n - 1)) * 2 - 1;
        return Math.round(L.H - 10 - (1 - u * u) * Math.max(0, L.H - 10 - (L.horizon + 40)));
      });
      const step = Math.floor(t / PASS_MS);
      const e = (t % PASS_MS) / PASS_MS;
      const from = step % n;
      const to = (step + 1) % n;
      const hands: [number, number][] = [];
      for (let i = 0; i < n; i++) {
        let pose: PoseName = "ready";
        let phase = ((t / 1000) * 0.9 + i * 0.3) % 1;
        const facing: -1 | 0 | 1 = i === from ? (xs[to] > xs[i] ? 1 : -1) : xs[from] > xs[i] ? 1 : -1;
        if (i === from) pose = e < 0.55 ? "dribble" : e < 0.65 ? "windup" : e < 0.8 ? "release" : "ready";
        if (i === from && e < 0.55) phase = ((t / 1000) * 1.8) % 1;
        if (i === to && e >= 0.6) pose = "receive";
        const r = stampPlayer(c, xs[i], ys[i], { ...CAST[i], pose, expr: i === from || i === to ? "focus" : "happy", facing, phase, lift: 0 });
        hands.push([xs[i] + r.hand[0], ys[i] + r.hand[1]]);
        if (i === from && e < 0.55) {
          const d = Math.abs(Math.sin(phase * Math.PI));
          drawBall(c, hands[i][0] + 1, ys[i] - 6 - d * (ys[i] - 6 - (hands[i][1] + 4)));
        } else if (i === from && e < 0.65) drawBall(c, hands[i][0], hands[i][1] - 2);
      }
      if (e >= 0.65) {
        const f = Math.min(1, (e - 0.65) / 0.3);
        const [ax, ay] = hands[from];
        const bx = xs[to];
        const by = ys[to] - 18;
        drawBall(c, ax + (bx - ax) * f, ay + (by - ay) * f - Math.sin(f * Math.PI) * 10);
      }
    };
    raf = requestAnimationFrame(frame);
    return () => cancelAnimationFrame(raf);
  }, [court]);

  return (
    <div ref={wrap} className="home-court" role="img" aria-label="Pixel-art pickup game">
      <canvas ref={canvas} />
      <span className="home-court-label">{COURTS[court].label}</span>
    </div>
  );
}
