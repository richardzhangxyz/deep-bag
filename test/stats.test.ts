import { describe, expect, it, vi } from "vitest";
import { countryForZone, isVisitorId, Stats } from "../src/server/stats";

const cfg = { url: "https://db.test", apiKey: "pub", adminKey: "secret" };
const v = "0123456789abcdef0123456789abcdef";
const profile = { nickname: "Rich", jerseyColor: "#e4572e", jerseyNumber: 7, avatar: "hooper" as const };

describe("play stats", () => {
  it("maps browser time zones to countries", () => {
    expect(countryForZone("America/Vancouver")).toBe("CA");
    expect(countryForZone("America/New_York")).toBe("US");
    expect(countryForZone("Europe/London")).toBe("GB");
    expect(countryForZone("Asia/Kolkata")).toBe("IN");
    expect(countryForZone("Asia/Calcutta")).toBe("IN");
    expect(countryForZone("Nowhere/Land")).toBeNull();
  });

  it("only accepts ids shaped like ours", () => {
    expect(isVisitorId(v)).toBe(true);
    expect(isVisitorId("<script>")).toBe(false);
    expect(isVisitorId(undefined)).toBe(false);
  });

  it("does nothing until it is configured", async () => {
    const f = vi.fn();
    const s = new Stats({}, f);
    s.track("start", null, {});
    await s.flush();
    expect(f).not.toHaveBeenCalled();
  });

  it("still writes after a flush with nothing queued", async () => {
    const f = vi.fn(async () => new Response("1"));
    const s = new Stats(cfg, f);
    await s.flush();
    s.track("start", null, {});
    await s.flush();
    expect(f).toHaveBeenCalledTimes(1);
  });

  it("keeps events when a write fails and resends the same ids", async () => {
    const err = vi.spyOn(console, "error").mockImplementation(() => {});
    const f = vi.fn().mockResolvedValueOnce(new Response("no", { status: 500 })).mockImplementation(async () => new Response("1"));
    const s = new Stats(cfg, f);
    s.look(v, profile);
    s.look(v, profile);
    await s.flush();
    await s.flush();
    await s.flush();
    expect(f).toHaveBeenCalledTimes(2);
    const [a, b] = f.mock.calls.map((c) => JSON.parse(c[1].body).p_events);
    expect(a).toHaveLength(1);
    expect(b).toEqual(a);
    err.mockRestore();
  });
});
