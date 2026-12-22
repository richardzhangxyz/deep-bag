import { describe, expect, it } from "vitest";
import { Bank } from "../src/data/bank";
import { Room, type Clock } from "../src/server/room";
import { memoryLog } from "../src/server/log";
import type { RoomEvent, RoomView } from "../src/shared/protocol";
import { miniIndex } from "./fixtures/miniIndex";

/** Fake clock with manually fired timers. */
function fakeClock() {
  let t = 1_000_000;
  let timer: { at: number; fn: () => void } | null = null;
  const clock: Clock = {
    now: () => t,
    setTimer(at, fn) {
      const entry = { at, fn };
      timer = entry;
      return () => {
        if (timer === entry) timer = null;
      };
    },
  };
  return {
    clock,
    set: (v: number) => (t = v),
    get: () => t,
    /** Advance time, firing due timers in order. */
    run(ms: number) {
      const end = t + ms;
      for (let i = 0; i < 1000; i++) {
        if (!timer || timer.at > end) break;
        const due: { at: number; fn: () => void } = timer;
        timer = null;
        t = Math.max(t, due.at);
        due.fn();
      }
      t = end;
    },
  };
}

// Bigger fixture bank so dealDeck works: duplicate questions across families.
const index = structuredClone(miniIndex);
for (const fam of ["Teammates", "Draft stories", "Season milestones", "Honors 2", "Roots"]) {
  index.questions.push({ ...structuredClone(index.questions[2]), id: `x_${fam}`, family: fam });
}
index.questions.push({ ...structuredClone(index.questions[2]), id: "x_inter", family: "Intersections 2", intersection: true, broad: false });
const bank = new Bank(index);

function setup() {
  const fc = fakeClock();
  const snaps = new Map<string, RoomView>();
  const events: RoomEvent[] = [];
  const log = memoryLog();
  const room = new Room("TEST", bank, { snapshot: (id, v) => snaps.set(id, v), event: (e) => events.push(e) }, fc.clock, () => 0.5, log, { firstPromptPreviewMs: 3000, recapRevealMs: 2500 });
  return { fc, snaps, events, room, log };
}

const prof = (nickname: string) => ({ nickname, jerseyColor: "#e4572e", jerseyNumber: 7, avatar: "hooper" as const });

describe("room", () => {
  it("restores the same seat with a reconnect token", () => {
    const { room } = setup();
    const a = room.join(prof("Richard"));
    room.join(prof("Maya"));
    room.disconnect(a.personId!);
    const again = room.join(prof("Whoever"), a.token);
    expect(again.personId).toBe(a.personId);
    expect(room.people.size).toBe(2);
  });

  it("transfers hosting when the host leaves", () => {
    const { room } = setup();
    const a = room.join(prof("Richard"));
    const b = room.join(prof("Maya"));
    expect(room.hostId).toBe(a.personId);
    room.disconnect(a.personId!);
    expect(room.hostId).toBe(b.personId);
  });

  it("only the host starts; arrivals mid-match watch and cannot submit", () => {
    const { room, fc } = setup();
    const a = room.join(prof("Richard"));
    const b = room.join(prof("Maya"));
    expect(room.startMatch(b.personId!).ok).toBe(false);
    expect(room.startMatch(a.personId!).ok).toBe(true);
    const c = room.join(prof("Jay"));
    expect(room.people.get(c.personId!)!.seated).toBe(false);
    fc.run(3001);
    const v = room.view(c.personId!);
    expect(v.match!.order).not.toContain(c.personId);
    const ack = room.submit(c.personId!, v.match!.round.turnId, "1", "Curry");
    expect(ack.ok).toBe(false);
  });

  it("hides the hot-ball deadline and substitutes names in rejections", () => {
    const { room, fc } = setup();
    const a = room.join(prof("Richard"));
    const b = room.join(prof("Maya"));
    room.startMatch(a.personId!);
    fc.run(3001);
    let v = room.view(a.personId!);
    const first = v.match!.round.holder!;
    const second = first === a.personId ? b.personId! : a.personId!;
    expect(v.match!.round.openingDeadline).not.toBeNull();
    expect(room.submit(first, v.match!.round.turnId, "r1", "Stephen Curry").ok).toBe(true);
    fc.run(700);
    v = room.view(a.personId!);
    const rej = room.submit(second, v.match!.round.turnId, "r2", "Steph Curry");
    expect(rej.ok).toBe(false);
    expect(rej.message).toMatch(/Already taken by (Richard|Maya)/);
    expect(room.submit(second, v.match!.round.turnId, "r3", "LeBron James").ok).toBe(true);
    fc.run(700);
    v = room.view(a.personId!);
    expect(v.match!.round.stage).toBe("hot");
    expect(v.match!.round.openingDeadline).toBeNull();
    expect(JSON.stringify(v)).not.toContain("hotDeadline");
    expect(JSON.stringify(v)).not.toContain("eligible");
  });

  it("pauses when one person is left, then ends with no winner after 20s", () => {
    const { room, fc, log } = setup();
    const a = room.join(prof("Richard"));
    const b = room.join(prof("Maya"));
    room.startMatch(a.personId!);
    fc.run(3001);
    room.disconnect(b.personId!);
    expect(room.view(a.personId!).match!.paused).toBe(true);
    fc.run(19000);
    expect(room.match!.phase).not.toBe("results");
    fc.run(2000);
    expect(room.match!.phase).toBe("results");
    expect(room.match!.abandoned).toBe(true);
    expect(room.view(a.personId!).match!.awards!.deepestBag).toEqual([]);
    expect(room.people.get(a.personId!)!.wins).toBe(0);
    expect(log.entries.some((e) => e.type === "match_abandoned")).toBe(true);
  });

  it("resumes if the friend reconnects within the grace period", () => {
    const { room, fc } = setup();
    const a = room.join(prof("Richard"));
    const b = room.join(prof("Maya"));
    room.startMatch(a.personId!);
    fc.run(3001);
    room.disconnect(b.personId!);
    fc.run(5000);
    room.join(prof("Maya"), b.token);
    expect(room.view(a.personId!).match!.paused).toBe(false);
  });

  it("plays a full match, logs fairness metrics and runs it back with session wins", () => {
    const { room, fc, log, events } = setup();
    const a = room.join(prof("Richard"));
    const b = room.join(prof("Maya"));
    room.startMatch(a.personId!);
    let req = 0;
    for (let round = 0; round < 5; round++) {
      fc.run(3001);
      const v = room.view(a.personId!);
      const holder = v.match!.round.holder!;
      // holder makes a pass, then the other seat times out in the opening lap
      const used = new Set(Object.values(v.match!.lineups).flat().map((s) => s.pick?.playerId));
      const name = miniIndex.players.find((p) => !used.has(p.id) && !p.name.includes("Thornton") && !p.name.includes("Payton"))!.name;
      expect(room.submit(holder, v.match!.round.turnId, `q${req++}`, name).ok).toBe(true);
      fc.run(15000); // opening timeout for the other seat -> round closes (fewer than 2 survivors)
      fc.run(9000); // recap
    }
    expect(room.match!.phase).toBe("results");
    const winners = room.view(a.personId!).match!.standings!.filter((s) => s.winner).map((s) => s.seat);
    expect(winners.length).toBeGreaterThan(0);
    expect(log.entries.filter((e) => e.type === "round_end").length).toBe(5);
    const roundEnd = log.entries.find((e) => e.type === "round_end")!;
    expect(roundEnd).toHaveProperty("turnsBySeatPosition");
    expect(roundEnd).toHaveProperty("pointsBySeatPosition");
    // Run it back: both ready -> new match, same group, wins kept.
    room.setReady(a.personId!, true);
    room.setReady(b.personId!, true);
    expect(room.match!.phase).toBe("preview");
    const wins = [...room.people.values()].reduce((x, p) => x + p.wins, 0);
    expect(wins).toBe(winners.length);
    // No repeated prompts in the rematch while the bank has fresh ones.
    expect(events.filter((e) => e.kind === "matchStart").length).toBe(2);
  });

  it("practice bots join, answer on their own and finish a match with a solo human", () => {
    const { room, fc, events } = setup();
    const a = room.join(prof("Richard"));
    const b = room.join(prof("Maya"));
    expect(room.addBot(b.personId!).ok).toBe(false); // host only
    expect(room.addBot(a.personId!).ok).toBe(true);
    expect(room.addBot(a.personId!).ok).toBe(true);
    room.disconnect(b.personId!);
    const v0 = room.view(a.personId!);
    const bots = v0.people.filter((p) => p.bot);
    expect(bots.length).toBe(2);
    expect(v0.hostId).toBe(a.personId); // bots never become host
    expect(room.startMatch(a.personId!).ok).toBe(true);
    expect(room.addBot(a.personId!).ok).toBe(false); // not mid-game
    // The human never answers; bots carry every round to the end.
    for (let i = 0; i < 400 && room.match!.phase !== "results"; i++) fc.run(2000);
    expect(room.match!.phase).toBe("results");
    const passesByBots = events.filter((e) => e.kind === "pass" && bots.some((x) => x.id === e.from)).length;
    expect(passesByBots).toBeGreaterThan(3);
    // Bots are ready for a rematch, so the human's tap runs it back.
    room.setReady(a.personId!, true);
    expect(room.match!.phase).toBe("preview");
    expect(room.removeBot(a.personId!, bots[0].id).ok).toBe(false); // not mid-game
  });

  it("abandons a bot game when the last human leaves", () => {
    const { room, fc } = setup();
    const a = room.join(prof("Richard"));
    room.addBot(a.personId!);
    room.addBot(a.personId!);
    room.startMatch(a.personId!);
    fc.run(4000);
    room.disconnect(a.personId!);
    for (let i = 0; i < 30 && room.match!.phase !== "results"; i++) fc.run(2000);
    expect(room.match!.abandoned).toBe(true);
    expect(room.isIdle(fc.get() + 10 * 60_000, 60_000)).toBe(true);
  });

  it("skipping the recap starts the next round once every player has skipped", () => {
    const { room, fc } = setup();
    const a = room.join(prof("Richard"));
    const b = room.join(prof("Maya"));
    room.startMatch(a.personId!);
    fc.run(3001);
    const v = room.view(a.personId!);
    const holder = v.match!.round.holder!;
    expect(room.submit(holder, v.match!.round.turnId, "s1", miniIndex.players[0].name).ok).toBe(true);
    fc.run(15000); // other seat times out -> round over, recap
    expect(room.match!.phase).toBe("recap");
    room.skipRecap(a.personId!);
    fc.run(400);
    expect(room.match!.phase).toBe("recap"); // still waiting on Maya
    expect(room.view(a.personId!).match!.round.skipped).toEqual([a.personId]);
    room.skipRecap(b.personId!);
    fc.run(400);
    expect(room.match!.round.index).toBe(1);
  });

  it("host can pause and resume a practice game with only bots", () => {
    const { room, fc } = setup();
    const a = room.join(prof("Richard"));
    room.addBot(a.personId!);
    room.addBot(a.personId!);
    room.startMatch(a.personId!);
    fc.run(6001);
    expect(room.view(a.personId!).match!.canPause).toBe(true);
    expect(room.togglePause(a.personId!).ok).toBe(true);
    const turn = room.view(a.personId!).match!.round.turnId;
    fc.run(120_000);
    const v = room.view(a.personId!);
    expect(v.match!.manualPause).toBe(true);
    expect(v.match!.round.turnId).toBe(turn); // nothing moved while paused
    expect(room.togglePause(a.personId!).ok).toBe(true);
    expect(room.view(a.personId!).match!.paused).toBe(false);
  });

  it("can't pause a game with other humans", () => {
    const { room, fc } = setup();
    const a = room.join(prof("Richard"));
    room.join(prof("Maya"));
    room.startMatch(a.personId!);
    fc.run(6001);
    expect(room.togglePause(a.personId!).ok).toBe(false);
  });

  it("plans a different court each round on random, or the host's pick", () => {
    const { room } = setup();
    const a = room.join(prof("Richard"));
    room.join(prof("Maya"));
    room.setCourt(a.personId!, "space");
    expect(room.view(a.personId!).court).toBe("space");
    room.startMatch(a.personId!);
    expect(room.view(a.personId!).court).toBe("space");
    const { room: r2 } = setup();
    const c = r2.join(prof("Richard"));
    r2.join(prof("Maya"));
    const lobbyCourt = r2.view(c.personId!).court;
    r2.startMatch(c.personId!);
    expect(r2.view(c.personId!).court).not.toBe(lobbyCourt);
  });

  it("leaving the lobby frees the spot and hands off host", () => {
    const { room } = setup();
    const a = room.join(prof("Richard"));
    const b = room.join(prof("Maya"));
    room.leave(a.personId!);
    const v = room.view(b.personId!);
    expect(v.people.map((p) => p.nickname)).toEqual(["Maya"]);
    expect(v.hostId).toBe(b.personId);
  });

  it("rate-limits reactions", () => {
    const { room, fc, events } = setup();
    const a = room.join(prof("Richard"));
    room.react(a.personId!, "WHO?");
    room.react(a.personId!, "WHO?");
    fc.run(1300);
    room.react(a.personId!, "🔥");
    expect(events.filter((e) => e.kind === "reaction").length).toBe(2);
  });

  it("scores survival predictions", () => {
    const { room, fc } = setup();
    const a = room.join(prof("Richard"));
    const b = room.join(prof("Maya"));
    const c = room.join(prof("Jay"));
    room.startMatch(a.personId!);
    fc.run(3001);
    let v = room.view(a.personId!);
    const holder = v.match!.round.holder!;
    const watcher = [a, b, c].map((x) => x.personId!).find((x) => x !== holder)!;
    room.predict(watcher, v.match!.round.turnId, "survive");
    room.submit(holder, v.match!.round.turnId, "p1", "Bosh");
    v = room.view(watcher);
    expect(v.people.find((p) => p.id === watcher)!.calls).toEqual({ right: 1, total: 1 });
  });
});
