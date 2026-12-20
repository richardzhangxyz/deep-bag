import type { AvatarId } from "@/src/shared/protocol";

/**
 * Original pixel-art hoopers for Deep Bag. Everything is drawn with fillRect at 1 unit = 1 art
 * pixel, so the court canvas can be scaled up by an integer factor and stay crisp.
 */

export type Expr = "neutral" | "happy" | "focus" | "shock" | "sad" | "laugh" | "blink";

export type PoseName =
  | "idle"
  | "walk"
  | "dribble"
  | "hold"
  | "windup"
  | "release"
  | "bounceRelease"
  | "behindWind"
  | "behindRelease"
  | "noLook"
  | "receive"
  | "absorb"
  | "timeout"
  | "caught"
  | "cheer"
  | "clap"
  | "facepalm"
  | "shrug"
  | "laughing"
  | "wave"
  | "ready"
  | "callBall";

export interface Look {
  skin: string;
  hair: string;
  shoe: string;
  sole: string;
}

export const LOOKS: Record<AvatarId, Look> = {
  hooper: { skin: "#8d5524", hair: "#1b1b1b", shoe: "#ffffff", sole: "#e11d48" },
  baller: { skin: "#c68642", hair: "#3b2219", shoe: "#111111", sole: "#f59e0b" },
  captain: { skin: "#e0ac69", hair: "#6a4e42", shoe: "#f4f4f4", sole: "#2563eb" },
  rook: { skin: "#f1c27d", hair: "#b55239", shoe: "#22c55e", sole: "#ffffff" },
  vet: { skin: "#5c3a21", hair: "#9a9a9a", shoe: "#7c2d12", sole: "#fde68a" },
  sniper: { skin: "#ffdbac", hair: "#e8c35a", shoe: "#a855f7", sole: "#111111" },
  big: { skin: "#a0662f", hair: "#111111", shoe: "#ef4444", sole: "#111111" },
  spark: { skin: "#d49a6a", hair: "#2d1a5a", shoe: "#facc15", sole: "#1d4ed8" },
};

export const INK = "#1a1020";

export function shade(hex: string, k: number): string {
  const n = parseInt(hex.slice(1), 16);
  const f = (c: number) => Math.max(0, Math.min(255, Math.round(k < 0 ? c * (1 + k) : c + (255 - c) * k)));
  const r = f((n >> 16) & 255);
  const g = f((n >> 8) & 255);
  const b = f(n & 255);
  return `#${((1 << 24) | (r << 16) | (g << 8) | b).toString(16).slice(1)}`;
}

/** Readable ink for text on a given jersey color. */
export function inkOn(hex: string): string {
  const n = parseInt(hex.slice(1), 16);
  const l = 0.299 * ((n >> 16) & 255) + 0.587 * ((n >> 8) & 255) + 0.114 * (n & 255);
  return l > 150 ? INK : "#ffffff";
}

const DIGITS: Record<string, string[]> = {
  "0": ["111", "101", "101", "101", "111"],
  "1": ["010", "110", "010", "010", "111"],
  "2": ["111", "001", "111", "100", "111"],
  "3": ["111", "001", "011", "001", "111"],
  "4": ["101", "101", "111", "001", "001"],
  "5": ["111", "100", "111", "001", "111"],
  "6": ["111", "100", "111", "101", "111"],
  "7": ["111", "001", "010", "010", "010"],
  "8": ["111", "101", "111", "101", "111"],
  "9": ["111", "101", "111", "001", "111"],
};

type Ctx = CanvasRenderingContext2D;

export function px(c: Ctx, x: number, y: number, w: number, h: number, color: string) {
  c.fillStyle = color;
  c.fillRect(Math.round(x), Math.round(y), w, h);
}

export function drawNumber(c: Ctx, n: number, cx: number, y: number, color: string) {
  const s = String(n);
  const w = s.length * 4 - 1;
  let x = Math.round(cx - w / 2);
  for (const ch of s) {
    const g = DIGITS[ch];
    if (g) g.forEach((row, ry) => [...row].forEach((b, rx) => b === "1" && px(c, x + rx, y + ry, 1, 1, color)));
    x += 4;
  }
}

/** Thick pixel line (2 px) from a to b. */
function limb(c: Ctx, x0: number, y0: number, x1: number, y1: number, color: string, w = 2) {
  const steps = Math.max(1, Math.ceil(Math.max(Math.abs(x1 - x0), Math.abs(y1 - y0))));
  for (let i = 0; i <= steps; i++) {
    const t = i / steps;
    px(c, x0 + (x1 - x0) * t - w / 2 + 0.5, y0 + (y1 - y0) * t - w / 2 + 0.5, w, w, color);
  }
}

export interface PlayerSpec {
  avatar: AvatarId;
  jersey: string;
  number: number;
  pose: PoseName;
  expr: Expr;
  /** -1 left, 0 front, 1 right. Where the eyes and passes point. */
  facing: -1 | 0 | 1;
  /** 0..1 phase used by looping poses (walk, dribble, clap). */
  phase: number;
  /** Extra vertical offset in art pixels (jumps, crouch). Positive is up. */
  lift: number;
}

/**
 * Draws a player with feet centered at (0,0) on a context that the caller has translated. Returns
 * the right-hand position (art pixels, relative to feet) so the ball can sit in it.
 */
export function drawPlayer(c: Ctx, s: PlayerSpec): { hand: [number, number]; ballAtChest: boolean } {
  const look = LOOKS[s.avatar] ?? LOOKS.hooper;
  const jersey = s.jersey;
  const jDark = shade(jersey, -0.3);
  const jLight = shade(jersey, 0.25);
  const skin = look.skin;
  const skinDark = shade(skin, -0.22);
  const f = s.facing;
  const crouch = s.pose === "absorb" || s.pose === "windup" || s.pose === "behindWind" || s.pose === "receive" || s.pose === "ready" ? 1 : 0;
  const y0 = -s.lift + crouch; // feet baseline (0 = floor)
  const walk = s.pose === "walk" ? Math.sin(s.phase * Math.PI * 2) : 0;

  // Legs and sneakers.
  const lLeg = walk > 0 ? -1 : 0;
  const rLeg = walk < 0 ? -1 : 0;
  px(c, -4, y0 - 8 + lLeg, 3, 6, skin);
  px(c, 1, y0 - 8 + rLeg, 3, 6, skin);
  px(c, -4, y0 - 4 + lLeg, 3, 1, "#ffffff"); // socks
  px(c, 1, y0 - 4 + rLeg, 3, 1, "#ffffff");
  px(c, -6 + (f < 0 ? -1 : 0), y0 - 3 + lLeg, 5, 2, look.shoe);
  px(c, 1 + (f > 0 ? 1 : 0), y0 - 3 + rLeg, 5, 2, look.shoe);
  px(c, -6 + (f < 0 ? -1 : 0), y0 - 1 + lLeg, 5, 1, look.sole);
  px(c, 1 + (f > 0 ? 1 : 0), y0 - 1 + rLeg, 5, 1, look.sole);

  // Shorts (baggy) with side stripe.
  px(c, -6, y0 - 13, 12, 6, jDark);
  px(c, -6, y0 - 13, 1, 6, jLight);
  px(c, 5, y0 - 13, 1, 6, jLight);
  px(c, -1, y0 - 9, 2, 2, shade(jersey, -0.45));

  // Oversized jersey.
  const top = y0 - 23;
  px(c, -7, top, 14, 11, jersey);
  px(c, -7, top + 10, 14, 1, jDark);
  px(c, -3, top, 6, 2, skin); // neckline
  px(c, -2, top + 2, 4, 1, jLight);
  px(c, -7, top, 2, 4, jDark); // armholes
  px(c, 5, top, 2, 4, jDark);
  drawNumber(c, s.number, 0, top + 4, inkOn(jersey));

  // Arms: shoulders at (+-6, top+2).
  const shL: [number, number] = [-6, top + 2];
  const shR: [number, number] = [6, top + 2];
  let hl: [number, number] = [-8, top + 10];
  let hr: [number, number] = [8, top + 10];
  let ballAtChest = false;
  const dir = f === 0 ? 1 : f;
  switch (s.pose) {
    case "walk":
      hl = [-8 + walk, top + 10];
      hr = [8 - walk, top + 10];
      break;
    case "dribble": {
      const d = Math.sin(s.phase * Math.PI * 2);
      hr = [9, top + 10 + Math.round(d)];
      hl = [-6, top + 7];
      break;
    }
    case "hold":
    case "absorb":
      hl = [-3, top + 6];
      hr = [3, top + 6];
      ballAtChest = true;
      break;
    case "windup":
      hl = [-4, top + 4];
      hr = [4, top + 4];
      ballAtChest = true;
      break;
    case "release":
      hl = [dir * 9 - 2, top + 4];
      hr = [dir * 11, top + 4];
      break;
    case "bounceRelease":
      hl = [dir * 9 - 2, top + 9];
      hr = [dir * 11, top + 9];
      break;
    case "behindWind":
      hr = [-dir * 5, top + 11];
      hl = [dir * 6, top + 7];
      break;
    case "behindRelease":
      hr = [-dir * 9, top + 8];
      hl = [dir * 6, top + 7];
      break;
    case "noLook":
      hr = [dir * 12, top + 3];
      hl = [-dir * 6, top + 9];
      break;
    case "receive":
      hl = [dir * 6 - 3, top];
      hr = [dir * 6 + 3, top];
      break;
    case "timeout":
      hl = [-5, top - 9];
      hr = [5, top - 9];
      break;
    case "caught":
      hl = [-3, top + 7];
      hr = [3, top + 7];
      break;
    case "cheer":
      hl = [-9, top - 9];
      hr = [9, top - 9];
      break;
    case "wave":
      hl = [-8, top + 10];
      hr = [9 + Math.round(Math.sin(s.phase * Math.PI * 4) * 2), top - 8];
      break;
    case "clap": {
      const k = Math.abs(Math.sin(s.phase * Math.PI * 2)) > 0.5 ? 1 : 3;
      hl = [-k, top + 4];
      hr = [k, top + 4];
      break;
    }
    case "facepalm":
      hr = [2, top - 6];
      hl = [-8, top + 10];
      break;
    case "shrug":
      hl = [-10, top + 1];
      hr = [10, top + 1];
      break;
    case "ready": {
      // Athletic stance: hands out at the hips, palms ready, a little sway.
      const sway = Math.round(Math.sin(s.phase * Math.PI * 2));
      hl = [-9, top + 7 + sway];
      hr = [9, top + 7 - sway];
      break;
    }
    case "callBall": {
      // Next up: one hand high asking for it, the other ready.
      const k = Math.round(Math.sin(s.phase * Math.PI * 2) * 2);
      hr = [8 + k, top - 9];
      hl = [-8, top + 6];
      break;
    }
    case "laughing":
      hl = [-4, top + 8];
      hr = [4, top + 8];
      break;
  }
  const drawArm = (sh: [number, number], h: [number, number]) => {
    const mid: [number, number] = [sh[0] + (h[0] - sh[0]) * 0.3, sh[1] + (h[1] - sh[1]) * 0.3];
    limb(c, sh[0], sh[1], mid[0], mid[1], jersey, 3);
    limb(c, mid[0], mid[1], h[0], h[1], skin, 2);
    px(c, h[0] - 1, h[1] - 1, 3, 3, skin);
    px(c, h[0] - 1, h[1] + 1, 3, 1, skinDark);
  };
  // Behind-the-back: right arm goes behind the body, so draw it first next time; good enough to draw in order.
  drawArm(shL, hl);
  drawArm(shR, hr);

  // Head.
  const hy = top - 12; // head top
  const headLook = s.pose === "noLook" ? -dir : s.pose === "caught" ? 0 : f;
  const down = s.pose === "caught" ? 1 : 0;
  // Back hair (long styles) behind head.
  if (s.avatar === "sniper") {
    px(c, -7, hy + 2, 14, 10, look.hair);
    px(c, 6, hy + 5, 3, 7, look.hair);
  }
  if (s.avatar === "spark") {
    px(c, -9, hy - 4, 18, 10, look.hair);
    px(c, -8, hy - 6, 16, 2, look.hair);
    px(c, -6, hy - 7, 12, 1, look.hair);
  }
  px(c, -6, hy + 1, 12, 10, skin);
  px(c, -5, hy, 10, 12, skin);
  px(c, -7, hy + 5, 1, 3, skin); // ears
  px(c, 6, hy + 5, 1, 3, skin);
  px(c, -5, hy + 11, 10, 1, skinDark); // jaw shadow

  // Hair and headwear on top.
  switch (s.avatar) {
    case "hooper":
      px(c, -5, hy - 1, 10, 3, look.hair);
      px(c, -6, hy + 1, 12, 1, look.hair);
      px(c, -6, hy + 2, 12, 2, "#ffffff");
      break;
    case "baller":
      px(c, -6, hy - 1, 12, 4, look.hair);
      for (let x = -5; x <= 4; x += 2) px(c, x, hy - 1, 1, 4, shade(look.hair, 0.25));
      break;
    case "captain": {
      const cap = jersey;
      px(c, -6, hy - 2, 12, 4, cap);
      px(c, -5, hy - 3, 10, 1, cap);
      px(c, -6, hy + 1, 12, 1, shade(cap, -0.3));
      px(c, -1, hy - 3, 2, 1, "#ffffff");
      // Brim turned backwards: sticks out behind, opposite to facing.
      if (f !== 0) px(c, f > 0 ? -9 : 6, hy + 1, 3, 1, shade(cap, -0.3));
      break;
    }
    case "rook":
      px(c, -5, hy - 6, 10, 8, look.hair);
      px(c, -6, hy + 1, 12, 1, look.hair);
      px(c, -5, hy - 6, 10, 1, shade(look.hair, 0.2));
      break;
    case "vet":
      px(c, -6, hy + 2, 2, 4, look.hair);
      px(c, 4, hy + 2, 2, 4, look.hair);
      px(c, -5, hy + 8, 10, 4, look.hair);
      px(c, -3, hy + 12, 6, 1, look.hair);
      px(c, -2, hy + 1, 3, 1, shade(skin, 0.18)); // shine
      break;
    case "sniper":
      px(c, -6, hy - 1, 12, 4, look.hair);
      px(c, -6, hy + 2, 2, 4, look.hair);
      break;
    case "big":
      px(c, -5, hy, 10, 2, look.hair);
      px(c, -6, hy + 2, 12, 2, jersey);
      break;
    case "spark":
      px(c, -6, hy, 12, 2, look.hair);
      break;
  }

  // Face.
  const ex = headLook;
  const ey = hy + 5 + down;
  const eye = (x: number) => {
    switch (s.expr) {
      case "blink":
        px(c, x, ey + 1, 2, 1, INK);
        break;
      case "laugh":
      case "happy":
        if (s.expr === "laugh") {
          px(c, x, ey + 1, 2, 1, INK);
          px(c, x - 1 + (x < 0 ? 0 : 2), ey, 1, 1, INK);
        } else {
          px(c, x, ey, 2, 2, INK);
          px(c, x + 1, ey, 1, 1, "#ffffff");
        }
        break;
      case "shock":
        px(c, x, ey - 1, 2, 3, "#ffffff");
        px(c, x, ey, 2, 2, INK);
        break;
      default:
        px(c, x, ey, 2, 2, INK);
        px(c, x + 1, ey, 1, 1, "#ffffff");
    }
  };
  eye(-4 + ex);
  eye(2 + ex);
  // Brows.
  if (s.expr === "focus") {
    px(c, -4 + ex, ey - 2, 2, 1, INK);
    px(c, 2 + ex, ey - 2, 2, 1, INK);
    px(c, -3 + ex, ey - 1, 1, 1, INK);
    px(c, 2 + ex, ey - 1, 1, 1, INK);
  } else if (s.expr === "sad") {
    px(c, -4 + ex, ey - 1, 1, 1, INK);
    px(c, -3 + ex, ey - 2, 1, 1, INK);
    px(c, 3 + ex, ey - 1, 1, 1, INK);
    px(c, 2 + ex, ey - 2, 1, 1, INK);
  }
  // Blush.
  px(c, -5 + ex, ey + 3, 2, 1, "#ff8fa3");
  px(c, 3 + ex, ey + 3, 2, 1, "#ff8fa3");
  // Mouth.
  const my = ey + 4;
  const mx = ex;
  switch (s.expr) {
    case "happy":
      px(c, -2 + mx, my, 4, 1, INK);
      px(c, -3 + mx, my - 1, 1, 1, INK);
      px(c, 2 + mx, my - 1, 1, 1, INK);
      break;
    case "laugh":
      px(c, -2 + mx, my - 1, 4, 3, INK);
      px(c, -1 + mx, my + 1, 2, 1, "#ff6b81");
      break;
    case "shock":
      px(c, -1 + mx, my - 1, 2, 3, INK);
      break;
    case "sad":
      px(c, -2 + mx, my, 4, 1, INK);
      px(c, -3 + mx, my + 1, 1, 1, INK);
      px(c, 2 + mx, my + 1, 1, 1, INK);
      px(c, 5, hy + 3, 1, 2, "#7dd3fc"); // sweat drop
      break;
    case "focus":
      px(c, -1 + mx, my, 3, 1, INK);
      break;
    default:
      px(c, -1 + mx, my, 3, 1, INK);
  }

  return { hand: hr, ballAtChest };
}

const spriteCache = new Map<string, { a: HTMLCanvasElement; s: HTMLCanvasElement }>();

/**
 * Draws a player with a bold 1 px ink outline. The sprite is rendered to a small offscreen canvas,
 * then stamped four times as a silhouette before the color pass.
 */
export function stampPlayer(c: Ctx, x: number, y: number, spec: PlayerSpec): { hand: [number, number]; ballAtChest: boolean } {
  const W = 40;
  const H = 56;
  const key = "buf";
  let buf = spriteCache.get(key);
  if (!buf) {
    const a = document.createElement("canvas");
    a.width = W;
    a.height = H;
    const s = document.createElement("canvas");
    s.width = W;
    s.height = H;
    buf = { a, s };
    spriteCache.set(key, buf);
  }
  const ac = buf.a.getContext("2d")!;
  ac.clearRect(0, 0, W, H);
  ac.save();
  ac.translate(W / 2, H - 4);
  const r = drawPlayer(ac, spec);
  ac.restore();
  const sc = buf.s.getContext("2d")!;
  sc.globalCompositeOperation = "source-over";
  sc.clearRect(0, 0, W, H);
  sc.drawImage(buf.a, 0, 0);
  sc.globalCompositeOperation = "source-in";
  sc.fillStyle = INK;
  sc.fillRect(0, 0, W, H);
  const ox = Math.round(x - W / 2);
  const oy = Math.round(y - (H - 4));
  c.drawImage(buf.s, ox - 1, oy);
  c.drawImage(buf.s, ox + 1, oy);
  c.drawImage(buf.s, ox, oy - 1);
  c.drawImage(buf.s, ox, oy + 1);
  c.drawImage(buf.a, ox, oy);
  return r;
}

/** Basketball, 6 px across, with seams. */
export function drawBall(c: Ctx, x: number, y: number, flat = false) {
  const X = Math.round(x);
  const Y = Math.round(y);
  if (flat) {
    px(c, X - 6, Y - 2, 12, 3, "#b4541a");
    px(c, X - 5, Y - 3, 10, 1, "#d9752e");
    px(c, X - 6, Y + 1, 12, 1, INK);
    return;
  }
  // 11px ball: big enough to follow on a phone.
  const row = (r: number, dy: number) => Math.round(Math.sqrt(Math.max(0, r * r - dy * dy)));
  for (let dy = -5; dy <= 5; dy++) {
    const w = row(5.4, dy);
    px(c, X - w, Y + dy, w * 2 + 1, 1, INK);
  }
  for (let dy = -4; dy <= 4; dy++) {
    const w = row(4.4, dy);
    px(c, X - w, Y + dy, w * 2 + 1, 1, "#f07f2a");
  }
  px(c, X - 3, Y - 3, 3, 1, "#ffb06b");
  px(c, X - 4, Y - 2, 1, 2, "#ffb06b");
  px(c, X, Y - 4, 1, 9, "#7a3510");
  px(c, X - 4, Y, 9, 1, "#7a3510");
  px(c, X - 3, Y - 3, 1, 1, "#7a3510");
  px(c, X - 3, Y + 3, 1, 1, "#7a3510");
  px(c, X + 3, Y - 3, 1, 1, "#7a3510");
  px(c, X + 3, Y + 3, 1, 1, "#7a3510");
}
