"use client";
import { stampPlayer } from "@/components/court/pixel/sprites";
import type { PersonView, RoomView } from "@/src/shared/protocol";

const W = 1080;
const H = 1350;
const BG = "#15112a";
const PANEL = "#221b3d";
const LINE = "#3d3266";
const TEXT = "#fff8ec";
const MUTED = "#b9add8";
const GOLD = "#ffd166";
const GREEN = "#4ade80";

function pixelFont(): string {
  const v = getComputedStyle(document.documentElement).getPropertyValue("--font-pixel").trim();
  return v || "monospace";
}

function fit(c: CanvasRenderingContext2D, text: string, max: number): string {
  if (c.measureText(text).width <= max) return text;
  let t = text;
  while (t.length > 1 && c.measureText(t + "…").width > max) t = t.slice(0, -1);
  return t + "…";
}

/**
 * A keepsake image of the final standings: the court as it looked at the buzzer, the Deepest Bag
 * winner, every player's total and best pick. Drawn locally, nothing is uploaded.
 */
export async function renderShareCard(view: RoomView, people: Map<string, PersonView>): Promise<Blob | null> {
  const m = view.match;
  if (!m?.standings) return null;
  await document.fonts?.ready;
  const cv = document.createElement("canvas");
  cv.width = W;
  cv.height = H;
  const c = cv.getContext("2d")!;
  const px = pixelFont();
  const body = getComputedStyle(document.body).fontFamily || "system-ui";
  c.fillStyle = BG;
  c.fillRect(0, 0, W, H);

  // Court snapshot.
  const court = document.querySelector<HTMLCanvasElement>(".stage canvas");
  const courtH = 520;
  c.fillStyle = "#0b0716";
  c.fillRect(40, 40, W - 80, courtH);
  if (court && court.width && court.height) {
    c.imageSmoothingEnabled = false;
    // Show the whole court (and everyone on it), centered on the dark frame.
    const s = Math.min((W - 80) / court.width, courtH / court.height);
    const dw = court.width * s;
    const dh = court.height * s;
    c.save();
    c.beginPath();
    c.rect(40, 40, W - 80, courtH);
    c.clip();
    c.drawImage(court, 40 + (W - 80 - dw) / 2, 40 + (courtH - dh) / 2, dw, dh);
    c.restore();
  }
  c.strokeStyle = LINE;
  c.lineWidth = 6;
  c.strokeRect(40, 40, W - 80, courtH);

  // Title.
  let y = 40 + courtH + 70;
  c.fillStyle = GOLD;
  c.font = `700 56px ${px}`;
  c.textAlign = "left";
  c.fillText("DEEP BAG", 48, y);
  c.fillStyle = MUTED;
  c.font = `28px ${body}`;
  c.textAlign = "right";
  c.fillText(`Room ${view.code} · ${new Date().toLocaleDateString(undefined, { month: "short", day: "numeric", year: "numeric" })}`, W - 48, y - 6);

  // Winner.
  const win = m.awards?.deepestBag ?? [];
  y += 40;
  c.fillStyle = PANEL;
  c.fillRect(40, y, W - 80, 150);
  c.strokeStyle = GOLD;
  c.lineWidth = 4;
  c.strokeRect(40, y, W - 80, 150);
  const wp = people.get(win[0]);
  if (wp) {
    const a = document.createElement("canvas");
    a.width = 30;
    a.height = 52;
    const ac = a.getContext("2d")!;
    stampPlayer(ac, 15, 50, { avatar: wp.avatar, jersey: wp.jerseyColor, number: wp.jerseyNumber, pose: "cheer", expr: "happy", facing: 0, phase: 0, lift: 0 });
    c.imageSmoothingEnabled = false;
    c.drawImage(a, 64, y + 8, 78, 135);
  }
  c.textAlign = "left";
  c.fillStyle = MUTED;
  c.font = `24px ${px}`;
  c.fillText(win.length > 1 ? "DEEPEST BAG (TIE)" : "DEEPEST BAG", 170, y + 50);
  c.fillStyle = TEXT;
  c.font = `700 52px ${px}`;
  const winTotal = m.standings.find((s) => s.seat === win[0])?.total ?? 0;
  c.fillText(fit(c, win.map((s) => people.get(s)?.nickname ?? "?").join(" & "), W - 420), 170, y + 112);
  c.fillStyle = GREEN;
  c.textAlign = "right";
  c.fillText(`${winTotal} PTS`, W - 70, y + 112);

  // Standings.
  y += 180;
  const rows = m.standings.slice(0, 8);
  const rowH = Math.min(62, (H - 120 - y) / Math.max(1, rows.length));
  for (const s of rows) {
    const p = people.get(s.seat);
    const best = m.awards?.bestBySeat[s.seat];
    c.fillStyle = s.winner ? "#3a2f1a" : PANEL;
    c.fillRect(40, y, W - 80, rowH - 8);
    c.textAlign = "left";
    c.fillStyle = MUTED;
    c.font = `28px ${px}`;
    c.fillText(String(s.rank), 62, y + rowH / 2 + 4);
    c.fillStyle = TEXT;
    c.font = `700 32px ${body}`;
    c.fillText(fit(c, p?.nickname ?? "?", 240), 110, y + rowH / 2 + 5);
    c.fillStyle = MUTED;
    c.font = `24px ${body}`;
    c.fillText(fit(c, best ? `best: ${best.name} (${best.points})` : `${s.filled}/5 filled`, 480), 370, y + rowH / 2 + 4);
    c.textAlign = "right";
    c.fillStyle = GREEN;
    c.font = `700 32px ${px}`;
    c.fillText(String(s.total), W - 66, y + rowH / 2 + 6);
    y += rowH;
  }

  // Pull of the game + footer.
  const pull = m.awards?.pullOfTheGame;
  c.textAlign = "left";
  c.fillStyle = GOLD;
  c.font = `24px ${px}`;
  if (pull) c.fillText(fit(c, `PULL OF THE GAME: ${pull.pick.name} (${pull.pick.points}) · ${people.get(pull.seat)?.nickname ?? ""}`, W - 96), 48, H - 72);
  c.fillStyle = MUTED;
  c.font = `22px ${body}`;
  c.fillText("deep-bag.onrender.com", 48, H - 32);
  return new Promise((res) => cv.toBlob((b) => res(b), "image/png"));
}

/** Save the keepsake: the share sheet on phones that support files, otherwise a download. */
export async function saveShareCard(view: RoomView, people: Map<string, PersonView>): Promise<"shared" | "saved" | "failed"> {
  const blob = await renderShareCard(view, people);
  if (!blob) return "failed";
  const name = `deep-bag-${view.code}-${new Date().toISOString().slice(0, 10)}.png`;
  const file = new File([blob], name, { type: "image/png" });
  const nav = navigator as Navigator & { canShare?: (d: { files: File[] }) => boolean };
  if (nav.canShare?.({ files: [file] }) && /Mobi|Android|iPhone|iPad/i.test(navigator.userAgent)) {
    try {
      await navigator.share({ files: [file], title: "Deep Bag" });
      return "shared";
    } catch {
      /* fall back to a download */
    }
  }
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = name;
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 2000);
  return "saved";
}
