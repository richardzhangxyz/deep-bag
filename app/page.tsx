"use client";
import { PixelAvatar } from "@/components/PixelAvatar";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { ProfileEditor } from "@/components/ProfileEditor";
import { defaultProfile, loadProfile, saveProfile } from "@/lib/storage";
import type { Profile } from "@/src/shared/protocol";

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

  if (!profile) return <main className="home" />;
  const ready = profile.nickname.trim().length > 0;
  const go = (target: string) => {
    saveProfile({ ...profile, nickname: profile.nickname.trim() });
    router.push(`/r/${target}`);
  };

  return (
    <main className="home">
      <h1>
        Deep <span>Bag</span>
      </h1>
      <p className="tag">Everyone thinks they know ball. Prove it.</p>
      <div className="stack">
        {editing || !ready ? (
          <ProfileEditor value={profile} onChange={setProfile} />
        ) : (
          <button className="card row" style={{ textAlign: "left", border: "1px solid var(--line)" }} onClick={() => setEditing(true)}>
            <PixelAvatar avatar={profile.avatar} jersey={profile.jerseyColor} number={profile.jerseyNumber} crop="bust" scale={2} />
            <span style={{ flex: 1 }}>
              <b>{profile.nickname}</b>
              <br />
              <small style={{ color: "var(--muted)" }}>Tap to change jersey or avatar</small>
            </span>
          </button>
        )}
        <button className="btn" disabled={!ready} onClick={() => go("new")}>
          Create Pickup
        </button>
        <form
          className="row"
          onSubmit={(e) => {
            e.preventDefault();
            if (ready && code.trim().length >= 4) go(code.trim().toUpperCase());
          }}
        >
          <input
            className="field"
            aria-label="Room code"
            placeholder="Room code"
            value={code}
            maxLength={4}
            autoCapitalize="characters"
            onChange={(e) => setCode(e.target.value.toUpperCase().replace(/[^A-Z]/g, ""))}
            style={{ textTransform: "uppercase", letterSpacing: "0.2em" }}
          />
          <button className="btn secondary" type="submit" disabled={!ready || code.length < 4}>
            Join
          </button>
        </form>
      </div>
      <p className="footnote">
        2–8 friends, one link, no accounts. Name a player to pass the ball. Your latest pick counts. Get caught with the ball and lose that pick.
        <br />
        Player data: <a href="https://github.com/sportsdataverse/hoopR-nba-data">hoopR-nba-data</a> (CC BY 4.0) and Wikipedia (CC BY-SA 4.0).
        Not affiliated with the NBA.
      </p>
    </main>
  );
}
