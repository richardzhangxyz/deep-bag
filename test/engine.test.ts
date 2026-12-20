import { describe, expect, it } from "vitest";
import { Bank } from "../src/data/bank";
import { Match, computeStandings } from "../src/engine/match";

/** The timings these tests were written against. */
const LEGACY = { firstPromptPreviewMs: 3000, recapRevealMs: 2500 };
import { GAME_CONFIG } from "../src/shared/config";
import { miniIndex, questions } from "./fixtures/miniIndex";

const bank = new Bank(miniIndex);
const Q = (id: string) => questions.find((q) => q.id === id)!;

/** Deterministic rng returning a fixed sequence (used for the hot-ball timer). */
const fixedRng = (v = 0) => () => v;

function newMatch(seats: string[], qs: string[], now = 0, rng = fixedRng(0)) {
  const deck = qs.map(Q);
  while (deck.length < 5) deck.push(Q("big"));
  return new Match({ seats, questions: deck, bank, rng, now, fixedOrder: true, config: LEGACY });
}

let reqSeq = 0;
function say(m: Match, seat: string, text: string, now: number) {
  return m.submit(seat, m.round.turnId, `r${++reqSeq}`, text, now);
}

describe("worked round", () => {
  it("reproduces the brief's worked round with a controlled clock", () => {
    const m = newMatch(["richard", "maya", "jay"], ["allstar_title"]);
    // 3s prompt preview, then Richard catches the ball.
    expect(m.round.stage).toBe("preview");
    m.advance(3000);
    expect(m.round.stage).toBe("opening");
    expect(m.round.holder).toBe("richard");

    let t = 4000;
    let r = say(m, "richard", "Stephen Curry", t);
    expect(r.ok).toBe(true);
    expect(m.round.live.richard?.playerId).toBe("curry");
    // Ball flies to Maya; she can't submit until the catch (600 ms).
    expect(m.round.holder).toBe("maya");
    expect(say(m, "maya", "LeBron James", t + 100)).toMatchObject({ ok: false, code: "ball_in_air" });
    t += 1000;
    r = say(m, "maya", "LeBron James", t);
    expect(r.ok).toBe(true);
    expect(m.round.holder).toBe("jay");
    t += 1000;
    r = say(m, "jay", "Kevin Durant", t);
    expect(r.ok).toBe(true);
    // Everyone has had a turn: hot ball, back to Richard.
    expect(m.round.stage).toBe("hot");
    expect(m.round.holder).toBe("richard");
    t += 1000;
    r = say(m, "richard", "Rip Hamilton", t);
    expect(r.ok).toBe(true);
    expect(m.round.live.richard?.playerId).toBe("rip");
    // Both Curry and Hamilton are taken.
    expect(m.isTaken("curry")).toBe(true);
    expect(m.isTaken("rip")).toBe(true);
    expect(m.round.taken.find((x) => x.playerId === "curry")?.replaced).toBe(true);
    t += 1000;
    expect(m.round.holder).toBe("maya");
    r = say(m, "maya", "Steph Curry", t);
    expect(r).toMatchObject({ ok: false, code: "taken" });
    expect(!r.ok && r.message).toContain("@@richard@@");
    expect(m.round.holder).toBe("maya"); // ball stays with Maya
    t += 500;
    r = say(m, "maya", "Chris Bosh", t);
    expect(r.ok).toBe(true);
    expect(m.round.live.maya?.playerId).toBe("bosh");
    expect(m.round.holder).toBe("jay");
    // Jay runs out of time.
    const deadline = m.round.deadline;
    const events = m.advance(deadline + 1);
    expect(events.some((e) => e.type === "buzzer")).toBe(true);
    expect(m.round.caught).toBe("jay");
    expect(m.lineups.jay[0].pick).toBeNull();
    expect(m.lineups.richard[0].pick?.playerId).toBe("rip");
    expect(m.lineups.maya[0].pick?.playerId).toBe("bosh");
  });
});

describe("timing and fairness", () => {
  it("marks an opening timeout empty and continues around the circle", () => {
    const m = newMatch(["a", "b", "c"], ["big"]);
    m.advance(3000);
    expect(m.round.holder).toBe("a");
    const d = m.round.deadline;
    expect(d - 3000).toBe(10000);
    m.advance(d + 1);
    expect(m.round.out).toContain("a");
    expect(m.round.holder).toBe("b");
    expect(m.round.stage).toBe("opening");
  });

  it("scales the opening turn to room size", () => {
    const m = newMatch(["a", "b", "c", "d", "e", "f", "g", "h"], ["big"]);
    m.advance(3000);
    expect(m.round.deadline - 3000).toBe(GAME_CONFIG.openingTurnMsByRoomSize[8]);
  });

  it("closes the round if fewer than two seats survive the opening lap", () => {
    const m = newMatch(["a", "b", "c"], ["big"]);
    m.advance(3000);
    expect(say(m, "a", "Filler One", 3500).ok).toBe(true);
    m.advance(m.round.deadline + 1); // b times out
    m.advance(m.round.deadline + 1); // c times out
    expect(m.round.stage).toBe("done");
    expect(m.round.endReason).toBe("openingCollapse");
    expect(m.lineups.a[0].pick?.playerId).toBe("filler1"); // surviving pick banked
    expect(m.lineups.b[0].pick).toBeNull();
  });

  it("gives every hot-ball receiver at least six seconds after the catch", () => {
    const m = newMatch(["a", "b"], ["big"], 0, fixedRng(0)); // hot timer = 35s
    m.advance(3000);
    say(m, "a", "Filler One", 3100);
    say(m, "b", "Filler Two", 3800); // opening done; hot starts at catch 4400
    expect(m.round.stage).toBe("hot");
    const hotDeadline = m.round.hotDeadline!;
    expect(hotDeadline).toBe(4400 + 35000);
    // Pass right before the hidden deadline: receiver still gets 6 s from the catch.
    const late = hotDeadline - 100;
    expect(say(m, "a", "Filler Three", late).ok).toBe(true);
    expect(m.round.deadline).toBe(late + 600 + 6000);
  });

  it("announces the final lap and banks everyone if it completes", () => {
    const m = newMatch(["a", "b"], ["big"], 0, fixedRng(0.99));
    m.advance(3000);
    let t = 3100;
    const names = ["Filler One", "Filler Two", "Filler Three", "Filler Four", "Bosh", "Giannis"];
    say(m, "a", names[0], t);
    say(m, "b", names[1], (t += 700));
    const finalLapEvents: string[] = [];
    // Two extra laps of 2 survivors = 4 hot passes.
    for (let i = 2; i < 6; i++) {
      const holder = m.round.holder!;
      const r = say(m, holder, names[i], (t += 700));
      expect(r.ok).toBe(true);
      if (r.ok) r.events.forEach((e) => e.type === "finalLap" && finalLapEvents.push(holder));
    }
    expect(finalLapEvents.length).toBe(1);
    expect(m.round.endReason).toBe("finalLapComplete");
    expect(m.round.caught).toBeNull();
    expect(m.lineups.a[0].pick).not.toBeNull();
    expect(m.lineups.b[0].pick).not.toBeNull();
  });

  it("banks surviving picks immediately when the pool is exhausted", () => {
    const m = newMatch(["a", "b"], ["tiny"]);
    m.advance(3000);
    say(m, "a", "Curry", 3100);
    say(m, "b", "LeBron James", 3800);
    const r = say(m, "a", "Durant", 4500);
    expect(r.ok).toBe(true);
    expect(m.round.endReason).toBe("poolExhausted");
    expect(m.lineups.a[0].pick?.playerId).toBe("durant");
    expect(m.lineups.b[0].pick?.playerId).toBe("lebron");
  });

  it("accepts submissions received before the deadline and rejects late ones", () => {
    const m = newMatch(["a", "b"], ["big"]);
    m.advance(3000);
    const d = m.round.deadline;
    expect(say(m, "a", "Filler One", d + 1)).toMatchObject({ ok: false, code: "late" });
    expect(say(m, "a", "Filler One", d).ok).toBe(true);
  });

  it("resolves overlapping expiry exactly once", () => {
    const m = newMatch(["a", "b"], ["big"]);
    m.advance(3000);
    const d = m.round.deadline;
    const e1 = m.advance(d + 1);
    const e2 = m.advance(d + 1);
    expect(e1.filter((e) => e.type === "openingTimeout").length).toBe(1);
    expect(e2.filter((e) => e.type === "openingTimeout").length).toBe(0);
  });

  it("deduplicates retried packets and rejects stale turns", () => {
    const m = newMatch(["a", "b"], ["big"]);
    m.advance(3000);
    const turn = m.round.turnId;
    const r1 = m.submit("a", turn, "same", "Filler One", 3100);
    const r2 = m.submit("a", turn, "same", "Filler One", 3150);
    expect(r1).toBe(r2);
    expect(m.round.taken.length).toBe(1);
    expect(m.submit("b", turn, "x", "Filler Two", 3800)).toMatchObject({ ok: false, code: "stale_turn" });
    expect(m.submit("a", m.round.turnId, "y", "Filler Two", 3800)).toMatchObject({ ok: false, code: "not_your_turn" });
  });

  it("never lets a spectator submit", () => {
    const m = newMatch(["a", "b"], ["big"]);
    m.advance(3000);
    expect(m.submit("ghost", m.round.turnId, "z", "Curry", 3100)).toMatchObject({ ok: false, code: "not_playing" });
  });

  it("skips absent seats and keeps a disconnected holder's clock running", () => {
    const m = newMatch(["a", "b", "c"], ["big"]);
    m.setConnected("b", false);
    m.advance(3000);
    say(m, "a", "Filler One", 3100);
    expect(m.round.holder).toBe("c");
    expect(m.round.out).toContain("b");
    // c disconnects while holding; the clock keeps running.
    m.setConnected("c", false);
    const d = m.round.deadline;
    m.advance(d + 1);
    expect(m.round.out).toContain("c");
  });

  it("charges a small, capped penalty for names that don't fit", () => {
    const m = newMatch(["a", "b"], ["allstar_title"]);
    m.advance(3000);
    for (let i = 0; i < 5; i++) expect(say(m, "a", "Filler One", 3100 + i * 10)).toMatchObject({ ok: false, code: "not_eligible" });
    expect(m.penalties.a[0]).toBe(GAME_CONFIG.maxPenaltyPerRound);
    // Typos and unknown names are free.
    expect(say(m, "a", "Zzzz Qqqq", 3200).ok).toBe(false);
    expect(m.penalties.a[0]).toBe(GAME_CONFIG.maxPenaltyPerRound);
    const st = m.standings().find((x) => x.seat === "a")!;
    expect(st.total).toBe(-GAME_CONFIG.maxPenaltyPerRound);
    expect(st.penalty).toBe(GAME_CONFIG.maxPenaltyPerRound);
  });

  it("blocks a repeat player in your own lineup", () => {
    const m = newMatch(["a", "b"], ["big", "big2"]);
    m.advance(3000);
    say(m, "a", "Filler One", 3100);
    say(m, "b", "Filler Two", 3800);
    m.advance(m.round.deadline + 1); // a caught in hot ball
    m.advance(m.round.recapEndsAt!);
    m.advance(m.round.previewEndsAt);
    // round 2 opener is b
    expect(m.round.holder).toBe("b");
    expect(say(m, "b", "Filler Two", m.round.catchAt + 10)).toMatchObject({ ok: false, code: "in_lineup" });
  });

  it("supports typo confirmation only for the offered suggestion", () => {
    const m = newMatch(["a", "b"], ["big"]);
    m.advance(3000);
    const r = say(m, "a", "Giannis Antetokounmo", 3100);
    expect(r).toMatchObject({ ok: false, code: "suggest" });
    const turn = m.round.turnId;
    expect(m.submit("a", turn, "c1", "", 3200, "lebron")).toMatchObject({ ok: false });
    expect(m.submit("a", turn, "c2", "", 3300, "giannis").ok).toBe(true);
  });

  it("pauses and resumes without losing the turn", () => {
    const m = newMatch(["a", "b"], ["big"]);
    m.advance(3000);
    const remaining = m.round.deadline - 5000;
    m.pause(5000);
    expect(m.advance(100000)).toEqual([]);
    m.resume(100000);
    expect(m.round.deadline).toBe(100000 + remaining);
  });
});

describe("scoring", () => {
  it("breaks ties by filled spots, then best pick, then shares the win", () => {
    const slot = (round: number, points: number | null) => ({
      round,
      questionId: "q",
      pick: points === null ? null : { playerId: `p${round}${points}`, name: "x", points, evidence: "", round, questionId: "q", at: 0 },
    });
    const lineups = {
      a: [slot(0, 50), slot(1, 50), slot(2, null)], // 100, 2 filled
      b: [slot(0, 40), slot(1, 30), slot(2, 30)], // 100, 3 filled
      c: [slot(0, 60), slot(1, 40), slot(2, null)], // 100, 2 filled, best 60
      d: [slot(0, 60), slot(1, 40), slot(2, null)], // identical to c
    };
    const s = computeStandings(["a", "b", "c", "d"], lineups);
    expect(s[0].seat).toBe("b");
    expect(s[0].winner).toBe(true);
    expect(s[1].rank).toBe(2);
    expect(s[2].rank).toBe(2); // c and d share
    expect(s.find((x) => x.seat === "a")!.rank).toBe(4);
  });

  it("a perfect game is 500 points", () => {
    const slot = (round: number) => ({ round, questionId: "q", pick: { playerId: `p${round}`, name: "x", points: 100, evidence: "", round, questionId: "q", at: 0 } });
    const s = computeStandings(["a"], { a: [0, 1, 2, 3, 4].map(slot) });
    expect(s[0].total).toBe(500);
  });

  it("plays five full rounds to results", () => {
    const m = newMatch(["a", "b"], ["big", "big2", "big3", "big", "big2"]);
    let t = 0;
    for (let round = 0; round < 5; round++) {
      t = m.round.previewEndsAt;
      m.advance(t);
      const used = new Set(Object.values(m.lineups).flat().map((s) => s?.pick?.playerId));
      const free = miniIndex.players.map((p) => p.name).filter((n, i) => !used.has(miniIndex.players[i].id));
      const holder = m.round.holder!;
      say(m, holder, free[0], (t += 100));
      const next = m.round.holder!;
      say(m, next, free[1], (t += 700));
      m.advance(m.round.deadline + 1);
      expect(m.phase).toBe("recap");
      m.advance(m.round.recapEndsAt!);
    }
    expect(m.phase).toBe("results");
    const st = m.standings();
    expect(st.length).toBe(2);
    expect(Object.values(m.lineups).every((l) => l.length === 5)).toBe(true);
  });
});
