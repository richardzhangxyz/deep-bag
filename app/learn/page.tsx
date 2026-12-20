"use client";
import Link from "next/link";
import { useState } from "react";
import { BallMark } from "@/components/Logo";
import { levelFor, streak, useLearn } from "@/lib/learnStore";
import { ALL_LESSONS, TRACKS } from "@/src/learn/content";

export default function LearnHub() {
  const { p, reset } = useLearn();
  const [open, setOpen] = useState<string | null>(null);
  const [confirmReset, setConfirmReset] = useState(false);

  const done = p?.done ?? {};
  const xp = p?.xp ?? 0;
  const lvl = levelFor(xp);
  const days = streak(p?.days ?? []);
  const finished = ALL_LESSONS.filter((l) => l.id in done);
  const playbook = finished.flatMap((l) => l.terms.map((t) => ({ ...t, lesson: l.title }))).sort((a, b) => a.term.localeCompare(b.term));
  const nextUp = ALL_LESSONS.find((l) => !(l.id in done));

  return (
    <main className="learn hub">
      <header className="learn-top">
        <Link href="/?mode=learn" className="learn-back">← Home</Link>
        <span className="lesson-crumb"><BallMark size={18} /> Learn basketball</span>
      </header>

      <section className="hub-hero">
        <h1>Learn the game, one short lesson at a time.</h1>
        <p>No pressure, no opponents. Each lesson is a few cards and a 3-question check. Start with the beginner path if basketball is new to you.</p>
        {p && (
          <div className="hub-stats">
            <div className="stat level">
              <small>Level</small>
              <b>{lvl.name}</b>
              <span className="xpbar" aria-label={`${xp} XP`}><i style={{ width: `${Math.round(lvl.pct * 100)}%` }} /></span>
              <small>{lvl.next ? `${xp} XP · ${lvl.toNext} to ${lvl.next}` : `${xp} XP · max level`}</small>
            </div>
            <div className="stat"><small>Streak</small><b>{days} {days === 1 ? "day" : "days"}</b></div>
            <div className="stat"><small>Lessons</small><b>{finished.length}/{ALL_LESSONS.length}</b></div>
            <div className="stat"><small>Playbook</small><b>{playbook.length} terms</b></div>
          </div>
        )}
        <div className="row hub-actions">
          {nextUp && (
            <Link className="btn" href={`/learn/${nextUp.id}`}>
              {finished.length ? "Continue" : "Start"}: {nextUp.title}
            </Link>
          )}
          <Link className={`btn ${nextUp ? "secondary" : ""}`} href="/learn/review" aria-disabled={!finished.length}>
            🔁 Review mix
          </Link>
        </div>
      </section>

      <section className="tracks" aria-label="Learning paths">
        {TRACKS.map((t) => {
          const n = t.lessons.filter((l) => l.id in done).length;
          return (
            <article key={t.id} className="track" style={{ "--tc": t.color } as React.CSSProperties}>
              <div className="track-head">
                <span className="track-level">{t.level}</span>
                <h2>{t.title}</h2>
                <p>{t.blurb}</p>
                <span className="track-progress" aria-label={`${n} of ${t.lessons.length} done`}>
                  <i style={{ width: `${(n / t.lessons.length) * 100}%` }} />
                </span>
                <small className="muted">{n}/{t.lessons.length} lessons</small>
              </div>
              <ol className="track-lessons">
                {t.lessons.map((l, k) => {
                  const best = done[l.id];
                  return (
                    <li key={l.id}>
                      <Link href={`/learn/${l.id}`} className={best !== undefined ? "is-done" : ""}>
                        <span className="tl-icon" aria-hidden>{best !== undefined ? "✓" : l.icon}</span>
                        <span className="tl-text">
                          <b>{k + 1}. {l.title}</b>
                          <small>{l.blurb}</small>
                        </span>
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

      <section className="playbook" aria-label="My playbook">
        <h2>📖 My playbook</h2>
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
      </section>

      <footer className="hub-foot">
        <Link href="/" className="muted">🏆 Ready to compete? Play with friends</Link>
        {p && finished.length > 0 &&
          (confirmReset ? (
            <span>
              Erase all progress on this device?{" "}
              <button className="linkish" onClick={() => { reset(); setConfirmReset(false); }}>Yes, reset</button>{" "}
              <button className="linkish" onClick={() => setConfirmReset(false)}>Cancel</button>
            </span>
          ) : (
            <button className="linkish muted" onClick={() => setConfirmReset(true)}>Reset progress</button>
          ))}
      </footer>
    </main>
  );
}
