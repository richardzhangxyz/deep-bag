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

// ------------------------------------------------------------------ shared painters

function bands(c: Ctx, W: number, top: number, h: number, cols: string[]) {
  const bh = h / cols.length;
  cols.forEach((col, i) => {
    px(c, 0, Math.floor(top + i * bh), W, Math.ceil(bh) + 1, col);
    if (i > 0) for (let x = i % 2; x < W; x += 2) px(c, x, Math.floor(top + i * bh) - 1, 1, 1, col);
  });
}

/** Jagged silhouette (mountains, dunes, canopy) filled down to `floor`. */
function ridge(c: Ctx, W: number, base: number, amp: number, seed: number, col: string, floor: number, jag = 0.35, cap?: string) {
  const r = rng(seed);
  let y = base - r() * amp;
  let slope = 0;
  for (let x = 0; x < W; x++) {
    slope = slope * (1 - jag) + (r() - 0.5) * 2 * jag;
    y = Math.max(base - amp, Math.min(base, y + slope * 1.6));
    const top = Math.round(y);
    px(c, x, top, 1, floor - top, col);
    if (cap && top < base - amp * 0.55) px(c, x, top, 1, Math.max(1, Math.round((base - amp * 0.55 - top) * 0.7)), cap);
  }
}

function starField(c: Ctx, W: number, h: number, n: number, seed: number) {
  const r = rng(seed);
  for (let i = 0; i < n; i++) px(c, Math.floor(r() * W), Math.floor(r() * h), 1, 1, r() > 0.75 ? "#ffffff" : r() > 0.5 ? "#9aa7ff" : "#5d6699");
}

function disc(c: Ctx, x: number, y: number, rad: number, col: string) {
  for (let dy = -rad; dy <= rad; dy++) {
    const w = Math.round(Math.sqrt(rad * rad - dy * dy));
    px(c, x - w, y + dy, w * 2 + 1, 1, col);
  }
}

function pine(c: Ctx, x: number, base: number, h: number, col: string, snow?: string) {
  for (let k = 0; k < h; k++) {
    const w = Math.round((k / h) * (h * 0.45)) + 1;
    px(c, x - w, base - h + k, w * 2 + 1, 1, col);
    if (snow && k % 5 === 0) px(c, x - w, base - h + k, w * 2 + 1, 1, snow);
  }
  px(c, x - 1, base, 3, 3, "#4a3222");
}

function palm(c: Ctx, x: number, base: number, h: number, dir: 1 | -1) {
  for (let k = 0; k < h; k++) px(c, x + Math.round(dir * (k * k) / (h * 3)), base - k, 2, 1, k % 3 === 0 ? "#6b4a2b" : "#8a6238");
  const tx = x + Math.round(dir * h / 3);
  const ty = base - h;
  const leaf = (dx: number, dy: number) => {
    for (let k = 0; k < 9; k++) px(c, tx + Math.round((dx * k) / 2), ty + Math.round((dy * k) / 3 + (k * k) / 12), 2, 1, k % 2 ? "#2f8a4a" : "#3fa35a");
  };
  leaf(2, -1);
  leaf(-2, -1);
  leaf(2, 1);
  leaf(-2, 1);
  leaf(1, -2);
  px(c, tx - 1, ty - 1, 3, 3, "#5a3a1e");
}

function blobTree(c: Ctx, x: number, base: number, rad: number, col: string) {
  px(c, x - 1, base - rad, 3, rad, "#5a3e2a");
  disc(c, x, base - rad - rad / 2, rad, col);
  disc(c, x - 2, base - rad - rad / 2 - 2, Math.max(1, rad - 3), shade(col, 0.12));
}

function cactus(c: Ctx, x: number, base: number, h: number) {
  const g = "#3f8a4a";
  px(c, x, base - h, 3, h, g);
  px(c, x - 3, base - h + 4, 3, 2, g);
  px(c, x - 3, base - h + 1, 2, 4, g);
  px(c, x + 3, base - h + 6, 3, 2, g);
  px(c, x + 4, base - h + 3, 2, 4, g);
  px(c, x + 1, base - h, 1, h, shade(g, 0.15));
}

function fence(c: Ctx, W: number, top: number, bottom: number, col: string, alpha = 0.55) {
  c.globalAlpha = alpha;
  for (let fy = top; fy < bottom; fy++) for (let fx = 0; fx < W; fx++) if ((fx + fy) % 6 === 0 || (fx - fy + 600) % 6 === 0) px(c, fx, fy, 1, 1, col);
  c.globalAlpha = 1;
  px(c, 0, top - 1, W, 1, shade(col, -0.2));
  for (let k = 6; k < W; k += 36) px(c, k, top - 1, 2, bottom - top + 1, shade(col, -0.4));
}

// ------------------------------------------------------------------ the court itself

interface Floor {
  apron: string;
  court: string;
  key: string;
  line: string;
  planks?: boolean;
  grid?: string;
  pole?: string;
}

function paintFloor(c: Ctx, L: Layout, f: Floor) {
  const { W, H, horizon } = L;
  px(c, 0, horizon, W, H - horizon, f.apron);
  const inset = 6;
  px(c, inset, horizon + 2, W - inset * 2, H - horizon - 2, f.court);
  const r2 = rng(9);
  if (f.planks) {
    for (let y = horizon + 4; y < H; y += 4) {
      px(c, inset, y, W - inset * 2, 1, shade(f.court, -0.1));
      for (let x = inset + Math.floor(r2() * 30); x < W - inset; x += 24 + Math.floor(r2() * 20)) px(c, x, y - 3, 1, 3, shade(f.court, -0.14));
    }
  } else {
    for (let i = 0; i < (W * H) / 90; i++) {
      const sx = inset + Math.floor(r2() * (W - inset * 2));
      const sy = horizon + 2 + Math.floor(r2() * (H - horizon - 2));
      px(c, sx, sy, 1, 1, shade(f.court, r2() > 0.5 ? 0.06 : -0.08));
    }
  }
  if (f.grid) {
    c.globalAlpha = 0.35;
    for (let y = horizon + 6; y < H; y += 8) px(c, inset, y, W - inset * 2, 1, f.grid);
    for (let x = inset + 4; x < W - inset; x += 12) px(c, x, horizon + 2, 1, H - horizon, f.grid);
    c.globalAlpha = 1;
  }
  const line = f.line;
  const cx = Math.round(W / 2);
  const keyW = Math.min(64, Math.round(W * 0.3));
  const keyH = Math.round((H - horizon) * 0.33);
  px(c, cx - keyW / 2, horizon + 2, keyW, keyH, f.key);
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
  ellipse(cx, H + 4, Math.round(W * 0.14), Math.round((H - horizon) * 0.16), Math.PI, Math.PI * 2);

  // Hoop: pole, backboard, rim and net.
  const [rx, ry] = L.rim;
  px(c, rx - 1, ry - 4, 3, horizon - ry + 10, f.pole ?? "#5b6270");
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
}

// ------------------------------------------------------------------ themes

type Painter = (c: Ctx, L: Layout, progress: number) => Floor;

const THEMES: Record<string, Painter> = {
  rooftop(c, L, progress) {
    const { W, horizon } = L;
    const night = Math.max(0, (progress - 0.45) / 0.55);
    const sky = skyBands(progress);
    const skyH = horizon - 8;
    bands(c, W, 0, skyH, sky);
    if (night < 0.6) {
      c.fillStyle = mixHex("#fff1b8", "#ffb3a0", progress * 2);
      c.beginPath();
      c.arc(Math.round(W * 0.78), Math.round(skyH * (0.55 + progress * 0.6)), 9, 0, Math.PI * 2);
      c.fill();
    } else {
      starField(c, W, skyH * 0.7, 40, 7);
      px(c, Math.round(W * 0.2), 8, 6, 6, "#f4f1de");
      px(c, Math.round(W * 0.2) + 2, 8, 4, 4, sky[0]);
    }
    const r = rng(42);
    const bricks = ["#7a3b2e", "#8c4a32", "#5e3a46", "#6b4a3a", "#4b3b52"];
    let x = -4;
    while (x < W) {
      const w = 14 + Math.floor(r() * 22);
      const h = 18 + Math.floor(r() * (horizon * 0.55));
      const top = horizon - 8 - h;
      const col = mixHex(bricks[Math.floor(r() * bricks.length)], "#1a1430", night * 0.55);
      px(c, x, top, w, h + 8, col);
      px(c, x, top, w, 2, shade(col, -0.25));
      if (r() > 0.6) {
        const tx = x + 3 + Math.floor(r() * Math.max(1, w - 10));
        px(c, tx, top - 8, 7, 6, shade(col, -0.35));
        px(c, tx - 1, top - 9, 9, 1, shade(col, -0.45));
        px(c, tx + 1, top - 2, 1, 2, INK);
        px(c, tx + 5, top - 2, 1, 2, INK);
      }
      for (let wy = top + 4; wy < horizon - 12; wy += 6)
        for (let wx = x + 2; wx < x + w - 3; wx += 5) px(c, wx, wy, 3, 3, r() < 0.35 + night * 0.4 ? (r() > 0.85 ? "#ffe9a8" : "#ffc56b") : shade(col, -0.35));
      x += w + (r() > 0.7 ? 2 : 0);
    }
    const ty = horizon - 34;
    const steel = mixHex("#3b2f3f", "#14102a", night);
    px(c, 0, ty, W, 3, steel);
    for (let k = 0; k < W; k += 22) px(c, k + 4, ty + 3, 2, horizon - ty - 6, steel);
    fence(c, W, horizon - 26, horizon, "#c9c3cf");
    px(c, 2, horizon - 56, 2, 60, "#4a4f5c");
    px(c, W - 4, horizon - 56, 2, 60, "#4a4f5c");
    px(c, 0, horizon - 60, 8, 4, "#5a6070");
    px(c, W - 8, horizon - 60, 8, 4, "#5a6070");
    return { apron: mixHex("#3a3640", "#1c1a26", night * 0.6), court: mixHex("#2f7a8c", "#1d4c63", night * 0.5), key: mixHex("#e0603f", "#a8432f", night * 0.5), line: "#f6efe2" };
  },

  park(c, L) {
    const { W, horizon } = L;
    bands(c, W, 0, horizon, ["#6fbcf5", "#84c8f7", "#9bd4f9", "#b4e0fb", "#cdeafc"]);
    disc(c, Math.round(W * 0.82), 14, 8, "#fff3b0");
    const r = rng(3);
    for (let i = 0; i < 5; i++) {
      const cx = Math.floor(r() * W);
      const cy = 8 + Math.floor(r() * horizon * 0.35);
      disc(c, cx, cy, 4, "#ffffff");
      disc(c, cx + 5, cy + 1, 3, "#ffffff");
      disc(c, cx - 5, cy + 1, 3, "#f1f7fb");
    }
    ridge(c, W, horizon - 22, 14, 11, "#8fc47a", horizon, 0.2);
    ridge(c, W, horizon - 12, 8, 12, "#6aae5c", horizon, 0.25);
    for (let x = 4; x < W; x += 17 + Math.floor(r() * 10)) blobTree(c, x, horizon - 10, 6 + Math.floor(r() * 4), r() > 0.5 ? "#3f8f48" : "#4fa155");
    fence(c, W, horizon - 16, horizon, "#e6edf2", 0.6);
    return { apron: "#8d9399", court: "#c0573f", key: "#2f6fb0", line: "#ffffff" };
  },

  gym(c, L) {
    const { W, horizon } = L;
    px(c, 0, 0, W, horizon, "#e3cf9f");
    for (let y = 12; y < horizon - 22; y += 5) {
      px(c, 0, y, W, 1, "#cdb684");
      for (let x = (y / 5) % 2 ? 0 : 6; x < W; x += 12) px(c, x, y - 4, 1, 4, "#cdb684");
    }
    px(c, 0, 0, W, 10, "#3a3550");
    for (let x = 14; x < W; x += 40) {
      px(c, x, 10, 1, 4, "#222");
      px(c, x - 4, 14, 9, 3, "#5a5470");
      px(c, x - 3, 17, 7, 1, "#fff6c8");
    }
    const r = rng(21);
    const pennants = ["#c0392b", "#2e5fa8", "#f2c14e", "#3bb273"];
    for (let x = 6; x < W - 10; x += 26) {
      if (Math.abs(x + 6 - W / 2) < 22) continue;
      const col = pennants[Math.floor(r() * pennants.length)];
      px(c, x, 20, 12, 9, col);
      px(c, x + 3, 29, 6, 2, col);
      px(c, x + 4, 23, 4, 3, "#ffffff");
    }
    // Bleachers with a crowd.
    const bTop = horizon - 22;
    for (let k = 0; k < 4; k++) {
      px(c, 0, bTop + k * 5, W, 5, k % 2 ? "#8a6a45" : "#7a5c3b");
      for (let x = 2 + (k % 2) * 3; x < W; x += 6) {
        if (r() < 0.25) continue;
        const skin = ["#f1c7a0", "#d9a27a", "#a86f4c", "#6e4630"][Math.floor(r() * 4)];
        const shirt = ["#c0392b", "#2e5fa8", "#f2c14e", "#3bb273", "#ffffff", "#9b5de5"][Math.floor(r() * 6)];
        px(c, x, bTop + k * 5 - 3, 3, 2, skin);
        px(c, x - 1, bTop + k * 5 - 1, 5, 2, shirt);
      }
    }
    px(c, 0, horizon - 3, W, 3, "#2e5fa8");
    px(c, 0, horizon - 3, W, 1, "#ffffff");
    return { apron: "#b98345", court: "#d9a05b", key: "#2e5fa8", line: "#ffffff", planks: true, pole: "#2e3440" };
  },

  beach(c, L) {
    const { W, horizon } = L;
    const sea = horizon - 20;
    bands(c, W, 0, sea, ["#ff8f6b", "#ffa374", "#ffb880", "#ffcd90", "#ffe0a6"]);
    disc(c, Math.round(W * 0.3), sea, 12, "#fff0b5");
    ridge(c, W, sea, 7, 31, "#c4607a", sea + 1, 0.3);
    bands(c, W, sea, horizon - sea, ["#2b6f9e", "#307dab", "#3a8cb8", "#4a9cc3"]);
    const r = rng(5);
    for (let i = 0; i < 26; i++) px(c, Math.floor(r() * W), sea + 2 + Math.floor(r() * 14), 3 + Math.floor(r() * 4), 1, "#ffe3a8");
    palm(c, 8, horizon - 2, 34, 1);
    palm(c, W - 12, horizon - 2, 30, -1);
    return { apron: "#f0d199", court: "#2fa3b5", key: "#ff8a5c", line: "#ffffff" };
  },

  snow(c, L) {
    const { W, horizon } = L;
    bands(c, W, 0, horizon, ["#a9d4f5", "#bcdff8", "#cfe8fa", "#e0f0fc", "#eef7fd"]);
    ridge(c, W, horizon - 16, 40, 41, "#93aed1", horizon, 0.45, "#ffffff");
    ridge(c, W, horizon - 8, 22, 42, "#7894bb", horizon, 0.4, "#f4f9ff");
    const r = rng(8);
    for (let x = 3; x < W; x += 9 + Math.floor(r() * 12)) pine(c, x, horizon - 4, 14 + Math.floor(r() * 8), "#2e5d4b", "#e8f3fb");
    px(c, 0, horizon - 4, W, 4, "#f4f9ff");
    return { apron: "#eef5fb", court: "#a6d6ee", key: "#3f6fcf", line: "#1f4f8a" };
  },

  desert(c, L) {
    const { W, horizon } = L;
    bands(c, W, 0, horizon, ["#ff9f52", "#ffb062", "#ffc277", "#ffd492", "#ffe4ad"]);
    disc(c, Math.round(W * 0.7), 18, 10, "#fff1c4");
    const mesa = (x: number, w: number, h: number, col: string) => {
      px(c, x, horizon - h, w, h, col);
      px(c, x - 3, horizon - h + 5, 3, h - 5, col);
      px(c, x + w, horizon - h + 7, 4, h - 7, col);
      px(c, x, horizon - h, w, 2, shade(col, 0.15));
      for (let y = horizon - h + 6; y < horizon; y += 6) px(c, x, y, w, 1, shade(col, -0.12));
    };
    ridge(c, W, horizon - 12, 6, 51, "#e0915a", horizon, 0.2);
    mesa(Math.round(W * 0.06), 30, 40, "#b5493a");
    mesa(Math.round(W * 0.62), 44, 32, "#c4553a");
    mesa(Math.round(W * 0.36), 16, 22, "#d06a45");
    cactus(c, Math.round(W * 0.3), horizon - 1, 14);
    cactus(c, Math.round(W * 0.9), horizon - 1, 12);
    return { apron: "#e2b27a", court: "#d68e52", key: "#8e3b2a", line: "#fff4e0" };
  },

  jungle(c, L) {
    const { W, horizon } = L;
    bands(c, W, 0, horizon, ["#8ed8b6", "#a6e2c4", "#bdebd1", "#d1f1dd", "#e2f6e8"]);
    // Stepped stone temple.
    const tx = Math.round(W * 0.18);
    for (let k = 0; k < 6; k++) px(c, tx + k * 4, horizon - 12 - k * 7, 56 - k * 8, 7, k % 2 ? "#8a8f78" : "#7b806a");
    px(c, tx + 22, horizon - 58, 12, 8, "#6d725e");
    px(c, tx + 25, horizon - 55, 6, 5, "#2b2f24");
    ridge(c, W, horizon - 18, 16, 61, "#2f7a45", horizon, 0.5);
    ridge(c, W, horizon - 8, 10, 62, "#246338", horizon, 0.5);
    const r = rng(4);
    for (let x = 0; x < W; x += 5 + Math.floor(r() * 9)) {
      const len = 6 + Math.floor(r() * 20);
      for (let y = 0; y < len; y++) px(c, x + Math.round(Math.sin(y / 3)), y, 1, 1, y === len - 1 ? "#5fbf6a" : "#2f7a45");
    }
    px(c, 0, 0, W, 3, "#246338");
    return { apron: "#4d6b3a", court: "#6d8a55", key: "#c9a23f", line: "#f6efe2" };
  },

  cave(c, L) {
    const { W, horizon } = L;
    bands(c, W, 0, horizon, ["#120e1c", "#171226", "#1d1730", "#231c38", "#2a2140"]);
    const r = rng(13);
    for (let x = 0; x < W; x += 4 + Math.floor(r() * 6)) {
      const h = 6 + Math.floor(r() * 22);
      for (let k = 0; k < h; k++) px(c, x - Math.round((1 - k / h) * 2), k, Math.max(1, Math.round((1 - k / h) * 5)), 1, "#3a2f4f");
    }
    ridge(c, W, horizon - 6, 18, 71, "#2e2540", horizon, 0.45);
    const crystal = (x: number, h: number, col: string) => {
      for (let k = 0; k < h; k++) px(c, x - Math.floor((k / h) * 2), horizon - 4 - h + k, 1 + Math.floor((k / h) * 4), 1, k < 2 ? "#ffffff" : col);
    };
    for (let x = 6; x < W; x += 14 + Math.floor(r() * 18)) {
      const col = r() > 0.5 ? "#5ef2ff" : "#d36bff";
      crystal(x, 8 + Math.floor(r() * 10), col);
      crystal(x + 4, 5 + Math.floor(r() * 6), col);
    }
    return { apron: "#2d2638", court: "#34465a", key: "#7a4bd6", line: "#bff6ff", pole: "#6b6280" };
  },

  underwater(c, L) {
    const { W, horizon } = L;
    bands(c, W, 0, horizon, ["#06345a", "#0a4a78", "#0f5d91", "#1673aa", "#1e88c0"]);
    c.globalAlpha = 0.12;
    for (let k = 0; k < 5; k++) {
      c.fillStyle = "#bfe9ff";
      c.beginPath();
      const x0 = (k * W) / 5 + 10;
      c.moveTo(x0, 0);
      c.lineTo(x0 + 10, 0);
      c.lineTo(x0 + 30, horizon);
      c.lineTo(x0 + 18, horizon);
      c.closePath();
      c.fill();
    }
    c.globalAlpha = 1;
    const r = rng(17);
    ridge(c, W, horizon - 6, 10, 81, "#c9b98a", horizon, 0.25);
    for (let x = 3; x < W; x += 8 + Math.floor(r() * 10)) {
      const h = 10 + Math.floor(r() * 20);
      for (let k = 0; k < h; k++) px(c, x + Math.round(Math.sin(k / 3) * 1.5), horizon - 6 - k, 2, 1, k % 4 ? "#2f8a5a" : "#3fa36a");
    }
    for (let x = 10; x < W; x += 30 + Math.floor(r() * 16)) {
      disc(c, x, horizon - 6, 4, r() > 0.5 ? "#ff7aa8" : "#ff9a5c");
      disc(c, x + 5, horizon - 4, 3, "#ffb36b");
    }
    // Glass dome ribs.
    c.globalAlpha = 0.35;
    for (let k = 0; k <= 6; k++) {
      const a = Math.PI + (k / 6) * Math.PI;
      for (let t = 0; t < 1; t += 0.01) px(c, Math.round(W / 2 + Math.cos(a) * W * 0.6 * t), Math.round(horizon + Math.sin(a) * (horizon + 20) * t), 1, 1, "#bfe9ff");
    }
    c.globalAlpha = 1;
    return { apron: "#d8c99a", court: "#1f5f87", key: "#f2c14e", line: "#ffffff" };
  },

  volcano(c, L) {
    const { W, horizon } = L;
    bands(c, W, 0, horizon, ["#240c12", "#3d1116", "#5e1a19", "#82291b", "#a93d1e"]);
    ridge(c, W, horizon - 10, 14, 91, "#3a1d1e", horizon, 0.3);
    const vx = Math.round(W * 0.68);
    const top = Math.round(horizon * 0.25);
    for (let y = top; y < horizon; y++) {
      const half = 8 + Math.round((y - top) * 1.1);
      px(c, vx - half, y, half * 2, 1, "#2b1b1e");
    }
    px(c, vx - 8, top, 16, 2, "#ff6a1f");
    const r = rng(19);
    for (let k = 0; k < 4; k++) {
      let x = vx - 6 + Math.floor(r() * 12);
      for (let y = top + 2; y < horizon - 4; y++) {
        x += Math.round((r() - 0.5) * 2);
        px(c, x, y, 1, 1, y % 3 ? "#ff6a1f" : "#ffb03b");
      }
    }
    c.globalAlpha = 0.5;
    disc(c, vx, top - 10, 8, "#5a4a4a");
    disc(c, vx - 6, top - 18, 7, "#4a3a3a");
    c.globalAlpha = 1;
    return { apron: "#2a2224", court: "#3d2f30", key: "#c2411c", line: "#ffd166", pole: "#2b2b30" };
  },

  neon(c, L) {
    const { W, horizon } = L;
    bands(c, W, 0, horizon, ["#0c0620", "#140a30", "#1c0e40", "#251250", "#2e1660"]);
    starField(c, W, horizon * 0.5, 30, 23);
    // Striped retro sun.
    const sx = Math.round(W / 2);
    const sy = horizon - 26;
    for (let dy = -18; dy <= 0; dy++) {
      if (dy > -10 && (dy + 20) % 4 === 0) continue;
      const w = Math.round(Math.sqrt(18 * 18 - dy * dy));
      px(c, sx - w, sy + dy, w * 2, 1, mixHex("#ffd166", "#ff4fd8", (dy + 18) / 18));
    }
    const r = rng(29);
    const neons = ["#ff4fd8", "#5ef2ff", "#ffd166", "#7dff8a"];
    let x = -2;
    while (x < W) {
      const w = 12 + Math.floor(r() * 18);
      const nearSun = Math.abs(x + w / 2 - sx) < 26;
      const h = nearSun ? 8 + Math.floor(r() * 8) : 14 + Math.floor(r() * 30);
      px(c, x, horizon - h, w, h, "#0a0618");
      if (r() > 0.4) {
        const col = neons[Math.floor(r() * neons.length)];
        const bw = Math.max(4, w - 6);
        const by = horizon - h + 4;
        px(c, x + 3, by, bw, 1, col);
        px(c, x + 3, by + 5, bw, 1, col);
        px(c, x + 3, by, 1, 6, col);
        px(c, x + 2 + bw, by, 1, 6, col);
      }
      for (let wy = horizon - h + 12; wy < horizon - 4; wy += 5) for (let wx = x + 2; wx < x + w - 2; wx += 4) if (r() < 0.25) px(c, wx, wy, 2, 2, "#3a2a6a");
      x += w + 1;
    }
    return { apron: "#0f0a22", court: "#1a1035", key: "#3a1f7a", line: "#ff4fd8", grid: "#5ef2ff", pole: "#3a2a6a" };
  },

  space(c, L) {
    const { W, horizon } = L;
    bands(c, W, 0, horizon, ["#03030c", "#070818", "#0b0d24", "#101330", "#15183a"]);
    starField(c, W, horizon, 80, 37);
    // Earth.
    const ex = Math.round(W * 0.22);
    disc(c, ex, 20, 12, "#2f6fd1");
    disc(c, ex - 4, 16, 4, "#3fa35a");
    disc(c, ex + 5, 22, 3, "#3fa35a");
    px(c, ex - 6, 26, 6, 2, "#3fa35a");
    px(c, ex - 9, 12, 5, 1, "#ffffff");
    px(c, ex + 2, 29, 6, 1, "#ffffff");
    // Ringed planet.
    const qx = Math.round(W * 0.8);
    disc(c, qx, 14, 5, "#d9a35a");
    for (let k = -10; k <= 10; k++) px(c, qx + k, 14 + Math.round(k * 0.25), 1, 1, "#f2d8a0");
    ridge(c, W, horizon - 6, 14, 101, "#7d7d8c", horizon, 0.4);
    const r = rng(43);
    for (let i = 0; i < 6; i++) {
      const cx = Math.floor(r() * W);
      px(c, cx, horizon - 4 - Math.floor(r() * 4), 6, 2, "#5e5e6c");
    }
    // Base dome struts on the sides.
    c.globalAlpha = 0.5;
    for (let k = 0; k < 3; k++) {
      px(c, 4 + k * 10, horizon - 40 + k * 6, 2, 40 - k * 6, "#9aa7c8");
      px(c, W - 6 - k * 10, horizon - 40 + k * 6, 2, 40 - k * 6, "#9aa7c8");
    }
    c.globalAlpha = 1;
    return { apron: "#55555f", court: "#2c2552", key: "#6a3fd1", line: "#5ef2ff", pole: "#9aa7c8" };
  },
};

/**
 * Static backdrop for a court theme: background art plus the painted court. Rendered once per size,
 * round and court, then blitted every frame.
 */
export function renderBackdrop(L: Layout, progress: number, court = "rooftop"): HTMLCanvasElement {
  const cv = document.createElement("canvas");
  cv.width = L.W;
  cv.height = L.H;
  const c = cv.getContext("2d")!;
  const floor = (THEMES[court] ?? THEMES.rooftop)(c, L, progress);
  paintFloor(c, L, floor);
  return cv;
}

/** Animated layer drawn over the backdrop: whatever moves in each world. */
export function drawLive(c: Ctx, L: Layout, progress: number, t: number, reduced: boolean, court = "rooftop") {
  const { W, H, horizon } = L;
  const s = t / 1000;
  if (court === "rooftop") {
    const night = Math.max(0, (progress - 0.45) / 0.55);
    const ph = s % 22;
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
      c.lineTo(W * 0.55, H);
      c.lineTo(0, H);
      c.closePath();
      c.fill();
      c.beginPath();
      c.moveTo(W - 4, horizon - 56);
      c.lineTo(W * 0.45, H);
      c.lineTo(W, H);
      c.closePath();
      c.fill();
      c.globalAlpha = 1;
      px(c, 1, horizon - 59, 6, 2, "#fffbe0");
      px(c, W - 7, horizon - 59, 6, 2, "#fffbe0");
    }
    return;
  }
  if (reduced) return;
  const drift = (i: number, speed: number, span: number) => ((s * speed + i * 97.3) % span + span) % span;
  switch (court) {
    case "park":
    case "beach": {
      for (let i = 0; i < 3; i++) {
        const x = drift(i, 9 + i * 3, W + 20) - 10;
        const y = 10 + i * 9 + Math.round(Math.sin(s * 2 + i) * 2);
        const flap = Math.floor(s * 6 + i) % 2;
        px(c, x - 2, y - flap, 2, 1, "#3a3550");
        px(c, x + 1, y - flap, 2, 1, "#3a3550");
        px(c, x, y, 1, 1, "#3a3550");
      }
      if (court === "beach") for (let i = 0; i < 8; i++) px(c, Math.round(drift(i, 6, W)), horizon - 18 + (i % 4) * 4, 4, 1, "#ffffff");
      break;
    }
    case "snow":
      for (let i = 0; i < 70; i++) px(c, Math.round(drift(i, 4, W) + Math.sin(s + i) * 2), Math.round(drift(i * 3, 14 + (i % 5) * 3, H)), 1, 1, "#ffffff");
      break;
    case "desert": {
      const x = drift(0, 22, W + 40) - 20;
      const y = horizon + 4 - Math.abs(Math.sin(s * 5)) * 4;
      c.globalAlpha = 0.9;
      disc(c, Math.round(x), Math.round(y), 3, "#b08a55");
      px(c, Math.round(x) - 2, Math.round(y) - 1, 4, 1, "#8a6a3e");
      c.globalAlpha = 1;
      break;
    }
    case "jungle":
      for (let i = 0; i < 14; i++) {
        const on = Math.sin(s * 3 + i * 1.7) > 0.2;
        if (on) px(c, Math.round(drift(i, 3, W)), Math.round(horizon - 30 + Math.sin(s + i) * 12 + (i % 4) * 6), 1, 1, "#fff59a");
      }
      break;
    case "cave":
      for (let i = 0; i < 5; i++) {
        const y = drift(i, 30, horizon * 1.2);
        if (y < horizon) px(c, 12 + ((i * 53) % (W - 20)), Math.round(y), 1, 2, "#8fd8ff");
      }
      c.globalAlpha = 0.08 + 0.05 * Math.sin(s * 2);
      px(c, 0, horizon - 24, W, 24, "#5ef2ff");
      c.globalAlpha = 1;
      break;
    case "underwater":
      for (let i = 0; i < 18; i++) {
        const y = horizon + 10 - drift(i, 10 + (i % 4) * 4, horizon + 30);
        px(c, Math.round(((i * 41) % W) + Math.sin(s * 2 + i) * 2), Math.round(y), i % 3 ? 1 : 2, i % 3 ? 1 : 2, "#cfefff");
      }
      for (let i = 0; i < 3; i++) {
        const dir = i % 2 ? -1 : 1;
        const x = dir > 0 ? drift(i, 12, W + 30) - 15 : W + 15 - drift(i, 10, W + 30);
        const y = 20 + i * 14;
        const col = ["#ffd166", "#ff7aa8", "#7dd3fc"][i];
        px(c, Math.round(x) - 3, y, 6, 3, col);
        px(c, Math.round(x) - 3 * dir - (dir > 0 ? 2 : 0), y, 2, 3, shade(col, -0.2));
        px(c, Math.round(x) + 2 * dir, y + 1, 1, 1, INK);
      }
      break;
    case "volcano":
      for (let i = 0; i < 24; i++) {
        const y = horizon - drift(i, 12 + (i % 5) * 4, horizon);
        px(c, Math.round(W * 0.68 + Math.sin(s + i) * (10 + (i % 7) * 6)), Math.round(y), 1, 1, i % 2 ? "#ffb03b" : "#ff6a1f");
      }
      c.globalAlpha = 0.07 + 0.05 * Math.sin(s * 1.5);
      px(c, 0, 0, W, H, "#ff4a1a");
      c.globalAlpha = 1;
      break;
    case "neon":
      if (Math.floor(s * 7) % 11 === 0) {
        c.globalAlpha = 0.25;
        px(c, 0, 0, W, horizon, "#0c0620");
        c.globalAlpha = 1;
      }
      break;
    case "space": {
      for (let i = 0; i < 10; i++) if (Math.sin(s * 3 + i * 2.3) > 0.7) px(c, (i * 67) % W, (i * 29) % (horizon - 10), 1, 1, "#ffffff");
      const ph = s % 9;
      if (ph < 0.8) {
        const k = ph / 0.8;
        for (let j = 0; j < 6; j++) px(c, Math.round(W * 0.9 - k * W * 0.5 - j * 2), Math.round(6 + k * 20 + j), 1, 1, j ? "#9aa7ff" : "#ffffff");
      }
      break;
    }
  }
}
