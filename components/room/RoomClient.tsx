"use client";
import dynamic from "next/dynamic";
import Link from "next/link";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { ProfileEditor } from "@/components/ProfileEditor";
import { Court2D } from "@/components/court/Court2D";
import { setMuted, sfx, unlockAudio } from "@/lib/sound";
import { defaultProfile, loadProfile, loadSettings, saveProfile, saveSettings, type Settings } from "@/lib/storage";
import { HEAT_LABEL, heatLevel, useNow } from "@/lib/useNow";
import { useRoom } from "@/lib/useRoom";
import { PASS_LABEL, tierFor } from "@/src/shared/passes";
import { EMOTES, type PersonView, type Profile, type RoomEvent } from "@/src/shared/protocol";
import { Dock } from "./Dock";
import { Lobby } from "./Lobby";
import { Recap } from "./Recap";
import { Results } from "./Results";
import { TakenDrawer } from "./TakenDrawer";

const Court3D = dynamic(() => import("@/components/court/Court3D"), { ssr: false, loading: () => null });

function hasWebGL(): boolean {
  try {
    const c = document.createElement("canvas");
    return !!(c.getContext("webgl2") || c.getContext("webgl"));
  } catch {
    return false;
  }
}

export interface Banner {
  id: number;
  big: string;
  sub?: string;
}

export default function RoomClient({ code }: { code: string }) {
  const [profile, setProfile] = useState<Profile | null>(null);
  const [draft, setDraft] = useState<Profile | null>(null);
  const [settings, setSettings] = useState<Settings | null>(null);
  const [webgl, setWebgl] = useState(true);

  useEffect(() => {
    const p = loadProfile();
    if (p?.nickname) setProfile(p);
    else setDraft(p ?? defaultProfile());
    const s = loadSettings();
    setSettings(s);
    setMuted(s.muted);
    setWebgl(hasWebGL());
  }, []);

  const onCreated = useCallback((c: string) => window.history.replaceState(null, "", `/r/${c}`), []);
  const room = useRoom(code, profile, onCreated);
  const { view } = room;

  if (!profile) {
    return (
      <main className="home">
        <h1>
          Deep <span>Bag</span>
        </h1>
        <p className="tag">{code === "new" ? "Set up your player, then invite friends." : `Joining room ${code}`}</p>
        <div className="stack">
          {draft && <ProfileEditor value={draft} onChange={setDraft} />}
          <button
            className="btn"
            disabled={!draft?.nickname.trim()}
            onClick={() => {
              if (!draft) return;
              const p = { ...draft, nickname: draft.nickname.trim() };
              saveProfile(p);
              unlockAudio();
              setProfile(p);
            }}
          >
            Get on the court
          </button>
        </div>
      </main>
    );
  }

  if (room.conn === "error") {
    return (
      <main className="home">
        <h1>
          Deep <span>Bag</span>
        </h1>
        <div className="card stack" style={{ textAlign: "center" }}>
          <p>{room.error}</p>
          <Link className="btn" href="/">Back home</Link>
        </div>
      </main>
    );
  }

  if (!view || !settings) {
    return (
      <main className="home">
        <p className="tag" style={{ marginTop: "40vh" }}>Walking onto the court…</p>
      </main>
    );
  }

  return <RoomScreen room={room} settings={settings} setSettings={setSettings} webgl={webgl} profile={profile} setProfile={setProfile} />;
}

function RoomScreen({
  room,
  settings,
  setSettings,
  webgl,
  profile,
  setProfile,
}: {
  room: ReturnType<typeof useRoom>;
  settings: Settings;
  setSettings: (s: Settings) => void;
  webgl: boolean;
  profile: Profile;
  setProfile: (p: Profile) => void;
}) {
  const view = room.view!;
  const t = useNow(room.now, 100);
  const m = view.match;
  const r = m?.round;
  const people = useMemo(() => new Map(view.people.map((p) => [p.id, p])), [view.people]);
  const nick = useCallback((id: string | null | undefined) => (id ? people.get(id)?.nickname ?? "Someone" : ""), [people]);
  const me = view.you;
  const seated = !!m?.order.includes(me);
  const [banner, setBanner] = useState<Banner | null>(null);
  const [ticker, setTicker] = useState<{ id: number; text: string; who: string }[]>([]);
  const [emotes, setEmotes] = useState<{ id: number; from: string; emote: string; x: number }[]>([]);
  const [showTaken, setShowTaken] = useState(false);
  const [showDef, setShowDef] = useState(false);
  const [skipRecapRound, setSkipRecapRound] = useState<number | null>(null);
  const [showMenu, setShowMenu] = useState(false);
  const bannerTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const seen = useRef(0);

  const flash = useCallback((b: Omit<Banner, "id">, ms = 1600) => {
    if (bannerTimer.current) clearTimeout(bannerTimer.current);
    setBanner({ ...b, id: Date.now() });
    bannerTimer.current = setTimeout(() => setBanner(null), ms);
  }, []);

  useEffect(() => {
    return room.onEvent((e: RoomEvent) => {
      seen.current++;
      switch (e.kind) {
        case "pass": {
          const tier = tierFor(e.points);
          setTicker((tk) => [...tk.slice(-3), { id: e.seq, text: e.name, who: nick(e.from) }]);
          setTimeout(() => setTicker((tk) => tk.filter((x) => x.id !== e.seq)), 6000);
          flash({ big: e.name, sub: `${nick(e.from)} · ${e.points} pts · ${PASS_LABEL[e.passType]}` });
          if (tier.label === "Legendary") sfx.legendary();
          else sfx.accept();
          sfx.whoosh();
          if (e.passType === "bounce") sfx.thump(0.3);
          setTimeout(() => sfx.catch(), Math.max(0, e.catchAt - room.now()));
          break;
        }
        case "openingTimeout":
          sfx.reject();
          flash({ big: `${nick(e.seat)} ran out of time`, sub: "Empty chair this round" });
          break;
        case "hotStart":
          flash({ big: "Hot ball!", sub: "The clock is hidden now. Keep it moving." }, 1800);
          break;
        case "finalLap":
          flash({ big: "Final lap", sub: "Everyone gets one more pass" }, 1800);
          break;
        case "buzzer":
          if (e.reason === "caught") {
            sfx.buzzer();
            flash({ big: `${nick(e.holder)} got caught!`, sub: e.lostName ? `Loses ${e.lostName}` : "No pick to lose" }, 2400);
          } else {
            sfx.cheer();
            flash({ big: e.reason === "finalLapComplete" ? "Everyone survived!" : e.reason === "poolExhausted" ? "Pool exhausted!" : "Round over", sub: "Picks banked" }, 2200);
          }
          break;
        case "roundPreview":
          sfx.pop();
          break;
        case "reaction": {
          const x = 15 + Math.random() * 70;
          setEmotes((es) => [...es.slice(-8), { id: e.seq, from: nick(e.from), emote: e.emote, x }]);
          setTimeout(() => setEmotes((es) => es.filter((z) => z.id !== e.seq)), 1700);
          break;
        }
        case "matchEnd":
          sfx.cheer();
          break;
      }
    });
  }, [room, nick, flash]);

  // Heartbeat + dribble tempo as heat builds.
  const heat = r?.stage === "hot" ? heatLevel(r.hotStartedAt, t) : 0;
  useEffect(() => {
    if (!heat || settings.muted) return;
    const id = setInterval(() => (heat >= 3 ? sfx.heartbeat() : sfx.dribble()), Math.max(320, 1100 - heat * 160));
    return () => clearInterval(id);
  }, [heat, settings.muted]);

  const toggle = (k: keyof Settings) => {
    const s = { ...settings, [k]: !settings[k] };
    setSettings(s);
    saveSettings(s);
    if (k === "muted") setMuted(s.muted);
  };

  const invite = async () => {
    const url = `${window.location.origin}/r/${view.code}`;
    try {
      if (navigator.share) await navigator.share({ title: "Deep Bag pickup", text: `Run it with me. Room ${view.code}`, url });
      else {
        await navigator.clipboard.writeText(url);
        flash({ big: "Link copied", sub: url }, 1400);
      }
    } catch {
      /* share cancelled */
    }
  };

  const stageMode = settings.lowGraphics || !webgl ? "2d" : "3d";
  const inRecap = view.phase === "recap" && r && skipRecapRound !== r.index;
  const preview = r?.stage === "preview" && view.phase === "preview";

  return (
    <div className={`room ${settings.reducedMotion ? "reduced" : ""}`} onPointerDown={unlockAudio}>
      {m?.paused && (
        <div className="paused-banner" role="status">
          Waiting for friends to reconnect… {m.aloneUntil ? Math.max(0, Math.ceil((m.aloneUntil - t) / 1000)) : ""}s
        </div>
      )}
      <header className="topbar">
        <div className="meta">
          <span className="row" style={{ gap: 6 }}>
            {r && view.phase !== "results" ? <span className="round-pill">Round {r.index + 1}/{r.total}</span> : <span className="round-pill">Room {view.code}</span>}
            <span>{r && view.phase !== "results" ? r.family : `${view.people.filter((p) => p.connected).length} on court`}</span>
          </span>
          <span className="row" style={{ gap: 6 }}>
            {m && <button className="icon-btn" onClick={() => setShowTaken(true)} aria-label="Taken names">📋 {r?.taken.length ?? 0}</button>}
            <button className="icon-btn" onClick={() => toggle("muted")} aria-label={settings.muted ? "Unmute" : "Mute"}>{settings.muted ? "🔇" : "🔊"}</button>
            <button className="icon-btn" onClick={() => setShowMenu((v) => !v)} aria-label="Settings" aria-expanded={showMenu}>⚙️</button>
          </span>
        </div>
        {r && view.phase !== "results" && view.phase !== "lobby" ? (
          <button className="prompt" onClick={() => setShowDef((v) => !v)} aria-expanded={showDef}>
            {r.prompt}
            <small>{showDef ? r.definition : `Tap for the exact rule · ${view.coverageLabel}`}</small>
          </button>
        ) : null}
        {showMenu && (
          <div className="card" style={{ position: "absolute", right: 12, top: "100%", zIndex: 20, display: "grid", gap: 8, minWidth: 220 }}>
            <label className="row"><input type="checkbox" checked={settings.reducedMotion} onChange={() => toggle("reducedMotion")} /> Reduced motion</label>
            <label className="row"><input type="checkbox" checked={settings.lowGraphics || !webgl} disabled={!webgl} onChange={() => toggle("lowGraphics")} /> Lightweight 2D court</label>
            <button className="btn small secondary" onClick={invite}>Invite friends</button>
            <small style={{ color: "var(--muted)" }}>Data v{view.dataVersion} · {view.coverageLabel}. Points are an estimated Deep Bag score, not crowd data.</small>
          </div>
        )}
      </header>

      <section className="stage" aria-label="Court">
        {stageMode === "3d" ? (
          <Court3D view={view} now={room.now} onEvent={room.onEvent} reducedMotion={settings.reducedMotion} onWebglFail={() => toggle("lowGraphics")} />
        ) : (
          <Court2D view={view} now={room.now} onEvent={room.onEvent} />
        )}
        <div className="ticker" aria-live="polite">
          {ticker.map((x) => (
            <div className="item" key={x.id}>
              <b>{x.text}</b> · {x.who}
            </div>
          ))}
        </div>
        {banner && (
          <div className="banner" key={banner.id} role="status">
            <div className="big">{banner.big}</div>
            {banner.sub && <div className="sub">{banner.sub}</div>}
          </div>
        )}
        {emotes.map((e) => (
          <div key={e.id} className="emote-float" style={{ left: `${e.x}%`, bottom: "8%" }}>
            {e.emote} <small style={{ fontSize: 11 }}>{e.from}</small>
          </div>
        ))}
        {preview && r && (
          <div className="overlay center" style={{ background: "#0007" }}>
            <div className="card preview-card">
              {r.index === 0 && <div className="rule">Name a player to pass. Your latest pick counts. Get caught with the ball and lose that pick.</div>}
              <div style={{ color: "var(--muted)", fontWeight: 800, marginBottom: 6 }}>Round {r.index + 1} · {r.family}</div>
              <div className="q">{r.prompt}</div>
              <div style={{ color: "var(--muted)", fontSize: 13, marginTop: 8 }}>{view.coverageLabel}</div>
            </div>
          </div>
        )}
      </section>

      {view.phase === "lobby" ? (
        <Lobby view={view} onStart={room.start} onInvite={invite} profile={profile} setProfile={(p) => { setProfile(p); saveProfile(p); room.updateProfile(p); }} />
      ) : view.phase === "results" ? (
        <Results view={view} nick={nick} people={people} onReady={room.ready} onStart={room.start} onDispute={room.dispute} />
      ) : (
        <Dock view={view} t={t} nick={nick} seated={seated} heat={heat} heatLabel={HEAT_LABEL[heat]} room={room} emotes={EMOTES} />
      )}

      {inRecap && r && m && (
        <Recap view={view} nick={nick} people={people} t={t} onSkip={() => setSkipRecapRound(r.index)} onDispute={room.dispute} />
      )}
      {showTaken && r && <TakenDrawer round={r} nick={nick} onClose={() => setShowTaken(false)} />}
    </div>
  );
}

export type Nick = (id: string | null | undefined) => string;
export type People = Map<string, PersonView>;
