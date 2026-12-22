import { describe, expect, it } from "vitest";
import { pickShot, roundWinners } from "../components/court/shots";
import type { RoundView } from "../src/shared/protocol";

const pick = (points: number) => ({ playerId: String(points), name: `P${points}`, points, evidence: "", pass: "chest" }) as never;

describe("round winners", () => {
  it("returns every seat tied for the best banked pick", () => {
    const r = { live: { a: pick(40), b: pick(40), c: pick(12) }, out: [], caught: null } as unknown as RoundView;
    expect(roundWinners(r, ["a", "b", "c"])).toEqual(["a", "b"]);
  });
  it("ignores caught and out seats", () => {
    const r = { live: { a: pick(90), b: pick(40), c: pick(70) }, out: ["c"], caught: "a" } as unknown as RoundView;
    expect(roundWinners(r, ["a", "b", "c"])).toEqual(["b"]);
  });
  it("picks a stable move that fits the pick's depth", () => {
    expect(pickShot(2, "x", 90)).toBe(pickShot(2, "x", 90));
    expect(["dunk", "windmill", "alley", "logo"]).toContain(pickShot(1, "y", 88));
    expect(["layup", "bank", "floater", "three"]).toContain(pickShot(1, "y", 10));
  });
});
