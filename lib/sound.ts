"use client";
/**
 * Tiny synthesized sound kit (no audio files). The AudioContext is only created after a
 * user gesture, per browser autoplay rules.
 */
let ctx: AudioContext | null = null;
let muted = false;
let master: GainNode | null = null;

export function unlockAudio() {
  if (typeof window === "undefined") return;
  if (!ctx) {
    const AC = window.AudioContext ?? (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
    if (!AC) return;
    ctx = new AC();
    master = ctx.createGain();
    master.gain.value = muted ? 0 : 0.6;
    master.connect(ctx.destination);
    // Test hook: lets automated checks tap the mix (e.g. to record a music sample).
    (window as unknown as { __deepBagAudio?: unknown }).__deepBagAudio = { ctx, master };
  }
  if (ctx.state === "suspended") void ctx.resume();
}

/** Shared context for the music engine (null until a user gesture unlocks audio). */
export function audioOut(): { ctx: AudioContext; master: GainNode } | null {
  return ctx && master ? { ctx, master } : null;
}

export function setMuted(m: boolean) {
  muted = m;
  if (master) master.gain.value = m ? 0 : 0.6;
}

function tone(freq: number, dur: number, type: OscillatorType = "sine", gain = 0.3, when = 0, slideTo?: number) {
  if (!ctx || !master || muted) return;
  const t = ctx.currentTime + when;
  const o = ctx.createOscillator();
  const g = ctx.createGain();
  o.type = type;
  o.frequency.setValueAtTime(freq, t);
  if (slideTo) o.frequency.exponentialRampToValueAtTime(slideTo, t + dur);
  g.gain.setValueAtTime(0.0001, t);
  g.gain.exponentialRampToValueAtTime(gain, t + 0.01);
  g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
  o.connect(g).connect(master);
  o.start(t);
  o.stop(t + dur + 0.02);
}

function noise(dur: number, gain = 0.2, when = 0, lowpass = 800) {
  if (!ctx || !master || muted) return;
  const t = ctx.currentTime + when;
  const buf = ctx.createBuffer(1, Math.floor(ctx.sampleRate * dur), ctx.sampleRate);
  const d = buf.getChannelData(0);
  for (let i = 0; i < d.length; i++) d[i] = (Math.random() * 2 - 1) * (1 - i / d.length);
  const src = ctx.createBufferSource();
  src.buffer = buf;
  const f = ctx.createBiquadFilter();
  f.type = "lowpass";
  f.frequency.value = lowpass;
  const g = ctx.createGain();
  g.gain.value = gain;
  src.connect(f).connect(g).connect(master);
  src.start(t);
}

export const sfx = {
  dribble: () => { tone(90, 0.09, "sine", 0.35, 0, 55); noise(0.05, 0.08, 0, 400); },
  thump: (when = 0) => { tone(110, 0.12, "sine", 0.45, when, 60); noise(0.06, 0.12, when, 500); },
  catch: () => { tone(160, 0.07, "triangle", 0.25); noise(0.04, 0.1, 0, 1200); },
  whoosh: () => noise(0.35, 0.12, 0, 2400),
  accept: () => { tone(660, 0.08, "triangle", 0.2); tone(990, 0.12, "triangle", 0.18, 0.07); },
  legendary: () => { [523, 659, 784, 1047].forEach((f, i) => tone(f, 0.18, "triangle", 0.18, i * 0.06)); },
  reject: () => tone(220, 0.15, "square", 0.08, 0, 180),
  heartbeat: () => { tone(60, 0.1, "sine", 0.4); tone(55, 0.12, "sine", 0.3, 0.16); },
  buzzer: () => { tone(180, 0.9, "sawtooth", 0.25); tone(184, 0.9, "square", 0.12); },
  tick: () => tone(1200, 0.03, "square", 0.05),
  pop: () => tone(880, 0.05, "sine", 0.12, 0, 1400),
  cheer: () => { noise(0.8, 0.12, 0, 3000); [392, 523, 659].forEach((f, i) => tone(f, 0.3, "triangle", 0.12, i * 0.1)); },
};
