"use client";
import { useEffect, useState } from "react";
import { norm } from "../src/data/normalize";

interface Entry {
  name: string;
  key: string;
  tokens: string[];
}

let cache: Promise<Entry[]> | null = null;

function loadNames(): Promise<Entry[]> {
  if (!cache) {
    cache = fetch("/api/names")
      .then((r) => r.json() as Promise<{ names: string[] }>)
      .then((d) => d.names.map((name) => { const key = norm(name); return { name, key, tokens: key.split(" ") }; }))
      .catch(() => {
        cache = null;
        return [];
      });
  }
  return cache;
}

/** Player directory for typeahead (loaded once per page). */
export function useDirectory(): Entry[] {
  const [list, setList] = useState<Entry[]>([]);
  useEffect(() => {
    let alive = true;
    void loadNames().then((l) => alive && setList(l));
    return () => {
      alive = false;
    };
  }, []);
  return list;
}

/**
 * Up to `limit` names that match what was typed, most prominent first. Every typed word must
 * start one of the name's words, so "thom" finds Klay Thompson and Isaiah Thomas, and
 * "jal w" finds Jalen Williams.
 */
export function matchNames(list: Entry[], typed: string, limit = 4, exclude?: Set<string>): string[] {
  const q = norm(typed);
  if (q.length < 2) return [];
  const qt = q.split(" ");
  const out: string[] = [];
  // A fully typed name still shows as an option, first in the list, so it can be tapped.
  const exact = list.find((e) => e.key === q && !exclude?.has(e.name));
  if (exact) out.push(exact.name);
  for (const e of list) {
    if (out.length >= limit) break;
    if (e === exact || exclude?.has(e.name)) continue;
    if (qt.every((t) => e.tokens.some((tok) => tok.startsWith(t)))) out.push(e.name);
  }
  return out;
}
