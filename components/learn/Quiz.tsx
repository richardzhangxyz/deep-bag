"use client";
import { useMemo, useState } from "react";
import type { Question } from "@/src/learn/content";

function seeded(id: string) {
  let h = 2166136261;
  for (const ch of id) h = Math.imul(h ^ ch.charCodeAt(0), 16777619);
  return () => {
    h = Math.imul(h ^ (h >>> 15), 2246822507) >>> 0;
    return (h & 0xffff) / 0x10000;
  };
}

/** One question at a time, no timer. Shows the right answer and why after every pick. */
export function Quiz({ questions, onAnswer, onDone }: { questions: Question[]; onAnswer: (q: Question, correct: boolean) => void; onDone: (right: number) => void }) {
  const [i, setI] = useState(0);
  const [picked, setPicked] = useState<number | null>(null);
  const [right, setRight] = useState(0);
  const q = questions[i];
  const order = useMemo(() => {
    if (!q) return [];
    const r = seeded(q.id);
    return q.choices.map((_, k) => k).sort(() => r() - 0.5);
  }, [q]);
  if (!q) return null;
  const answered = picked !== null;
  const correct = picked === q.answer;
  return (
    <div className="quiz">
      <div className="quiz-progress">
        Question {i + 1} of {questions.length}
        <span className="quiz-dots" aria-hidden>
          {questions.map((x, k) => <i key={x.id} className={k < i ? "done" : k === i ? "now" : ""} />)}
        </span>
      </div>
      <h2 className="quiz-q">{q.q}</h2>
      <div className="quiz-choices">
        {order.map((k) => (
          <button
            key={k}
            type="button"
            className={`quiz-choice ${answered && k === q.answer ? "right" : ""} ${answered && k === picked && !correct ? "wrong" : ""}`}
            disabled={answered}
            onClick={() => {
              setPicked(k);
              const ok = k === q.answer;
              if (ok) setRight((r) => r + 1);
              onAnswer(q, ok);
            }}
          >
            {q.choices[k]}
          </button>
        ))}
      </div>
      {answered && (
        <div className={`quiz-why ${correct ? "good" : "bad"}`} role="status">
          <b>{correct ? "Nice! +10 XP" : "Not quite."}</b> {q.why}
        </div>
      )}
      {answered && (
        <button
          className="btn"
          onClick={() => {
            if (i + 1 >= questions.length) onDone(right);
            else {
              setI(i + 1);
              setPicked(null);
            }
          }}
        >
          {i + 1 >= questions.length ? "Finish" : "Next question"}
        </button>
      )}
    </div>
  );
}
