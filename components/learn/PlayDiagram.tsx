"use client";
import { useEffect, useMemo, useState } from "react";
import { DIAGRAMS, type Diagram, type Pt, type Step } from "@/src/learn/diagrams";

const STEP_MS = 3200;
const MOVE_MS = 1100;
const HOOP: Pt = [50, 10.5];

const ease = (t: number) => (t < 0.5 ? 2 * t * t : 1 - Math.pow(-2 * t + 2, 2) / 2);
const lerp = (a: Pt, b: Pt, t: number): Pt => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t];

function posAt(d: Diagram, i: number, id: string): Pt {
  for (let k = i; k >= 0; k--) if (d.steps[k].at[id]) return d.steps[k].at[id];
  return [50, 50];
}

/** Zig-zag path for a dribble. */
function zigzag(a: Pt, b: Pt): string {
  const dx = b[0] - a[0];
  const dy = b[1] - a[1];
  const len = Math.hypot(dx, dy) || 1;
  const nx = -dy / len;
  const ny = dx / len;
  const n = Math.max(3, Math.round(len / 4));
  let s = `M${a[0]} ${a[1]}`;
  for (let i = 1; i < n; i++) {
    const f = i / n;
    const w = i % 2 ? 1.6 : -1.6;
    s += ` L${a[0] + dx * f + nx * w} ${a[1] + dy * f + ny * w}`;
  }
  return s + ` L${b[0]} ${b[1]}`;
}

function Court({ zones, zone }: { zones?: Diagram["zones"]; zone: number }) {
  const hl = zones?.[zone]?.kind;
  const glow = "#ffd16655";
  return (
    <g>
      <rect x="0" y="0" width="100" height="94" fill="#2f7a8c" />
      {hl === "half" && <rect x="0" y="88" width="100" height="6" fill={glow} />}
      {hl === "three" && <path d="M6 0 L6 28 A47.5 47.5 0 0 0 94 28 L94 0 L100 0 L100 94 L0 94 L0 0 Z" fill={glow} />}
      {hl === "corner" && (
        <>
          <rect x="0" y="0" width="6" height="28" fill={glow} />
          <rect x="94" y="0" width="6" height="28" fill={glow} />
        </>
      )}
      <rect x="34" y="0" width="32" height="38" fill={hl === "paint" ? "#ffd166" : "#e0603f"} opacity={hl === "paint" ? 0.9 : 1} />
      <g fill="none" stroke="#f6efe2" strokeWidth="0.7">
        <rect x="0.4" y="0.4" width="99.2" height="93.2" />
        <rect x="34" y="0" width="32" height="38" />
        <path d="M38 38 A12 12 0 0 0 62 38" />
        <path d="M38 38 A12 12 0 0 1 62 38" strokeDasharray="2 2" />
        <path d="M6 0 L6 28 A47.5 47.5 0 0 0 94 28 L94 0" />
        <path d="M42 10.5 A8 8 0 0 0 58 10.5" />
        <path d="M38 94 A12 12 0 0 1 62 94" />
      </g>
      {hl === "ft" && <line x1="34" y1="38" x2="66" y2="38" stroke="#ffd166" strokeWidth="2.2" />}
      <line x1="44" y1="8" x2="56" y2="8" stroke="#ffffff" strokeWidth="1.2" />
      <circle cx={HOOP[0]} cy={HOOP[1]} r={hl === "rim" ? 3 : 1.6} fill="none" stroke={hl === "rim" ? "#ffd166" : "#ff7a1a"} strokeWidth={hl === "rim" ? 1.4 : 0.8} />
    </g>
  );
}

/** Animated top-down play diagram with step controls. */
export function PlayDiagram({ id }: { id: string }) {
  const d = DIAGRAMS[id];
  const [step, setStep] = useState(0);
  const [t0, setT0] = useState(0);
  const [now, setNow] = useState(0);
  const [playing, setPlaying] = useState(true);
  const zonesMode = !!d?.zones;
  const count = zonesMode ? d.zones!.length : d?.steps.length ?? 0;

  useEffect(() => {
    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    let raf = 0;
    const loop = () => {
      raf = requestAnimationFrame(loop);
      setNow(performance.now());
    };
    if (!reduced) raf = requestAnimationFrame(loop);
    else setNow(performance.now() + 1e6);
    setT0(performance.now());
    return () => cancelAnimationFrame(raf);
  }, []);

  useEffect(() => {
    if (!playing || !d) return;
    const id = setTimeout(() => {
      setStep((s) => (s + 1) % count);
      setT0(performance.now());
    }, step === count - 1 ? STEP_MS + 1200 : STEP_MS);
    return () => clearTimeout(id);
  }, [step, playing, count, d]);

  const k = ease(Math.min(1, Math.max(0, (now - t0) / MOVE_MS)));
  const cur: Step | undefined = zonesMode ? d?.steps[0] : d?.steps[step];
  const positions = useMemo(() => {
    if (!d || zonesMode) return {} as Record<string, Pt>;
    const out: Record<string, Pt> = {};
    for (const a of d.actors) out[a.id] = lerp(posAt(d, Math.max(0, step - 1), a.id), posAt(d, step, a.id), step === 0 ? 1 : k);
    return out;
  }, [d, step, k, zonesMode]);
  if (!d || !cur) return null;

  const prevBall = step > 0 ? d.steps[step - 1].ball : cur.ball;
  const ballPos: Pt | null = (() => {
    if (!cur.ball) return null;
    const passing = cur.moves?.some((m) => m.kind === "pass");
    const to = positions[cur.ball];
    if (passing && prevBall && positions[prevBall] && step > 0) {
      const from = posAt(d, step, prevBall);
      return lerp(from, to, k);
    }
    return to;
  })();

  const go = (s: number) => {
    setStep((s + count) % count);
    setT0(performance.now());
  };

  return (
    <figure className="play-diagram">
      <svg viewBox="-2 -2 104 98" role="img" aria-label={d.title}>
        <defs>
          <marker id="arr" viewBox="0 0 6 6" refX="5" refY="3" markerWidth="4" markerHeight="4" orient="auto-start-reverse">
            <path d="M0 0 L6 3 L0 6 z" fill="#fff6d6" />
          </marker>
        </defs>
        <Court zones={d.zones} zone={step} />
        {!zonesMode &&
          step > 0 &&
          cur.moves?.map((m, i) => {
            const a = posAt(d, step - 1, m.who);
            const b = posAt(d, step, m.who);
            if (m.kind === "pass" && m.to) {
              const pb = posAt(d, step, m.to);
              return <line key={i} x1={a[0]} y1={a[1]} x2={pb[0]} y2={pb[1]} stroke="#fff6d6" strokeWidth="0.8" strokeDasharray="2 1.6" markerEnd="url(#arr)" opacity={0.85} />;
            }
            if (Math.hypot(b[0] - a[0], b[1] - a[1]) < 1) {
              if (m.kind === "screen") return <line key={i} x1={b[0] - 3.5} y1={b[1] + 4.5} x2={b[0] + 3.5} y2={b[1] + 4.5} stroke="#fff6d6" strokeWidth="1.2" />;
              return null;
            }
            if (m.kind === "dribble") return <path key={i} d={zigzag(a, b)} fill="none" stroke="#fff6d6" strokeWidth="0.7" markerEnd="url(#arr)" />;
            if (m.kind === "screen") {
              const dx = b[0] - a[0];
              const dy = b[1] - a[1];
              const L = Math.hypot(dx, dy);
              const nx = (-dy / L) * 3.5;
              const ny = (dx / L) * 3.5;
              return (
                <g key={i}>
                  <line x1={a[0]} y1={a[1]} x2={b[0]} y2={b[1]} stroke="#fff6d6" strokeWidth="0.7" />
                  <line x1={b[0] - nx} y1={b[1] - ny} x2={b[0] + nx} y2={b[1] + ny} stroke="#fff6d6" strokeWidth="1.2" />
                </g>
              );
            }
            return <line key={i} x1={a[0]} y1={a[1]} x2={b[0]} y2={b[1]} stroke="#fff6d6" strokeWidth="0.7" markerEnd="url(#arr)" />;
          })}
        {d.actors.map((a) => {
          const p = positions[a.id];
          if (!p) return null;
          const off = a.team === "o";
          return (
            <g key={a.id} transform={`translate(${p[0]} ${p[1]})`}>
              <circle r="3" fill={off ? "#ff8a2a" : "#2b3a8f"} stroke="#0b0716" strokeWidth="0.8" />
              <text y="1.3" textAnchor="middle" fontSize="3.7" fontWeight="700" fill={off ? "#1b0f05" : "#dfe6ff"}>{a.n}</text>
            </g>
          );
        })}
        {ballPos && <circle cx={ballPos[0] + 3} cy={ballPos[1] - 3} r="1.8" fill="#f07f2a" stroke="#0b0716" strokeWidth="0.6" />}
      </svg>
      <figcaption>
        <div className="pd-cap">{zonesMode ? d.zones![step].label : cur.cap}</div>
        <div className="pd-controls">
          <button type="button" onClick={() => go(step - 1)} aria-label="Previous step">◀</button>
          <span>{step + 1} / {count}</span>
          <button type="button" onClick={() => go(step + 1)} aria-label="Next step">▶</button>
          <button type="button" onClick={() => setPlaying((v) => !v)} aria-label={playing ? "Pause" : "Play"}>{playing ? "⏸" : "▶︎ Auto"}</button>
        </div>
      </figcaption>
    </figure>
  );
}
