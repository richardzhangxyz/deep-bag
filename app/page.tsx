"use client";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { HomeCourt } from "@/components/HomeCourt";
import { Logo } from "@/components/Logo";
import { PixelAvatar } from "@/components/PixelAvatar";
import { ProfileEditor } from "@/components/ProfileEditor";
import { levelFor, loadLearn, type LearnProgress } from "@/lib/learnStore";
import { defaultProfile, loadProfile, saveProfile } from "@/lib/storage";
import { ALL_LESSONS, TRACKS } from "@/src/learn/content";
import type { Profile } from "@/src/shared/protocol";

const HOW = [
  { icon: "🏀", title: "5 rounds, 5 NBA prompts", text: "Everyone sees the same prompt, like “Name a teammate of Chris Paul.”" },
  { icon: "🗣️", title: "Name a player to pass", text: "When the ball reaches you, type a player who fits. That pass is your pick for the round." },
  { icon: "💎", title: "Deep cuts score big", text: "Stars are worth a few points. Players nobody remembers are worth up to 99." },
  { icon: "⏱️", title: "Don't get caught", text: "After the first lap the clock is hidden. Holding the ball at the buzzer? You score 0 that round." },
  { icon: "❌", title: "Wrong names cost 2", text: "Guessing a player who doesn't fit loses a couple of points." },
  { icon: "🏆", title: "Most points wins", text: "Add up your 5 picks. The biggest total has the Deepest Bag." },
];

const STEPS = ["Create a game", "Send the link, or add practice bots", "Name an NBA player when the ball reaches you. Deeper names score more"];
const LEARN_STEPS = ["Pick a path: beginner, history or plays", "Read a few short cards", "Answer 3 quick questions"];

const LEARN_HOW = [
  { icon: "🃏", title: "Short lessons", text: "A few cards each, in plain words. Diagrams animate plays so you can see them happen." },
  { icon: "✅", title: "Check yourself", text: "Three quick questions after every lesson, with the reason behind each answer." },
  { icon: "📖", title: "Build your playbook", text: "Every new word goes into your own glossary. Review mixes bring back what you missed." },
  { icon: "⭐", title: "Level up", text: "Earn XP and keep a daily streak, from Rookie to Hall of Famer. Saved on this device." },
];

type Mode = "play" | "learn";
const MODE_KEY = "deepbag.mode.v1";

function LearnPanel() {
  const [p, setP] = useState<LearnProgress | null>(null);
  useEffect(() => setP(loadLearn()), []);
  const done = p?.done ?? {};
  const finished = ALL_LESSONS.filter((l) => l.id in done).length;
  const nextUp = ALL_LESSONS.find((l) => !(l.id in done));
  return (
    <div className="learn-panel">
      <div className="choice learn-choice">
        <div className="choice-icon" aria-hidden>📚</div>
        <h2>Learn basketball</h2>
        <p>Rules, plays, coaches, franchises and history. Not competitive, no timer. Great if you&apos;re new or want to understand the game deeper.</p>
        {p && finished > 0 && (
          <small className="muted">
            {levelFor(p.xp).name} · {finished}/{ALL_LESSONS.length} lessons done
          </small>
        )}
        <div className="row">
          <Link className="btn" href={nextUp ? `/learn/${nextUp.id}` : "/learn"}>
            {finished ? "Continue" : "Start the first lesson"}
          </Link>
          <Link className="btn secondary" href="/learn">All lessons</Link>
        </div>
      </div>
      <ul className="learn-tracks-mini">
        {TRACKS.map((t) => {
          const n = t.lessons.filter((l) => l.id in done).length;
          return (
            <li key={t.id} style={{ "--tc": t.color } as React.CSSProperties}>
              <Link href={`/learn/${(t.lessons.find((l) => !(l.id in done)) ?? t.lessons[0]).id}`}>
                <span className="track-level">{t.level}</span>
                <b>{t.title}</b>
                <small>{n}/{t.lessons.length} lessons</small>
              </Link>
            </li>
          );
        })}
      </ul>
    </div>
  );
}

function LiveCount() {
  const [s, setS] = useState<{ playing: number; courts: number } | null>(null);
  useEffect(() => {
    let dead = false;
    const load = () =>
      fetch("/api/stats")
        .then((r) => r.json())
        .then((j) => !dead && setS(j))
        .catch(() => {});
    load();
    const id = setInterval(load, 20000);
    return () => {
      dead = true;
      clearInterval(id);
    };
  }, []);
  if (!s) return <span className="live-count muted">&nbsp;</span>;
  const title = s.playing ? `${s.playing} playing on ${s.courts} ${s.courts === 1 ? "court" : "courts"}` : "No games right now";
  return (
    <span className="live-count" aria-live="polite" title={title}>
      <i className={s.playing ? "on" : ""} aria-hidden />
      {s.playing ? `${s.playing} playing now` : "Courts open"}
    </span>
  );
}

export default function Home() {
  const router = useRouter();
  const [profile, setProfile] = useState<Profile | null>(null);
  const [code, setCode] = useState("");
  const [editing, setEditing] = useState(false);
  const [mode, setModeState] = useState<Mode>("play");
  const [howOpen, setHowOpen] = useState(false);
  useEffect(() => {
    if (!howOpen) return;
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && setHowOpen(false);
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [howOpen]);

  useEffect(() => {
    const q = new URLSearchParams(window.location.search).get("mode");
    let m: Mode = "play";
    if (q === "learn" || q === "play") m = q;
    else {
      try {
        if (localStorage.getItem(MODE_KEY) === "learn") m = "learn";
      } catch {}
    }
    setModeState(m);
  }, []);
  const setMode = (m: Mode) => {
    setModeState(m);
    try {
      localStorage.setItem(MODE_KEY, m);
    } catch {}
    const url = new URL(window.location.href);
    if (m === "learn") url.searchParams.set("mode", "learn");
    else url.searchParams.delete("mode");
    window.history.replaceState(null, "", url);
  };

  useEffect(() => {
    const p = loadProfile();
    setProfile(p ?? defaultProfile());
    setEditing(!p);
  }, []);

  const ready = !!profile && profile.nickname.trim().length > 0;
  const go = (target: string) => {
    if (!profile) return;
    saveProfile({ ...profile, nickname: profile.nickname.trim() });
    router.push(`/r/${target}`);
  };

  return (
    <main className={`home2 ${editing || !ready ? "editing" : ""}`}>
      <header className="home-top">
        <Logo size={26} />
        <LiveCount />
      </header>

      <section className="hero">
        <HomeCourt />
        <div className="hero-copy">
          {mode === "learn" ? (
            <>
              <h1>New to basketball? Learn it here.</h1>
              <p>Short lessons from &ldquo;what is a foul&rdquo; to pick-and-roll coverages, plus teams, coaches and history.</p>
            </>
          ) : (
            <>
              <h1>Name players. Pass the ball. Don&apos;t get caught.</h1>
              <p>Live NBA trivia for 2 to 8 friends. One link, no accounts, about 7 minutes.</p>
            </>
          )}
        </div>
      </section>

      <section className="play" aria-label="Play">
        <div className="mode-switch" role="tablist" aria-label="Mode">
          <button role="tab" aria-selected={mode === "play"} className={mode === "play" ? "on" : ""} onClick={() => setMode("play")}>
            🏆 Play with friends
          </button>
          <button role="tab" aria-selected={mode === "learn"} className={mode === "learn" ? "on is-learn" : ""} onClick={() => setMode("learn")}>
            📚 Learn basketball
          </button>
        </div>
        {mode === "learn" ? <LearnPanel /> : <>
        {profile &&
          (editing || !ready ? (
            <div className="you-edit">

              <ProfileEditor value={profile} onChange={setProfile} />
              {ready && editing && (
                <button className="btn small secondary" onClick={() => { saveProfile({ ...profile, nickname: profile.nickname.trim() }); setEditing(false); }}>
                  Done
                </button>
              )}
            </div>
          ) : (
            <button className="card row you-card" onClick={() => setEditing(true)}>
              <PixelAvatar avatar={profile.avatar} jersey={profile.jerseyColor} number={profile.jerseyNumber} crop="head" scale={2} />
              <span style={{ flex: 1 }}>
                <small className="muted">Playing as</small>
                <br />
                <b>{profile.nickname}</b>
              </span>
              <span className="edit-link">Edit</span>
            </button>
          ))}

        <div className="choices">
          <div className="choice create">
            <div className="choice-icon" aria-hidden>🏀</div>
            <h2>Start a new game</h2>
            <p>Get a link for your friends. Alone? Add practice bots.</p>
            <button className="btn" disabled={!ready} onClick={() => go("new")}>
              Create a game
            </button>
          </div>
          <div className="or" aria-hidden><span>or</span></div>
          <div className="choice join">
            <div className="choice-icon" aria-hidden>🤝</div>
            <h2>Join a friend&apos;s game</h2>
            <p>Open their link, or type the 4-letter room code.</p>
            <form
              className="row"
              onSubmit={(e) => {
                e.preventDefault();
                if (ready && code.trim().length >= 4) go(code.trim().toUpperCase());
              }}
            >
              <input
                className="field code-field"
                aria-label="Room code"
                placeholder="ABCD"
                value={code}
                maxLength={4}
                autoCapitalize="characters"
                onChange={(e) => setCode(e.target.value.toUpperCase().replace(/[^A-Z]/g, ""))}
              />
              <button className="btn secondary" type="submit" disabled={!ready || code.length < 4}>
                Join
              </button>
            </form>
          </div>
        </div>
        {!ready && <p className="hint">Add a nickname first, then start or join.</p>}
        </>}
      </section>

      <section className={`how ${howOpen ? "open" : ""}`} aria-label={mode === "learn" ? "How learning works" : "How to win"}>
        <div className="how-steps">
          <h2>{mode === "learn" ? "How it works" : "Get started"}</h2>
          <ol>
            {(mode === "learn" ? LEARN_STEPS : STEPS).map((t, i) => (
              <li key={t}><b>{i + 1}</b><span>{t}</span></li>
            ))}
          </ol>
        </div>
        <button className="how-toggle" onClick={() => setHowOpen(true)} aria-expanded={howOpen}>
          {mode === "learn" ? "More about Learn" : "All the rules"} <span aria-hidden>›</span>
        </button>
        <div className="how-body" onClick={(e) => e.target === e.currentTarget && setHowOpen(false)}>
        <div className="how-sheet" role="dialog" aria-modal="true" aria-label={mode === "learn" ? "How learning works" : "How to win"}>
        <h2>{mode === "learn" ? "How learning works" : "How to win"}
          <button className="how-close" onClick={() => setHowOpen(false)} aria-label="Close">✕</button>
        </h2>
        <ol className={mode === "learn" ? "four" : ""}>
          {(mode === "learn" ? LEARN_HOW : HOW).map((h) => (
            <li key={h.title}>
              <span className="how-icon" aria-hidden>{h.icon}</span>
              <span>
                <b>{h.title}</b>
                <br />
                {h.text}
              </span>
            </li>
          ))}
        </ol>
        <p className="footnote">
          Player data: <a href="https://github.com/sportsdataverse/hoopR-nba-data">hoopR-nba-data</a> (CC BY 4.0) and Wikipedia (CC BY-SA 4.0). Not affiliated with the NBA.
        </p>
        </div>
        </div>
      </section>
    </main>
  );
}
