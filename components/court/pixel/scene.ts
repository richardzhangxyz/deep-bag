import { INK, px, shade } from "./sprites";

type Ctx = CanvasRenderingContext2D;

/** Deterministic rng so the skyline is the same on every screen. */
function rng(seed: number) {
  let s = seed >>> 0;
  return () => {
    s = (s * 1664525 + 1013904223) >>> 0;
    return s / 4294967296;
  };
}

function mixHex(a: string, b: string, t: number): string {
  const pa = parseInt(a.slice(1), 16);
  const pb = parseInt(b.slice(1), 16);
  const ch = (sh: number) => Math.round(((pa >> sh) & 255) * (1 - t) + ((pb >> sh) & 255) * t);
  return `#${((1 << 24) | (ch(16) << 8 * 2) | (ch(8) << 8) | ch(0)).toString(16).slice(1)}`;
}

/** Sky palette across the five rounds: golden hour -> dusk -> night under floodlights. */
const SKY = [
  { at: 0, bands: ["#ffcf7a", "#ffb067", "#ff9160", "#f2735f", "#d45d6a"] },
  { at: 0.5, bands: ["#4a3f8f", "#7a4b97", "#b25a8f", "#e5737d", "#f79a6d"] },
  { at: 1, bands: ["#0d1030", "#151a45", "#1f2357", "#2b2b63", "#3c3170"] },
];

function skyBands(p: number): string[] {
  const i = p < 0.5 ? 0 : 1;
  const a = SKY[i];
  const b = SKY[i + 1];
  const t = (p - a.at) / (b.at - a.at);
  return a.bands.map((c, k) => mixHex(c, b.bands[k], t));
}

export interface Layout {
  W: number;
  H: number;
  /** Fence base: where the court starts. */
  horizon: number;
  /** Rim position (art pixels). */
  rim: [number, number];
}

export function layoutFor(W: number, H: number): Layout {
  const horizon = Math.round(H * 0.36);
  return { W, H, horizon, rim: [Math.round(W / 2), horizon - 10] };
}

/**
 * Static backdrop: sky, skyline, elevated track, chain-link fence and the painted court. Rendered
 * once per size and round, then blitted every frame.
 */
export function renderBackdrop(L: Layout, progress: number): HTMLCanvasElement {
  const { W, H, horizon } = L;
  const cv = document.createElement("canvas");
  cv.width = W;
  cv.height = H;
  const c = cv.getContext("2d")!;
  const night = Math.max(0, (progress - 0.45) / 0.55);

  // Sky in hard bands with dithered seams (pixel-art gradient).
  const bands = skyBands(progress);
  const skyH = horizon - 8;
  const bh = skyH / bands.length;
  bands.forEach((col, i) => {
    px(c, 0, Math.floor(i * bh), W, Math.ceil(bh) + 1, col);
    if (i > 0) for (let x = (i % 2); x < W; x += 2) px(c, x, Math.floor(i * bh) - 1, 1, 1, col);
  });
  // Sun or moon.
  if (night < 0.6) {
    const sy = Math.round(skyH * (0.55 + progress * 0.6));
    const sx = Math.round(W * 0.78);
    c.fillStyle = mixHex("#fff1b8", "#ffb3a0", progress * 2);
    c.beginPath();
    c.arc(sx, sy, 9, 0, Math.PI * 2);
    c.fill();
  } else {
    const r = rng(7);
    for (let i = 0; i < 40; i++) px(c, Math.floor(r() * W), Math.floor(r() * skyH * 0.7), 1, 1, r() > 0.7 ? "#ffffff" : "#9aa7ff");
    px(c, Math.round(W * 0.2), 8, 6, 6, "#f4f1de");
    px(c, Math.round(W * 0.2) + 2, 8, 4, 4, bands[0]);
  }

  // Skyline: brick walk-ups and towers with warm windows.
  const r = rng(42);
  const bricks = ["#7a3b2e", "#8c4a32", "#5e3a46", "#6b4a3a", "#4b3b52"];
  let x = -4;
  while (x < W) {
    const w = 14 + Math.floor(r() * 22);
    const h = 18 + Math.floor(r() * (horizon * 0.55));
    const top = horizon - 8 - h;
    const col = mixHex(bricks[Math.floor(r() * bricks.length)], "#1a1430", night * 0.55);
    px(c, x, top, w, h + 8, col);
    px(c, x, top, w, 2, shade(col, -0.25)); // cornice
    if (r() > 0.6) {
      // Water tower.
      const tx = x + 3 + Math.floor(r() * Math.max(1, w - 10));
      px(c, tx, top - 8, 7, 6, shade(col, -0.35));
      px(c, tx - 1, top - 9, 9, 1, shade(col, -0.45));
      px(c, tx + 1, top - 2, 1, 2, INK);
      px(c, tx + 5, top - 2, 1, 2, INK);
    }
    for (let wy = top + 4; wy < horizon - 12; wy += 6) {
      for (let wx = x + 2; wx < x + w - 3; wx += 5) {
        const lit = r() < 0.35 + night * 0.4;
        px(c, wx, wy, 3, 3, lit ? (r() > 0.85 ? "#ffe9a8" : "#ffc56b") : shade(col, -0.35));
      }
    }
    x += w + (r() > 0.7 ? 2 : 0);
  }

  // Elevated train track.
  const ty = horizon - 34;
  px(c, 0, ty, W, 3, mixHex("#3b2f3f", "#14102a", night));
  for (let k = 0; k < W; k += 22) px(c, k + 4, ty + 3, 2, horizon - ty - 6, mixHex("#3b2f3f", "#14102a", night));

  // Chain-link fence.
  const fTop = horizon - 26;
  c.globalAlpha = 0.55;
  for (let fy = fTop; fy < horizon; fy++) {
    for (let fx = 0; fx < W; fx++) {
      const a = (fx + fy) % 6 === 0 || (fx - fy + 600) % 6 === 0;
      if (a) px(c, fx, fy, 1, 1, "#c9c3cf");
    }
  }
  c.globalAlpha = 1;
  px(c, 0, fTop - 1, W, 1, "#9b96a3");
  for (let k = 6; k < W; k += 36) px(c, k, fTop - 1, 2, horizon - fTop + 1, "#6f6a78");

  // Court: asphalt apron, then the painted playing surface.
  px(c, 0, horizon, W, H - horizon, mixHex("#3a3640", "#1c1a26", night * 0.6));
  const inset = 6;
  const courtCol = mixHex("#2f7a8c", "#1d4c63", night * 0.5);
  px(c, inset, horizon + 2, W - inset * 2, H - horizon - 2, courtCol);
  // Subtle wear: a few speckles, no cracks.
  const r2 = rng(9);
  for (let i = 0; i < (W * H) / 90; i++) {
    const sx = inset + Math.floor(r2() * (W - inset * 2));
    const sy = horizon + 2 + Math.floor(r2() * (H - horizon - 2));
    px(c, sx, sy, 1, 1, shade(courtCol, r2() > 0.5 ? 0.06 : -0.08));
  }
  // Key (paint) and lines.
  const line = "#f6efe2";
  const cx = Math.round(W / 2);
  const keyW = Math.min(64, Math.round(W * 0.3));
  const keyH = Math.round((H - horizon) * 0.33);
  px(c, cx - keyW / 2, horizon + 2, keyW, keyH, mixHex("#e0603f", "#a8432f", night * 0.5));
  const outline = (x0: number, y0: number, w: number, h: number) => {
    px(c, x0, y0, w, 1, line);
    px(c, x0, y0 + h - 1, w, 1, line);
    px(c, x0, y0, 1, h, line);
    px(c, x0 + w - 1, y0, 1, h, line);
  };
  outline(inset, horizon + 2, W - inset * 2, H - horizon - 2);
  outline(cx - keyW / 2, horizon + 2, keyW, keyH);
  const ellipse = (ex: number, ey: number, rx: number, ry: number, from: number, to: number) => {
    const steps = Math.ceil((rx + ry) * 3);
    for (let i = 0; i <= steps; i++) {
      const a = from + (to - from) * (i / steps);
      px(c, Math.round(ex + Math.cos(a) * rx), Math.round(ey + Math.sin(a) * ry), 1, 1, line);
    }
  };
  ellipse(cx, horizon + 2 + keyH, keyW / 2 - 4, Math.round(keyH * 0.45), 0, Math.PI);
  ellipse(cx, horizon + 2, Math.round(W * 0.42), Math.round((H - horizon) * 0.62), 0, Math.PI);
  // Center circle peeking in at the bottom.
  ellipse(cx, H + 4, Math.round(W * 0.14), Math.round((H - horizon) * 0.16), Math.PI, Math.PI * 2);

  // Hoop: pole, backboard, rim and net.
  const [rx, ry] = L.rim;
  px(c, rx - 1, ry - 4, 3, horizon - ry + 10, "#5b6270");
  px(c, rx - 1, horizon + 6, 3, 2, INK);
  px(c, rx - 13, ry - 18, 26, 16, "#f4f6fb");
  px(c, rx - 13, ry - 18, 26, 1, INK);
  px(c, rx - 13, ry - 3, 26, 1, INK);
  px(c, rx - 13, ry - 18, 1, 16, INK);
  px(c, rx + 12, ry - 18, 1, 16, INK);
  px(c, rx - 5, ry - 11, 10, 1, "#e0603f");
  px(c, rx - 5, ry - 11, 1, 7, "#e0603f");
  px(c, rx + 4, ry - 11, 1, 7, "#e0603f");
  px(c, rx - 6, ry - 2, 12, 2, "#ff7a1a");
  for (let k = 0; k < 4; k++) {
    px(c, rx - 5 + k, ry + k, 1, 1, "#ffffff");
    px(c, rx + 4 - k, ry + k, 1, 1, "#ffffff");
  }
  px(c, rx - 2, ry + 4, 4, 1, "#ffffff");

  // Floodlight poles (lamps light up in drawLive).
  px(c, 2, horizon - 56, 2, 60, "#4a4f5c");
  px(c, W - 4, horizon - 56, 2, 60, "#4a4f5c");
  px(c, 0, horizon - 60, 8, 4, "#5a6070");
  px(c, W - 8, horizon - 60, 8, 4, "#5a6070");
  return cv;
}

/** Animated layer drawn over the backdrop: passing train and floodlight glow. */
export function drawLive(c: Ctx, L: Layout, progress: number, t: number, reduced: boolean) {
  const { W, horizon } = L;
  const night = Math.max(0, (progress - 0.45) / 0.55);
  // Train every ~22 s, takes ~6 s to cross.
  const cycle = 22;
  const ph = (t / 1000) % cycle;
  if (!reduced && ph < 6) {
    const len = 74;
    const x = Math.round(-len + (ph / 6) * (W + len * 2));
    const ty = horizon - 44;
    for (let car = 0; car < 3; car++) {
      const cx = x + car * 25;
      px(c, cx, ty, 23, 10, "#b8c2cc");
      px(c, cx, ty + 8, 23, 2, "#6b7480");
      for (let w = 2; w < 21; w += 5) px(c, cx + w, ty + 2, 3, 3, night > 0.3 ? "#ffe9a8" : "#3c4a5c");
      px(c, cx + 1, ty + 10, 3, 1, INK);
      px(c, cx + 19, ty + 10, 3, 1, INK);
    }
  }
  if (night > 0) {
    c.globalAlpha = 0.12 * night;
    c.fillStyle = "#fff4c2";
    c.beginPath();
    c.moveTo(4, horizon - 56);
    c.lineTo(W * 0.55, L.H);
    c.lineTo(0, L.H);
    c.closePath();
    c.fill();
    c.beginPath();
    c.moveTo(W - 4, horizon - 56);
    c.lineTo(W * 0.45, L.H);
    c.lineTo(W, L.H);
    c.closePath();
    c.fill();
    c.globalAlpha = 1;
    px(c, 1, horizon - 59, 6, 2, "#fffbe0");
    px(c, W - 7, horizon - 59, 6, 2, "#fffbe0");
  }
}
