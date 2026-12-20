"use client";
import Link from "next/link";
import { useParams, useRouter } from "next/navigation";
import { useMemo, useState } from "react";
import { BallMark } from "@/components/Logo";
import { PlayDiagram } from "@/components/learn/PlayDiagram";
import { Quiz } from "@/components/learn/Quiz";
import { useLearn } from "@/lib/learnStore";
import { ALL_LESSONS, ALL_QUESTIONS, lessonById, type Question } from "@/src/learn/content";

export default function LessonPage() {
  const { id } = useParams<{ id: string }>();
  const router = useRouter();
  const { p, answer, finishLesson } = useLearn();
  const lesson = lessonById(id);
  const review = id === "review";
  const [phase, setPhase] = useState<"cards" | "quiz" | "done">(review ? "quiz" : "cards");
  const [card, setCard] = useState(0);
  const [score, setScore] = useState(0);
  const [nonce, setNonce] = useState(0);

  // Review: questions from finished lessons, the ones you missed first.
  const loaded = p !== null;
  const reviewSet = useMemo<Question[]>(() => {
    if (!review || !p) return [];
    const pool = ALL_QUESTIONS.filter((q) => q.lesson in p.done);
    return pool
      .map((q) => ({ q, w: (p.missed[q.id] ?? 0) * 3 - (p.right[q.id] ?? 0) + Math.random() * 2 }))
      .sort((a, b) => b.w - a.w)
      .slice(0, 8)
      .map((x) => x.q);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [review, loaded, nonce]);

  if (!review && !lesson) {
    return (
      <main className="learn">
        <p>That lesson doesn&apos;t exist. <Link href="/learn">Back to Learn</Link></p>
      </main>
    );
  }
  const idx = lesson ? ALL_LESSONS.findIndex((l) => l.id === lesson.id) : -1;
  const next = idx >= 0 ? ALL_LESSONS[idx + 1] : undefined;
  const questions = review ? reviewSet : lesson!.quiz;

  return (
    <main className="learn lesson">
      <header className="learn-top">
        <Link href="/learn" className="learn-back">← Learn</Link>
        <span className="lesson-crumb">
          <BallMark size={18} /> {review ? "Review mix" : `${lesson!.track.title} · ${lesson!.title}`}
        </span>
      </header>

      {phase === "cards" && lesson && (
        <section className="lesson-card" key={card}>
          <div className="lesson-step">Card {card + 1} of {lesson.cards.length}</div>
          <h1>{lesson.cards[card].title}</h1>
          {lesson.cards[card].diagram && <PlayDiagram id={lesson.cards[card].diagram!} />}
          <p>{lesson.cards[card].body}</p>
          <div className="row lesson-nav">
            <button className="btn secondary" disabled={card === 0} onClick={() => setCard(card - 1)}>Back</button>
            {card + 1 < lesson.cards.length ? (
              <button className="btn" onClick={() => setCard(card + 1)}>Next</button>
            ) : (
              <button className="btn" onClick={() => setPhase("quiz")}>Check what you learned</button>
            )}
          </div>
        </section>
      )}

      {phase === "quiz" &&
        (questions.length ? (
          <section className="lesson-card">
            <Quiz
              key={nonce}
              questions={questions}
              onAnswer={(q, ok) => answer(q.id, ok)}
              onDone={(r) => {
                setScore(r);
                if (lesson) finishLesson(lesson.id, r / questions.length);
                setPhase("done");
              }}
            />
          </section>
        ) : (
          <section className="lesson-card">
            <h1>Nothing to review yet</h1>
            <p>Finish a lesson first. Review mixes questions from lessons you&apos;ve done, starting with the ones you missed.</p>
            <Link className="btn" href="/learn">Pick a lesson</Link>
          </section>
        ))}

      {phase === "done" && (
        <section className="lesson-card done">
          <div className="done-score">{score}/{questions.length}</div>
          <h1>{score === questions.length ? "Perfect!" : score >= questions.length / 2 ? "Nice work!" : "Good start!"}</h1>
          {lesson ? (
            <>
              <p>New in your playbook:</p>
              <ul className="new-terms">
                {lesson.terms.map((t) => (
                  <li key={t.term}><b>{t.term}</b>: {t.def}</li>
                ))}
              </ul>
            </>
          ) : (
            <p>Missed questions come back more often in review until you get them.</p>
          )}
          <div className="row lesson-nav">
            {review ? (
              <button className="btn" onClick={() => { setNonce((n) => n + 1); setPhase("quiz"); }}>Another review mix</button>
            ) : next ? (
              <button className="btn" onClick={() => router.push(`/learn/${next.id}`)}>Next: {next.title}</button>
            ) : null}
            {lesson && score < questions.length && (
              <button className="btn secondary" onClick={() => { setNonce((n) => n + 1); setPhase("quiz"); }}>Retry quiz</button>
            )}
            <Link className="btn secondary" href="/learn">All lessons</Link>
          </div>
        </section>
      )}
    </main>
  );
}
