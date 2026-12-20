"use client";
import { useCallback, useEffect, useState } from "react";

/** Learn-mode progress, kept on this device only. */
export interface LearnProgress {
  /** Lesson id -> best quiz score (0..1). */
  done: Record<string, number>;
  /** Question id -> times missed (drives review). */
  missed: Record<string, number>;
  /** Question id -> times answered right. */
  right: Record<string, number>;
  xp: number;
  /** Days (YYYY-MM-DD) with any learning, for the streak. */
  days: string[];
}

const KEY = "deepbag.learn.v1";
const empty = (): LearnProgress => ({ done: {}, missed: {}, right: {}, xp: 0, days: [] });

export function loadLearn(): LearnProgress {
  try {
    const raw = localStorage.getItem(KEY);
    return raw ? { ...empty(), ...JSON.parse(raw) } : empty();
  } catch {
    return empty();
  }
}

function save(p: LearnProgress) {
  try {
    localStorage.setItem(KEY, JSON.stringify(p));
  } catch {}
}

const today = () => new Date().toISOString().slice(0, 10);

export function streak(days: string[]): number {
  const set = new Set(days);
  let n = 0;
  const d = new Date();
  if (!set.has(d.toISOString().slice(0, 10))) d.setDate(d.getDate() - 1);
  while (set.has(d.toISOString().slice(0, 10))) {
    n++;
    d.setDate(d.getDate() - 1);
  }
  return n;
}

export const LEVELS = [
  { xp: 0, name: "Rookie" },
  { xp: 60, name: "Bench spark" },
  { xp: 150, name: "Starter" },
  { xp: 300, name: "All-Star" },
  { xp: 500, name: "MVP" },
  { xp: 800, name: "Hall of Famer" },
];

export function levelFor(xp: number) {
  let i = 0;
  while (i + 1 < LEVELS.length && xp >= LEVELS[i + 1].xp) i++;
  const next = LEVELS[i + 1];
  return { name: LEVELS[i].name, next: next?.name ?? null, toNext: next ? next.xp - xp : 0, pct: next ? (xp - LEVELS[i].xp) / (next.xp - LEVELS[i].xp) : 1 };
}

export function useLearn() {
  const [p, setP] = useState<LearnProgress | null>(null);
  useEffect(() => setP(loadLearn()), []);
  const update = useCallback((fn: (p: LearnProgress) => void) => {
    setP((cur) => {
      const next = structuredClone(cur ?? loadLearn());
      fn(next);
      const d = today();
      if (!next.days.includes(d)) next.days = [...next.days.slice(-60), d];
      save(next);
      return next;
    });
  }, []);
  const answer = useCallback(
    (qid: string, correct: boolean) =>
      update((n) => {
        if (correct) {
          n.right[qid] = (n.right[qid] ?? 0) + 1;
          n.xp += 10;
          if (n.missed[qid]) n.missed[qid] = Math.max(0, n.missed[qid] - 1);
        } else n.missed[qid] = (n.missed[qid] ?? 0) + 1;
      }),
    [update],
  );
  const finishLesson = useCallback(
    (lessonId: string, score: number) =>
      update((n) => {
        const first = !(lessonId in n.done);
        n.done[lessonId] = Math.max(n.done[lessonId] ?? 0, score);
        if (first) n.xp += 20;
      }),
    [update],
  );
  const reset = useCallback(() => {
    save(empty());
    setP(empty());
  }, []);
  return { p, answer, finishLesson, reset };
}
