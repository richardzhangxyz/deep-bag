"use client";
import * as THREE from "three";

/** Procedural canvas textures: no external art assets. Cached per key. */
const cache = new Map<string, THREE.Texture>();

function canvas(w: number, h: number) {
  const c = document.createElement("canvas");
  c.width = w;
  c.height = h;
  return [c, c.getContext("2d")!] as const;
}

function finish(key: string, c: HTMLCanvasElement, opts: { repeat?: [number, number]; srgb?: boolean } = {}) {
  const t = new THREE.CanvasTexture(c);
  if (opts.srgb !== false) t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 4;
  if (opts.repeat) {
    t.wrapS = t.wrapT = THREE.RepeatWrapping;
    t.repeat.set(...opts.repeat);
  }
  cache.set(key, t);
  return t;
}

/** Seeded PRNG so every client paints the same court. */
function rng(seed: number) {
  return () => {
    seed = (seed * 16807) % 2147483647;
    return seed / 2147483647;
  };
}

/** Painted asphalt half court with worn lines, cracks and a baked chain-link shadow band. */
export function courtTexture(): THREE.Texture {
  const key = "court";
  if (cache.has(key)) return cache.get(key)!;
  const S = 1024;
  const [c, g] = canvas(S, S);
  const r = rng(7);
  // Base asphalt with speckle.
  g.fillStyle = "#4b4038";
  g.fillRect(0, 0, S, S);
  for (let i = 0; i < 26000; i++) {
    const v = 40 + Math.floor(r() * 50);
    g.fillStyle = `rgba(${v + 20},${v + 12},${v},${0.25 + r() * 0.3})`;
    g.fillRect(r() * S, r() * S, 1 + r() * 2, 1 + r() * 2);
  }
  // Painted playing surface (faded terracotta) with darker key.
  g.fillStyle = "rgba(168, 84, 52, 0.55)";
  g.fillRect(70, 60, S - 140, S - 120);
  g.fillStyle = "rgba(40, 92, 140, 0.55)";
  g.fillRect(S / 2 - 120, 60, 240, 380);
  // Lines.
  g.strokeStyle = "rgba(245, 235, 215, 0.85)";
  g.lineWidth = 9;
  g.strokeRect(70, 60, S - 140, S - 120);
  g.strokeRect(S / 2 - 120, 60, 240, 380);
  g.beginPath();
  g.arc(S / 2, 440, 120, 0, Math.PI);
  g.stroke();
  g.beginPath();
  g.arc(S / 2, 130, 420, 0.12 * Math.PI, 0.88 * Math.PI);
  g.stroke();
  g.beginPath();
  g.moveTo(S / 2 - 410, 60);
  g.lineTo(S / 2 - 410, 230);
  g.moveTo(S / 2 + 410, 60);
  g.lineTo(S / 2 + 410, 230);
  g.stroke();
  // Half-court circle at the near edge.
  g.beginPath();
  g.arc(S / 2, S - 60, 120, Math.PI, 2 * Math.PI);
  g.stroke();
  // Wear: erase bits of paint.
  g.globalCompositeOperation = "destination-out";
  for (let i = 0; i < 900; i++) {
    g.fillStyle = `rgba(0,0,0,${0.15 + r() * 0.35})`;
    g.beginPath();
    g.arc(r() * S, r() * S, 2 + r() * 10, 0, Math.PI * 2);
    g.fill();
  }
  g.globalCompositeOperation = "source-over";
  // Underlay asphalt again where paint got erased.
  const [c2, g2] = canvas(S, S);
  g2.fillStyle = "#3f352e";
  g2.fillRect(0, 0, S, S);
  g2.drawImage(c, 0, 0);
  // Cracks.
  g2.strokeStyle = "rgba(20,14,10,0.6)";
  g2.lineWidth = 2;
  for (let i = 0; i < 18; i++) {
    let x = r() * S;
    let y = r() * S;
    g2.beginPath();
    g2.moveTo(x, y);
    for (let k = 0; k < 8; k++) {
      x += (r() - 0.5) * 60;
      y += (r() - 0.5) * 60;
      g2.lineTo(x, y);
    }
    g2.stroke();
  }
  // Chain-link shadow band from the low sun (diagonal diamond pattern).
  g2.save();
  g2.globalAlpha = 0.16;
  g2.strokeStyle = "#000";
  g2.lineWidth = 2;
  for (let i = -S; i < S * 2; i += 22) {
    g2.beginPath();
    g2.moveTo(i, 0);
    g2.lineTo(i + 260, 260);
    g2.moveTo(i + 260, 0);
    g2.lineTo(i, 260);
    g2.stroke();
  }
  g2.restore();
  const grad = g2.createLinearGradient(0, 0, 0, 300);
  grad.addColorStop(0, "rgba(0,0,0,0.0)");
  grad.addColorStop(1, "rgba(0,0,0,0)");
  return finish(key, c2);
}

/** Chain-link fence alpha texture (repeating diamonds). */
export function fenceTexture(): THREE.Texture {
  const key = "fence";
  if (cache.has(key)) return cache.get(key)!;
  const [c, g] = canvas(64, 64);
  g.clearRect(0, 0, 64, 64);
  g.strokeStyle = "#b8bcc2";
  g.lineWidth = 3;
  g.beginPath();
  g.moveTo(0, 32);
  g.lineTo(32, 0);
  g.lineTo(64, 32);
  g.lineTo(32, 64);
  g.closePath();
  g.stroke();
  return finish(key, c, { repeat: [40, 6] });
}

/** Brick facade with warm lit windows. Different seeds give different buildings. */
export function buildingTexture(seed: number, base: string): THREE.Texture {
  const key = `bldg:${seed}:${base}`;
  if (cache.has(key)) return cache.get(key)!;
  const [c, g] = canvas(256, 512);
  const r = rng(seed + 11);
  g.fillStyle = base;
  g.fillRect(0, 0, 256, 512);
  // Brick rows.
  g.strokeStyle = "rgba(0,0,0,0.12)";
  for (let y = 0; y < 512; y += 8) {
    g.beginPath();
    g.moveTo(0, y);
    g.lineTo(256, y);
    g.stroke();
  }
  const cols = 4;
  const rows = 9;
  for (let row = 0; row < rows; row++) {
    for (let col = 0; col < cols; col++) {
      const x = 20 + col * 58;
      const y = 26 + row * 54;
      const lit = r() < 0.55;
      g.fillStyle = lit ? (r() < 0.5 ? "#ffcf7a" : "#ffb85c") : "#2a2f3a";
      g.fillRect(x, y, 34, 36);
      g.fillStyle = "rgba(0,0,0,0.35)";
      g.fillRect(x, y + 17, 34, 2);
      g.fillRect(x + 16, y, 2, 36);
      g.fillStyle = "#d8cbb8";
      g.fillRect(x - 3, y + 36, 40, 4);
    }
  }
  return finish(key, c);
}

/** Emissive-only version of a building texture (windows glow at night). */
export function windowGlowTexture(seed: number): THREE.Texture {
  const key = `glow:${seed}`;
  if (cache.has(key)) return cache.get(key)!;
  const [c, g] = canvas(256, 512);
  const r = rng(seed + 11);
  g.fillStyle = "#000";
  g.fillRect(0, 0, 256, 512);
  for (let row = 0; row < 9; row++) {
    for (let col = 0; col < 4; col++) {
      const lit = r() < 0.55;
      const warm = r() < 0.5;
      if (lit) {
        g.fillStyle = warm ? "#ffcf7a" : "#ffb85c";
        g.fillRect(20 + col * 58, 26 + row * 54, 34, 36);
      }
    }
  }
  return finish(key, c);
}

/** Jersey with number front and back. */
export function jerseyTexture(color: string, number: number): THREE.Texture {
  const key = `jersey:${color}:${number}`;
  if (cache.has(key)) return cache.get(key)!;
  const [c, g] = canvas(256, 128);
  g.fillStyle = color;
  g.fillRect(0, 0, 256, 128);
  const light = isLight(color);
  // Side trim.
  g.fillStyle = light ? "#1b1b1b" : "#ffffff";
  g.globalAlpha = 0.85;
  g.fillRect(0, 0, 256, 8);
  g.globalAlpha = 1;
  g.font = "900 64px system-ui, sans-serif";
  g.textAlign = "center";
  g.textBaseline = "middle";
  g.lineWidth = 6;
  g.strokeStyle = light ? "#ffffff" : "#1b1b1b";
  g.fillStyle = light ? "#1b1b1b" : "#ffffff";
  for (const x of [64, 192]) {
    g.strokeText(String(number), x, 70);
    g.fillText(String(number), x, 70);
  }
  return finish(key, c);
}

export function isLight(hex: string) {
  const n = parseInt(hex.slice(1), 16);
  const r = (n >> 16) & 255;
  const g = (n >> 8) & 255;
  const b = n & 255;
  return 0.299 * r + 0.587 * g + 0.114 * b > 170;
}

export type Expression = "neutral" | "focus" | "shock" | "happy" | "laugh" | "blink" | "sad";

/** Cartoon face decal (transparent background). */
export function faceTexture(expr: Expression): THREE.Texture {
  const key = `face:${expr}`;
  if (cache.has(key)) return cache.get(key)!;
  const [c, g] = canvas(256, 256);
  g.clearRect(0, 0, 256, 256);
  const eye = (x: number, y: number, open: number, look = 0) => {
    if (open < 0.2) {
      g.strokeStyle = "#1a0f08";
      g.lineWidth = 7;
      g.beginPath();
      g.moveTo(x - 20, y);
      g.quadraticCurveTo(x, y + (expr === "laugh" ? -10 : 6), x + 20, y);
      g.stroke();
      return;
    }
    g.fillStyle = "#fff";
    g.beginPath();
    g.ellipse(x, y, 22, 26 * open, 0, 0, Math.PI * 2);
    g.fill();
    g.fillStyle = "#1a0f08";
    g.beginPath();
    g.arc(x + look, y + 3, 11, 0, Math.PI * 2);
    g.fill();
    g.fillStyle = "#fff";
    g.beginPath();
    g.arc(x + look + 4, y - 2, 3.5, 0, Math.PI * 2);
    g.fill();
  };
  const brow = (x: number, y: number, tilt: number) => {
    g.strokeStyle = "#1a0f08";
    g.lineWidth = 9;
    g.lineCap = "round";
    g.beginPath();
    g.moveTo(x - 22, y + tilt);
    g.lineTo(x + 22, y - tilt);
    g.stroke();
  };
  const open = expr === "blink" || expr === "laugh" ? 0 : expr === "shock" ? 1.2 : expr === "focus" ? 0.7 : 1;
  eye(92, 120, open, expr === "focus" ? 4 : 0);
  eye(164, 120, open, expr === "focus" ? 4 : 0);
  const bt = expr === "focus" ? 6 : expr === "shock" ? -6 : expr === "sad" ? -8 : 0;
  const by = expr === "shock" ? 70 : 82;
  brow(92, by, bt);
  brow(164, by, -bt);
  g.fillStyle = "#4a1a12";
  g.strokeStyle = "#1a0f08";
  g.lineWidth = 7;
  g.beginPath();
  switch (expr) {
    case "shock":
      g.ellipse(128, 190, 18, 24, 0, 0, Math.PI * 2);
      g.fill();
      break;
    case "happy":
    case "laugh":
      g.moveTo(88, 172);
      g.quadraticCurveTo(128, 232, 168, 172);
      g.closePath();
      g.fill();
      g.fillStyle = "#fff";
      g.fillRect(100, 174, 56, 10);
      break;
    case "sad":
      g.moveTo(98, 200);
      g.quadraticCurveTo(128, 175, 158, 200);
      g.stroke();
      break;
    case "focus":
      g.moveTo(104, 190);
      g.lineTo(152, 186);
      g.stroke();
      break;
    default:
      g.moveTo(98, 184);
      g.quadraticCurveTo(128, 204, 158, 184);
      g.stroke();
  }
  return finish(key, c);
}

/** Basketball leather with seams. */
export function ballTexture(): THREE.Texture {
  const key = "ball";
  if (cache.has(key)) return cache.get(key)!;
  const [c, g] = canvas(256, 128);
  g.fillStyle = "#e3702a";
  g.fillRect(0, 0, 256, 128);
  const r = rng(3);
  for (let i = 0; i < 3000; i++) {
    g.fillStyle = `rgba(0,0,0,${r() * 0.12})`;
    g.fillRect(r() * 256, r() * 128, 1.5, 1.5);
  }
  g.strokeStyle = "#2a1205";
  g.lineWidth = 3;
  g.beginPath();
  g.moveTo(0, 64);
  g.lineTo(256, 64);
  g.moveTo(64, 0);
  g.lineTo(64, 128);
  g.moveTo(192, 0);
  g.lineTo(192, 128);
  g.stroke();
  g.beginPath();
  g.ellipse(128, 64, 40, 64, 0, 0, Math.PI * 2);
  g.stroke();
  return finish(key, c);
}

/** Soft radial sprite for glows and halos. */
export function glowTexture(): THREE.Texture {
  const key = "glow";
  if (cache.has(key)) return cache.get(key)!;
  const [c, g] = canvas(128, 128);
  const grad = g.createRadialGradient(64, 64, 0, 64, 64, 64);
  grad.addColorStop(0, "rgba(255,255,255,1)");
  grad.addColorStop(0.3, "rgba(255,220,150,0.6)");
  grad.addColorStop(1, "rgba(255,150,50,0)");
  g.fillStyle = grad;
  g.fillRect(0, 0, 128, 128);
  return finish(key, c);
}
