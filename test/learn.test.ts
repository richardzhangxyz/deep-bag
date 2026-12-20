import { describe, expect, it } from "vitest";
import { ALL_LESSONS, ALL_QUESTIONS, TRACKS } from "../src/learn/content";
import { DIAGRAMS } from "../src/learn/diagrams";

describe("learn content", () => {
  it("has unique lesson and question ids", () => {
    const ids = ALL_LESSONS.map((l) => l.id);
    expect(new Set(ids).size).toBe(ids.length);
    const qids = ALL_QUESTIONS.map((q) => q.id);
    expect(new Set(qids).size).toBe(qids.length);
  });

  it("every question has a valid answer and distinct choices", () => {
    for (const q of ALL_QUESTIONS) {
      expect(q.choices.length, q.id).toBeGreaterThanOrEqual(2);
      expect(q.answer, q.id).toBeGreaterThanOrEqual(0);
      expect(q.answer, q.id).toBeLessThan(q.choices.length);
      expect(new Set(q.choices).size, q.id).toBe(q.choices.length);
      expect(q.why.length, q.id).toBeGreaterThan(0);
    }
  });

  it("every lesson has cards, a quiz and terms; diagrams exist", () => {
    expect(TRACKS.map((t) => t.id)).toEqual(["basics", "story", "schemes"]);
    for (const l of ALL_LESSONS) {
      expect(l.cards.length, l.id).toBeGreaterThan(0);
      expect(l.quiz.length, l.id).toBeGreaterThanOrEqual(3);
      expect(l.terms.length, l.id).toBeGreaterThan(0);
      for (const c of l.cards) if (c.diagram) expect(DIAGRAMS[c.diagram], `${l.id}:${c.diagram}`).toBeDefined();
    }
  });

  it("diagram steps only place known actors", () => {
    for (const [id, d] of Object.entries(DIAGRAMS)) {
      const actors = new Set(d.actors.map((a) => a.id));
      for (const s of d.steps) {
        for (const who of Object.keys(s.at)) expect(actors.has(who), `${id}:${who}`).toBe(true);
        for (const m of s.moves ?? []) expect(actors.has(m.who), `${id}:${m.who}`).toBe(true);
      }
    }
  });
});
