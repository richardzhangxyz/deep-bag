import type { RoomView } from "@/src/shared/protocol";

/** Who stands on court: match seats in pass order, or everyone seated in the lobby. */
export function courtSeats(view: RoomView): string[] {
  if (view.match && view.phase !== "lobby") return view.match.order;
  return view.people.filter((p) => p.seated && p.connected).map((p) => p.id);
}

/**
 * Loose semicircle opening toward the camera. Returns x/z in court units (z negative = away
 * from camera). Seat 0 is far left; passes travel left to right (clockwise from above).
 */
export function seatLayout(n: number): { x: number; z: number; angle: number }[] {
  const out: { x: number; z: number; angle: number }[] = [];
  const radius = n <= 3 ? 3.2 : n <= 5 ? 3.8 : 4.4;
  const spread = n <= 2 ? Math.PI * 0.55 : n <= 4 ? Math.PI * 0.8 : Math.PI * 0.95;
  for (let i = 0; i < n; i++) {
    const f = n === 1 ? 0.5 : i / (n - 1);
    const a = Math.PI / 2 + spread / 2 - f * spread; // left to right across the far arc
    out.push({ x: Math.cos(a) * radius, z: -Math.sin(a) * radius * 0.75 + 0.6, angle: a });
  }
  return out;
}
