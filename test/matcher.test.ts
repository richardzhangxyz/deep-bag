import { describe, expect, it } from "vitest";
import { Bank } from "../src/data/bank";
import { norm } from "../src/data/normalize";
import { miniIndex } from "./fixtures/miniIndex";

const bank = new Bank(miniIndex);
const id = (text: string) => {
  const r = bank.resolve(text);
  return r.kind === "match" ? r.playerId : r.kind;
};

describe("name normalization", () => {
  it("strips accents, punctuation and spacing", () => {
    expect(norm("  Nikola   Jokić ")).toBe("nikola jokic");
    expect(norm("P. J. Tucker")).toBe("pj tucker");
    expect(norm("P.J. Tucker")).toBe("pj tucker");
    expect(norm("Shaquille O'Neal")).toBe("shaquille oneal");
  });
});

describe("answer resolution", () => {
  it("accepts accents, nicknames and aliases", () => {
    expect(id("nikola jokic")).toBe("jokic");
    expect(id("Steph Curry")).toBe("curry");
    expect(id("Steve Curry")).toBe("curry"); // nickname group
    expect(id("Rip Hamilton")).toBe("rip");
    expect(id("KD")).toBe("durant");
    expect(id("pj tucker")).toBe("pjt");
  });

  it("accepts unique surnames and rejects ambiguous ones against the full directory", () => {
    expect(id("Bosh")).toBe("bosh");
    expect(id("Curry")).toBe("curry");
    expect(bank.resolve("Johnson")).toMatchObject({ kind: "ambiguous", message: expect.stringContaining("first name") });
    // Thornton has two covered players.
    expect(bank.resolve("Thornton").kind).toBe("ambiguous");
  });

  it("treats a surname that also belongs to a historical player as ambiguous", () => {
    // "Russell" only exists historically -> precoverage message, never a silent reject.
    expect(bank.resolve("Russell").kind).toBe("precoverage");
    expect(bank.resolve("Larry Bird").kind).toBe("precoverage");
  });

  it("prefers the exact suffix", () => {
    expect(id("Gary Payton")).toBe("gp");
    expect(id("Gary Payton II")).toBe("gp2");
  });

  it("breaks exact duplicate names with the caller's preference only", () => {
    const r = bank.resolve("Marcus Thornton", (pid) => pid === "mt2");
    expect(r).toEqual({ kind: "match", playerId: "mt2" });
  });

  it("offers a narrow typo suggestion", () => {
    expect(bank.resolve("Giannis Antetokounmo")).toMatchObject({ kind: "suggest", playerId: "giannis" });
    expect(bank.resolve("Zzzz Qqqq").kind).toBe("unknown");
  });
});
