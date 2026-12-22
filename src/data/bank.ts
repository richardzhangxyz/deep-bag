import { editDistance, nicknameVariants, norm, stripSuffix } from "./normalize";

export interface IndexPlayer {
  id: string;
  name: string;
  first: string;
  last: string;
  from: number;
  to: number;
  rsMin: number;
  allStar: number;
  prom: number;
  rec: boolean;
  aliases: string[];
  override?: string;
}

export interface IndexQuestion {
  id: string;
  family: string;
  prompt: string;
  definition: string;
  broad: boolean;
  intersection: boolean;
  singleTeam: boolean;
  /** playerId -> [points, evidence] */
  eligible: Record<string, [number, string]>;
  poolSize: number;
  recognizable: number;
  disabled?: string;
  notes?: string | null;
  /** Source data is known to be incomplete for this prompt, so a miss costs no points. */
  noPenalty?: boolean;
}

export interface DataIndex {
  meta: {
    version: string;
    firstSeason: number;
    lastSeason: number;
    coverageLabel: string;
    generatedAt: string;
    sources: { name: string; url: string; license: string; use: string }[];
    scoring: string;
  };
  players: IndexPlayer[];
  historicalNames: string[];
  questions: IndexQuestion[];
}

export type Resolution =
  | { kind: "match"; playerId: string }
  | { kind: "suggest"; playerId: string; name: string }
  | { kind: "ambiguous"; message: string }
  | { kind: "precoverage"; message: string }
  | { kind: "unknown"; message: string }
  | { kind: "empty" };

/**
 * Indexed player directory and question bank. All validation runs locally from the
 * versioned index (no network or AI calls).
 */
export class Bank {
  readonly meta: DataIndex["meta"];
  readonly players = new Map<string, IndexPlayer>();
  readonly questions = new Map<string, IndexQuestion>();
  private byFull = new Map<string, Set<string>>();
  private byFullNoSuffix = new Map<string, Set<string>>();
  private byLast = new Map<string, Set<string>>();
  private historicalFull = new Map<string, string>();
  private historicalLast = new Map<string, number>();
  private typoKeys: { key: string; id: string }[] = [];

  constructor(index: DataIndex) {
    this.meta = index.meta;
    for (const p of index.players) {
      this.players.set(p.id, p);
      const full = norm(p.name);
      this.add(this.byFull, full, p.id);
      this.add(this.byFullNoSuffix, stripSuffix(full), p.id);
      const last = stripSuffix(norm(p.last || p.name.split(" ").slice(1).join(" ")));
      if (last) this.add(this.byLast, last, p.id);
      this.typoKeys.push({ key: full, id: p.id });
      for (const a of p.aliases) {
        const an = norm(a);
        this.add(this.byFull, an, p.id);
        this.add(this.byFullNoSuffix, stripSuffix(an), p.id);
        if (an.includes(" ")) this.typoKeys.push({ key: an, id: p.id });
      }
    }
    for (const h of index.historicalNames) {
      const n = norm(h);
      this.historicalFull.set(n, h);
      this.historicalFull.set(stripSuffix(n), h);
      const parts = n.split(" ");
      if (parts.length > 1) {
        const last = stripSuffix(parts.slice(1).join(" "));
        this.historicalLast.set(last, (this.historicalLast.get(last) ?? 0) + 1);
        // also index final token for multi-word first names
        const tail = stripSuffix(parts[parts.length - 1]);
        if (tail !== last) this.historicalLast.set(tail, (this.historicalLast.get(tail) ?? 0) + 1);
      }
    }
    for (const q of index.questions) this.questions.set(q.id, q);
  }

  private add(map: Map<string, Set<string>>, key: string, id: string) {
    const set = map.get(key) ?? new Set<string>();
    set.add(id);
    map.set(key, set);
  }

  /**
   * Every covered player's name, most prominent first, for typeahead. This is the whole
   * directory, not any prompt's answers, so it gives nothing away.
   */
  directoryNames(): string[] {
    const seen = new Set<string>();
    return [...this.players.values()]
      .sort((a, b) => b.prom - a.prom)
      .map((p) => p.name)
      .filter((n) => (seen.has(n) ? false : (seen.add(n), true)));
  }

  player(id: string): IndexPlayer | undefined {
    return this.players.get(id);
  }

  /**
   * Resolve free text to a single player id, using the full directory (covered players plus
   * historical names) so the answer never reveals who qualifies for the current prompt.
   *
   * `prefer` is only used to break exact full-name duplicates (two different players with the
   * identical name); it never affects surname or typo handling.
   */
  resolve(text: string, prefer?: (id: string) => boolean): Resolution {
    const n = norm(text);
    if (!n) return { kind: "empty" };

    // 1) Exact full name or alias, then suffix-less, then nickname variants.
    const exact = this.lookupFull(n);
    if (exact.length === 1) return { kind: "match", playerId: exact[0] };
    if (exact.length > 1) return this.pickDuplicate(exact, prefer, text);

    // 2) Surname only, checked against the full directory (covered + historical names).
    const ns = stripSuffix(n);
    const coveredLast = this.byLast.get(ns)?.size ?? 0;
    const historicalLast = this.historicalLast.get(ns) ?? 0;
    if (coveredLast + historicalLast > 0 && (!n.includes(" ") || coveredLast > 0)) {
      if (coveredLast === 1 && historicalLast === 0) return { kind: "match", playerId: [...this.byLast.get(ns)!][0] };
      if (coveredLast === 0) {
        return {
          kind: "precoverage",
          message: `That name only matches players from before ${this.coverageStart()}. Deep Bag counts ${this.meta.coverageLabel}.`,
        };
      }
      return { kind: "ambiguous", message: "More than one player has that surname. Try a first name too." };
    }

    // 3) Historical (pre-coverage) full name.
    const hist = this.historicalFull.get(n) ?? this.historicalFull.get(ns);
    if (hist) {
      return {
        kind: "precoverage",
        message: `${hist} played before Deep Bag's coverage. We count ${this.meta.coverageLabel}.`,
      };
    }

    // 4) Narrow typo confirmation: unique closest name within a small edit distance.
    const suggestion = this.closest(n);
    if (suggestion) return { kind: "suggest", playerId: suggestion, name: this.players.get(suggestion)!.name };

    return { kind: "unknown", message: "We don't know that player. Check the spelling." };
  }

  private coverageStart() {
    return `${this.meta.firstSeason - 1}–${String(this.meta.firstSeason).slice(-2)}`;
  }

  private lookupFull(n: string): string[] {
    const hit = this.byFull.get(n) ?? this.byFullNoSuffix.get(n) ?? this.byFullNoSuffix.get(stripSuffix(n));
    if (hit) return [...hit];
    for (const v of nicknameVariants(n)) {
      const h = this.byFull.get(v) ?? this.byFullNoSuffix.get(stripSuffix(v));
      if (h) return [...h];
    }
    return [];
  }

  private pickDuplicate(ids: string[], prefer: ((id: string) => boolean) | undefined, text: string): Resolution {
    // Exact-suffix preference: "Gary Payton" means Gary Payton, not Gary Payton II.
    const n = norm(text);
    const exactName = ids.filter((id) => norm(this.players.get(id)!.name) === n);
    if (exactName.length === 1) return { kind: "match", playerId: exactName[0] };
    const pool = exactName.length ? exactName : ids;
    if (prefer) {
      const preferred = pool.filter(prefer);
      if (preferred.length >= 1) {
        preferred.sort((a, b) => this.players.get(b)!.prom - this.players.get(a)!.prom);
        return { kind: "match", playerId: preferred[0] };
      }
    }
    pool.sort((a, b) => this.players.get(b)!.prom - this.players.get(a)!.prom);
    return { kind: "match", playerId: pool[0] };
  }

  private closest(n: string): string | null {
    if (n.length < 5) return null;
    const cap = n.length >= 12 ? 2 : 1;
    let best = cap + 1;
    let bestIds = new Set<string>();
    for (const { key, id } of this.typoKeys) {
      if (Math.abs(key.length - n.length) > cap) continue;
      const d = editDistance(n, key, cap);
      if (d < best) {
        best = d;
        bestIds = new Set([id]);
      } else if (d === best) {
        bestIds.add(id);
      }
    }
    return best <= cap && bestIds.size === 1 ? [...bestIds][0] : null;
  }
}
