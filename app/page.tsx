"use client";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { HomeCourt } from "@/components/HomeCourt";
import { Logo } from "@/components/Logo";
import { PixelAvatar } from "@/components/PixelAvatar";
import { ProfileEditor } from "@/components/ProfileEditor";
import { defaultProfile, loadProfile, saveProfile } from "@/lib/storage";
import type { Profile } from "@/src/shared/protocol";

const HOW = [
  { icon: "🏀", title: "5 rounds, 5 NBA prompts", text: "Everyone sees the same prompt, like “Name a teammate of Chris Paul.”" },
  { icon: "🗣️", title: "Name a player to pass", text: "When the ball reaches you, type a player who fits. That pass is your pick for the round." },
  { icon: "💎", title: "Deep cuts score big", text: "Stars are worth a few points. Players nobody remembers are worth up to 99." },
  { icon: "⏱️", title: "Don't get caught", text: "After the first lap the clock is hidden. Holding the ball at the buzzer? You score 0 that round." },
  { icon: "❌", title: "Wrong names cost 2", text: "Guessing a player who doesn't fit loses a couple of points." },
  { icon: "🏆", title: "Most points wins", text: "Add up your 5 picks. The biggest total has the Deepest Bag." },
];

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
  return (
    <span className="live-count" aria-live="polite">
      <i className={s.playing ? "on" : ""} aria-hidden />
      {s.playing
        ? `${s.playing} ${s.playing === 1 ? "person" : "people"} playing now on ${s.courts} ${s.courts === 1 ? "court" : "courts"}`
        : "Courts are open. Be the first one on."}
    </span>
  );
}

export default function Home() {
  const router = useRouter();
  const [profile, setProfile] = useState<Profile | null>(null);
  const [code, setCode] = useState("");
  const [editing, setEditing] = useState(false);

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
    <main className="home2">
      <header className="home-top">
        <Logo size={26} />
        <LiveCount />
      </header>

      <section className="hero">
        <HomeCourt />
        <div className="hero-copy">
          <h1>Name players. Pass the ball. Don&apos;t get caught.</h1>
          <p>A live NBA trivia game for 2 to 8 friends. Send one link, no accounts, a game takes about 7 minutes.</p>
        </div>
      </section>

      <section className="play" aria-label="Play">
        {profile &&
          (editing || !ready ? (
            <div className="you-edit">
              <div className="step-title"><b>1</b> Pick your player</div>
              <ProfileEditor value={profile} onChange={setProfile} />
              {ready && editing && (
                <button className="btn small secondary" onClick={() => { saveProfile({ ...profile, nickname: profile.nickname.trim() }); setEditing(false); }}>
                  Done
                </button>
              )}
            </div>
          ) : (
            <button className="card row you-card" onClick={() => setEditing(true)}>
              <PixelAvatar avatar={profile.avatar} jersey={profile.jerseyColor} number={profile.jerseyNumber} crop="bust" scale={2} />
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
            <p>You&apos;ll get a link to send your friends. Playing alone? Add practice bots in the lobby.</p>
            <button className="btn" disabled={!ready} onClick={() => go("new")}>
              Create a game
            </button>
          </div>
          <div className="or" aria-hidden><span>or</span></div>
          <div className="choice join">
            <div className="choice-icon" aria-hidden>🤝</div>
            <h2>Join a friend&apos;s game</h2>
            <p>Got a link? Just open it. Otherwise type the 4-letter room code your friend sees.</p>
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
      </section>

      <section className="how" aria-label="How to win">
        <h2>How to win</h2>
        <ol>
          {HOW.map((h) => (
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
      </section>

      <footer className="footnote">
        Player data: <a href="https://github.com/sportsdataverse/hoopR-nba-data">hoopR-nba-data</a> (CC BY 4.0) and Wikipedia (CC BY-SA 4.0). Not affiliated with the NBA.
      </footer>
    </main>
  );
}
