"use client";
import { useEffect, useState } from "react";

/** Re-render on an interval and return the server-time estimate. */
export function useNow(now: () => number, everyMs = 100): number {
  const [t, setT] = useState(() => now());
  useEffect(() => {
    const id = setInterval(() => setT(now()), everyMs);
    return () => clearInterval(id);
  }, [now, everyMs]);
  return t;
}

export function heatLevel(hotStartedAt: number | null, t: number): number {
  if (!hotStartedAt) return 0;
  const s = (t - hotStartedAt) / 1000;
  if (s < 8) return 1;
  if (s < 18) return 2;
  if (s < 28) return 3;
  if (s < 38) return 4;
  return 5;
}

export const HEAT_LABEL = ["", "Warm", "Hot", "Hotter", "Scorching", "On fire"];
