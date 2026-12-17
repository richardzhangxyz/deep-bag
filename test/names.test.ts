import { describe, expect, it } from "vitest";
import { matchNames } from "../lib/names";
import { norm } from "../src/data/normalize";
import { loadBank } from "../src/data/loadIndex";

const bank = loadBank();
const list = bank.directoryNames().map((name) => ({ name, key: norm(name), tokens: norm(name).split(" ") }));

describe("typeahead", () => {
  it("serves the whole covered directory once, most prominent first", () => {
    const names = bank.directoryNames();
    expect(new Set(names).size).toBe(names.length);
    expect(names.length).toBeGreaterThan(2500);
    expect(names.slice(0, 50)).toContain("LeBron James");
  });
  it("matches any word of the name, famous first", () => {
    expect(matchNames(list, "thom")).toContain("Klay Thompson");
    expect(matchNames(list, "jal w")[0]).toMatch(/^Jal\w* W/);
    expect(matchNames(list, "donč")).toContain("Luka Doncic"); // accents ignored
    expect(matchNames(list, "l")).toEqual([]);
  });
  it("leaves out names already used", () => {
    expect(matchNames(list, "lebron", 4, new Set(["LeBron James"]))).not.toContain("LeBron James");
  });
});
