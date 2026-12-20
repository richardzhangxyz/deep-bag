"use client";
import Link from "next/link";
import { useEffect, useState } from "react";
import { BallMark } from "@/components/Logo";
import { levelFor, streak, useLearn } from "@/lib/learnStore";
import { ALL_LESSONS, TRACKS, type Track } from "@/src/learn/content";

export default function LearnHub() {
  const { p, reset } = useLearn();
  const [open, setOpen] = useState<string | null>(null);
  const [book, setBook] = useState(false);
  const [confirmReset, setConfirmReset] = useState(false);
  const [tab, setTab] = useState<Track["id"] | null>(null);

  const done = p?.done ?? {};
  const xp = p?.xp ?? 0;
  const lvl = levelFor(xp);
  const days = streak(p?.days ?? []);
  const finished = ALL_LESSONS.filter((l) => l.id in done);
  const playbook = finished.flatMap((l) => l.terms.map((t) => ({ ...t, lesson: l.title }))).sort((a, b) => a.term.localeCompare(b.term));
  const nextUp = ALL_LESSONS.find((l) => !(l.id in done));
  const shown = tab ?? nextUp?.track.id ?? "basics";

  useEffect(() => {
    if (!book) return;
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && setBook(false);
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [book]);

  return (
    <main className="learn hub">
      <header className="learn-top">
        <Link href="/?mode=learn" className="learn-back">← Home</Link>
        <span className="lesson-crumb"><BallMark size={18} /> Learn basketball</span>
      </header>

      <section className="hub-hero">
        <h1>Learn the game, one short lesson at a time.</h1>
        <div className="hub-stats">
          <div className="stat level">
            <small>Level</small>
            <b>{lvl.name}</b>
            <span className="xpbar" aria-label={`${xp} XP`}><i style={{ width: `${Math.round(lvl.pct * 100)}%` }} /></span>
            <small>{lvl.next ? `${xp} XP · ${lvl.toNext} to ${lvl.next}` : `${xp} XP · max level`}</small>
          </div>
          <div className="stat"><small>Streak</small><b>🔥 {days} {days === 1 ? "day" : "days"}</b></div>
          <div className="stat"><small>Lessons</small><b>{finished.length}/{ALL_LESSONS.length}</b></div>
        </div>
        <div className="row hub-actions">
          {nextUp && (
            <Link className="btn" href={`/learn/${nextUp.id}`}>
              {finished.length ? "Continue" : "Start"}: {nextUp.title}
            </Link>
          )}
          <Link className="btn secondary" href="/learn/review">🔁 Review</Link>
          <button className="btn secondary" onClick={() => setBook(true)}>📖 Playbook · {playbook.length}</button>
        </div>
      </section>

      <div className="track-tabs" role="tablist" aria-label="Learning paths">
        {TRACKS.map((t) => (
          <button key={t.id} role="tab" aria-selected={shown === t.id} className={shown === t.id ? "on" : ""} style={{ "--tc": t.color } as React.CSSProperties} onClick={() => setTab(t.id)}>
            {t.level}
          </button>
        ))}
      </div>

      <section className="tracks" aria-label="Lessons">
        {TRACKS.map((t) => {
          const n = t.lessons.filter((l) => l.id in done).length;
          return (
            <article key={t.id} className={`track ${shown === t.id ? "active" : ""}`} style={{ "--tc": t.color } as React.CSSProperties}>
              <div className="track-head">
                <span className="track-level">{t.level}</span>
                <h2>{t.title}</h2>
                <p>{t.blurb}</p>
                <div className="track-meter">
                  <span className="track-progress" aria-label={`${n} of ${t.lessons.length} done`}>
                    <i style={{ width: `${(n / t.lessons.length) * 100}%` }} />
                  </span>
                  <small className="muted">{n}/{t.lessons.length}</small>
                </div>
              </div>
              <ol className="track-lessons">
                {t.lessons.map((l, k) => {
                  const best = done[l.id];
                  return (
                    <li key={l.id}>
                      <Link href={`/learn/${l.id}`} className={best !== undefined ? "is-done" : ""} title={l.blurb}>
                        <span className="tl-icon" aria-hidden>{best !== undefined ? "✓" : l.icon}</span>
                        <span className="tl-text"><b>{k + 1}. {l.title}</b></span>
                        {best !== undefined && <span className="tl-score">{Math.round(best * l.quiz.length)}/{l.quiz.length}</span>}
                      </Link>
                    </li>
                  );
                })}
              </ol>
            </article>
          );
        })}
      </section>

      <footer className="hub-foot">
        <Link href="/" className="muted">🏆 Ready to compete? Play with friends</Link>
      </footer>

      {book && (
        <div className="sheet-wrap" onClick={(e) => e.target === e.currentTarget && setBook(false)}>
          <div className="sheet playbook" role="dialog" aria-modal="true" aria-label="My playbook">
            <h2>
              📖 My playbook
              <button className="how-close" onClick={() => setBook(false)} aria-label="Close">✕</button>
            </h2>
            {playbook.length ? (
              <ul>
                {playbook.map((t) => (
                  <li key={t.term + t.lesson}>
                    <button className={open === t.term ? "open" : ""} onClick={() => setOpen(open === t.term ? null : t.term)} aria-expanded={open === t.term}>
                      <b>{t.term}</b>
                      {open === t.term && <span>{t.def}<small> · from “{t.lesson}”</small></span>}
                    </button>
                  </li>
                ))}
              </ul>
            ) : (
              <p className="muted">Words you learn show up here, like a glossary you build yourself. Finish a lesson to add the first ones.</p>
            )}
            {finished.length > 0 && (
              <p className="sheet-foot">
                {confirmReset ? (
                  <>
                    Erase all progress on this device?{" "}
                    <button className="linkish" onClick={() => { reset(); setConfirmReset(false); }}>Yes, reset</button>{" "}
                    <button className="linkish" onClick={() => setConfirmReset(false)}>Cancel</button>
                  </>
                ) : (
                  <button className="linkish muted" onClick={() => setConfirmReset(true)}>Reset all progress</button>
                )}
              </p>
            )}
          </div>
        </div>
      )}
    </main>
  );
}
