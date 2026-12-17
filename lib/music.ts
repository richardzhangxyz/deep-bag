"use client";
/**
 * Original procedural background music for Deep Bag: a lo-fi chiptune boom-bap loop made with
 * WebAudio oscillators (no audio files, no licenses). The mood follows the game:
 *   lobby   - mellow keys and a lazy beat
 *   game    - full groove with hats and an arpeggio
 *   hot     - tempo and hats climb with the heat level
 *   results - a brighter major-key loop
 */
import { audioOut } from "./sound";

export type Mood = "lobby" | "game" | "hot" | "results";

const MINOR = [
  { bass: 45, notes: [57, 60, 64, 67] }, // Am7
  { bass: 41, notes: [53, 57, 60, 64] }, // Fmaj7
  { bass: 48, notes: [55, 60, 64, 67] }, // C
  { bass: 43, notes: [55, 59, 62, 67] }, // G
];
const MAJOR = [
  { bass: 48, notes: [60, 64, 67, 72] }, // C
  { bass: 45, notes: [57, 60, 64, 69] }, // Am
  { bass: 41, notes: [57, 60, 65, 69] }, // F
  { bass: 43, notes: [59, 62, 67, 71] }, // G
];

const hz = (m: number) => 440 * Math.pow(2, (m - 69) / 12);

let out: GainNode | null = null;
let timer: ReturnType<typeof setInterval> | null = null;
let nextTime = 0;
let step = 0;
let mood: Mood = "lobby";
let heat = 0;
let noiseBuf: AudioBuffer | null = null;

function bpm() {
  if (mood === "hot") return 96 + heat * 7;
  if (mood === "results") return 100;
  if (mood === "game") return 92;
  return 84;
}

function voice(c: AudioContext, t: number, freq: number, dur: number, type: OscillatorType, gain: number, slide?: number) {
  const o = c.createOscillator();
  const g = c.createGain();
  o.type = type;
  o.frequency.setValueAtTime(freq, t);
  if (slide) o.frequency.exponentialRampToValueAtTime(slide, t + dur);
  g.gain.setValueAtTime(0.0001, t);
  g.gain.exponentialRampToValueAtTime(gain, t + 0.008);
  g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
  o.connect(g).connect(out!);
  o.start(t);
  o.stop(t + dur + 0.03);
}

function hit(c: AudioContext, t: number, dur: number, gain: number, freq: number, type: BiquadFilterType) {
  if (!noiseBuf) {
    noiseBuf = c.createBuffer(1, c.sampleRate, c.sampleRate);
    const d = noiseBuf.getChannelData(0);
    for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
  }
  const src = c.createBufferSource();
  src.buffer = noiseBuf;
  const f = c.createBiquadFilter();
  f.type = type;
  f.frequency.value = freq;
  const g = c.createGain();
  g.gain.setValueAtTime(gain, t);
  g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
  src.connect(f).connect(g).connect(out!);
  src.start(t, Math.random() * 0.5);
  src.stop(t + dur + 0.02);
}

function playStep(c: AudioContext, t: number, s: number) {
  const bar = Math.floor(s / 16) % 4;
  const i = s % 16;
  const prog = mood === "results" ? MAJOR : MINOR;
  const ch = prog[bar];
  const sixteenth = 60 / bpm() / 4;
  const swing = i % 2 === 1 ? sixteenth * 0.18 : 0; // lazy lo-fi swing
  const at = t + swing;
  const busy = mood !== "lobby";

  // Drums.
  const four = mood === "hot" && heat >= 3;
  const kick = four ? i % 4 === 0 : [0, 7, 10].includes(i) || (mood === "results" && i === 8);
  if (kick) voice(c, at, 120, 0.22, "sine", 0.55, 42);
  if (i === 4 || i === 12) hit(c, at, busy ? 0.16 : 0.12, busy ? 0.28 : 0.16, 1800, "bandpass");
  if (busy && (i % 2 === 0 || (mood === "hot" && heat >= 2))) hit(c, at, 0.04, i % 4 === 2 ? 0.09 : 0.05, 7000, "highpass");

  // Bass: root with a pickup into the next bar.
  if (i === 0 || i === 3 || i === 8 || (busy && i === 11)) voice(c, at, hz(ch.bass + (i === 8 ? 12 : 0)), sixteenth * 2.6, "triangle", 0.32);
  if (i === 14 && busy) voice(c, at, hz(prog[(bar + 1) % 4].bass - 1), sixteenth * 1.5, "triangle", 0.18);

  // Keys: soft chord hits on the beat.
  if (i === 0 || (busy && i === 6) || i === 10) {
    for (const n of ch.notes) voice(c, at, hz(n), sixteenth * (busy ? 2.2 : 5), "triangle", 0.045);
  }
  // Chip arpeggio in game moods.
  if (busy && i % 2 === 0) {
    const n = ch.notes[(i / 2 + bar) % ch.notes.length] + 12;
    voice(c, at, hz(n), sixteenth * 0.9, "square", mood === "hot" ? 0.03 : 0.022);
  }
  // A little hook every other bar.
  if (busy && bar % 2 === 1 && (i === 8 || i === 11 || i === 14)) {
    const hook = [ch.notes[3] + 12, ch.notes[2] + 12, ch.notes[1] + 12][(i - 8) / 3];
    voice(c, at, hz(hook), sixteenth * 2, "square", 0.035);
  }
}

function scheduler() {
  const a = audioOut();
  if (!a || !out) return;
  const c = a.ctx;
  // Generous lookahead so a busy main thread (or a throttled timer) never drops notes.
  if (nextTime < c.currentTime - 1) nextTime = c.currentTime + 0.05;
  while (nextTime < c.currentTime + 0.6) {
    if (nextTime < c.currentTime) {
      // Running late: skip this step quietly but keep the groove's position.
      nextTime += 60 / bpm() / 4;
      step = (step + 1) % 64;
      continue;
    }
    playStep(c, nextTime, step);
    nextTime += 60 / bpm() / 4;
    step = (step + 1) % 64;
  }
}

export function startMusic() {
  const a = audioOut();
  if (!a || timer) return;
  if (!out) {
    out = a.ctx.createGain();
    out.gain.value = 0.0001;
    out.connect(a.master);
  }
  out.gain.cancelScheduledValues(a.ctx.currentTime);
  out.gain.setTargetAtTime(0.55, a.ctx.currentTime, 0.6); // fade in
  nextTime = a.ctx.currentTime + 0.1;
  timer = setInterval(scheduler, 60);
  scheduler();
}

export function stopMusic() {
  const a = audioOut();
  if (timer) clearInterval(timer);
  timer = null;
  if (a && out) out.gain.setTargetAtTime(0.0001, a.ctx.currentTime, 0.2);
}

export function setMood(m: Mood, h = 0) {
  mood = m;
  heat = h;
}

export function musicPlaying() {
  return timer !== null;
}
