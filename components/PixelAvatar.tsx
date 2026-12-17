"use client";
import { useEffect, useRef } from "react";
import { stampPlayer, type Expr, type PoseName } from "@/components/court/pixel/sprites";
import type { AvatarId } from "@/src/shared/protocol";

const CROPS = {
  // Canvas size in art pixels and where the feet sit, so only part of the body shows.
  head: { w: 20, h: 20, feet: 40 },
  bust: { w: 26, h: 34, feet: 48 },
  full: { w: 30, h: 50, feet: 48 },
} as const;

/** The same pixel hooper as on court, drawn as a small portrait for lists and pickers. */
export function PixelAvatar({
  avatar,
  jersey,
  number,
  crop = "bust",
  scale = 2,
  pose = "idle",
  expr = "happy",
  title,
}: {
  avatar: AvatarId;
  jersey: string;
  number: number;
  crop?: keyof typeof CROPS;
  scale?: number;
  pose?: PoseName;
  expr?: Expr;
  title?: string;
}) {
  const ref = useRef<HTMLCanvasElement>(null);
  const C = CROPS[crop];
  useEffect(() => {
    const c = ref.current?.getContext("2d");
    if (!c) return;
    c.clearRect(0, 0, C.w, C.h);
    stampPlayer(c, Math.round(C.w / 2), C.feet, { avatar, jersey, number, pose, expr, facing: 0, phase: 0.25, lift: 0 });
  }, [avatar, jersey, number, pose, expr, C]);
  return (
    <canvas
      ref={ref}
      width={C.w}
      height={C.h}
      className="pixel-avatar"
      role="img"
      aria-label={title ?? `${avatar} avatar`}
      style={{ width: C.w * scale, height: C.h * scale }}
    />
  );
}
