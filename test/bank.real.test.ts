import { existsSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { indexPath, loadBank } from "../src/data/loadIndex";
import { runSpotChecks } from "../src/data/audit";
import { dealDeck, playable } from "../src/data/deck";

const has = existsSync(indexPath());

describe.runIf(has)("live data index", () => {
  const bank = has ? loadBank() : (null as never);

  it("passes every factual spot check", () => {
    expect(runSpotChecks(bank)).toEqual([]);
  });

  it("has 30+ playable prompts across 6+ families for every room size", () => {
    for (let n = 2; n <= 8; n++) {
      const qs = [...bank.questions.values()].filter((q) => playable(q, n));
      expect(qs.length).toBeGreaterThanOrEqual(30);
      expect(new Set(qs.map((q) => q.family)).size).toBeGreaterThanOrEqual(6);
    }
  });

  it("deals varied decks that fit the room", () => {
    let seed = 42;
    const rng = () => ((seed = (seed * 16807) % 2147483647) / 2147483647);
    for (let n = 2; n <= 8; n++) {
      const used = new Set<string>();
      const seen = new Set<string>();
      for (let i = 0; i < 6; i++) {
        const deck = dealDeck(bank, { roomSize: n, rng, used });
        expect(deck.length).toBe(5);
        expect(new Set(deck.map((q) => q.family)).size).toBe(5);
        expect(deck.filter((q) => !q.intersection).length).toBeGreaterThanOrEqual(3);
        const x = deck.filter((q) => q.intersection).length;
        expect(x).toBeGreaterThanOrEqual(1);
        expect(x).toBeLessThanOrEqual(2);
        for (const q of deck) {
          expect(q.poolSize).toBeGreaterThanOrEqual(Math.max(18, 4 * n));
          expect(q.recognizable).toBeGreaterThanOrEqual(2 * n);
          expect(q.singleTeam).toBe(false);
        }
        // No repeats across rematches until the bank cycles (6 decks x 5 = 30 < bank size).
        if (i < 4) for (const q of deck) {
          expect(seen.has(q.id)).toBe(false);
          seen.add(q.id);
        }
      }
    }
  });

  it("resolves real names with accents, nicknames and ambiguity", () => {
    const id = (t: string) => {
      const r = bank.resolve(t);
      return r.kind === "match" ? bank.player(r.playerId)!.name : r.kind;
    };
    expect(id("Luka Dončić")).toBe("Luka Doncic");
    expect(id("nikola jokic")).toBe("Nikola Jokic");
    expect(id("Shaq")).toBe("Shaquille O'Neal");
    expect(id("Steph Curry")).toBe("Stephen Curry");
    expect(id("Rip Hamilton")).toBe("Richard Hamilton");
    expect(id("Wembanyama")).toBe("Victor Wembanyama");
    expect(id("Johnson")).toBe("ambiguous");
    expect(id("Curry")).toBe("ambiguous");
    expect(id("Kareem Abdul-Jabbar")).toBe("precoverage");
    expect(id("Bill Russell")).toBe("precoverage");
    expect(id("Lebron Jmaes")).toBe("suggest");
  });
});
