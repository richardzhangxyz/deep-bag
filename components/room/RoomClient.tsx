"use client";
import dynamic from "next/dynamic";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { BallMark, Logo } from "@/components/Logo";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { ProfileEditor } from "@/components/ProfileEditor";
import { setMood, startMusic, stopMusic } from "@/lib/music";
import { setMuted, sfx, unlockAudio } from "@/lib/sound";
import { defaultProfile, loadProfile, loadSettings, saveProfile, saveSettings, type Settings } from "@/lib/storage";
import { heatLevel, useNow } from "@/lib/useNow";
import { useRoom } from "@/lib/useRoom";
import { PASS_LABEL, tierFor } from "@/src/shared/passes";
import { EMOTE_ICON, EMOTES, type PersonView, type Profile, type RoomEvent } from "@/src/shared/protocol";
import { Dock } from "./Dock";
import { CourtClock, RoundPips, TurnClock, courtClock, type LogItem } from "./Hud";
import { SHOT_LABEL, pickShot, roundWinners } from "@/components/court/shots";
import { Lobby } from "./Lobby";
import { Recap } from "./Recap";
import { Results } from "./Results";
import { TakenDrawer } from "./TakenDrawer";

const PixelCourt = dynamic(() => import("@/components/court/PixelCourt"), { ssr: false, loading: () => null });

export interface Banner {
  id: number;
  big: string;
  sub?: string;
  tone?: "tie";
}

export default function RoomClient({ code }: { code: string }) {
  const [profile, setProfile] = useState<Profile | null>(null);
  const [draft, setDraft] = useState<Profile | null>(null);
  const [settings, setSettings] = useState<Settings | null>(null);

  useEffect(() => {
    const p = loadProfile();
    if (p?.nickname) setProfile(p);
    else setDraft(p ?? defaultProfile());
    const s = loadSettings();
    setSettings(s);
    setMuted(s.muted);
  }, []);

  const onCreated = useCallback((c: string) => window.history.replaceState(null, "", `/r/${c}`), []);
  const room = useRoom(code, profile, onCreated);
  const { view } = room;

  if (!profile) {
    return (
      <main className="home">
        <div style={{ marginTop: 18 }}><Logo size={34} /></div>
        <p className="tag" style={{ marginTop: 14 }}>{code === "new" ? "Set up your player, then invite friends." : `Joining room ${code}`}</p>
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
        <div style={{ marginTop: 18, marginBottom: 18 }}><Logo size={34} /></div>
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
        <div style={{ marginTop: "34vh" }}><Logo size={30} /></div>
        <p className="tag" style={{ marginTop: 16 }}>Walking onto the court…</p>
        <p className="footnote" style={{ marginTop: 0 }}>First visit in a while? The server can take up to a minute to wake up.</p>
      </main>
    );
  }

  return <RoomScreen room={room} settings={settings} setSettings={setSettings} profile={profile} setProfile={setProfile} />;
}

function RoomScreen({
  room,
  settings,
  setSettings,
  profile,
  setProfile,
}: {
  room: ReturnType<typeof useRoom>;
  settings: Settings;
  setSettings: (s: Settings) => void;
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
  const [showTaken, setShowTaken] = useState(false);
  const [showDef, setShowDef] = useState(false);
  const [showMenu, setShowMenu] = useState(false);
  const [confirmExit, setConfirmExit] = useState(false);
  const [log, setLog] = useState<LogItem[]>([]);
  const router = useRouter();
  const addLog = useCallback((it: Omit<LogItem, "id">) => setLog((l) => [...l.slice(-79), { ...it, id: Date.now() + Math.random() }]), []);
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
          setTicker((tk) => [...tk.slice(-1), { id: e.seq, text: e.name, who: nick(e.from) }]);
          setTimeout(() => setTicker((tk) => tk.filter((x) => x.id !== e.seq)), 15000);
          addLog({ kind: "pass", who: e.from, text: `passed with ${e.name}${e.replaced ? " (new pick)" : ""} ·`, pts: e.points });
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
          flash({ big: `${nick(e.seat)} ran out of time`, sub: "Out for this round · scores 0" });
          addLog({ kind: "out", who: e.seat, text: "ran out of time · 0 this round" });
          break;
        case "hotStart":
          flash({ big: "Hot ball!", sub: "The clock is hidden now. Keep it moving." }, 1800);
          addLog({ kind: "info", text: "🔥 Hot ball: the clock is hidden" });
          break;
        case "finalLap":
          flash({ big: "Final lap", sub: "Everyone gets one more pass" }, 1800);
          addLog({ kind: "info", text: "Final lap" });
          break;
        case "buzzer":
          if (e.reason === "caught") {
            sfx.buzzer();
            flash({ big: `${nick(e.holder)} got caught!`, sub: e.lostName ? `Loses ${e.lostName} · 0 this round` : "0 this round" }, 2400);
            addLog({ kind: "caught", who: e.holder ?? undefined, text: `got caught holding the ball${e.lostName ? `, loses ${e.lostName}` : ""}` });
          } else {
            sfx.cheer();
            flash({ big: e.reason === "finalLapComplete" ? "Everyone survived!" : e.reason === "poolExhausted" ? "Pool exhausted!" : "Round over", sub: "Picks banked" }, 2200);
          }
          break;
        case "roundPreview":
          sfx.pop();
          addLog({ kind: "info", text: `Round ${e.round + 1}: ${e.prompt}` });
          break;
        case "reaction":
          sfx.pop();
          addLog({ kind: "react", who: e.from, text: `${EMOTE_ICON[e.emote] ?? ""} ${e.emote}` });
          break;
        case "matchEnd":
          sfx.cheer();
          break;
      }
    });
  }, [room, nick, flash, addLog]);

  // Round winner: announce once the round ends (their shot plays on the court).
  const announced = useRef(-1);
  useEffect(() => {
    if (!r || r.stage !== "done" || view.phase === "results" || announced.current === r.index) return;
    announced.current = r.index;
    const wins = roundWinners(r, m!.order);
    if (!wins.length) return;
    const pk = r.live[wins[0]]!;
    // A tie is announced as the co-winners run in; a single winner when the shot drops.
    const delay = Math.max(0, (r.endedAt ?? room.now()) + (r.caught ? 1500 : 700) + (wins.length > 1 ? 200 : 1900) - room.now());
    const id = setTimeout(() => {
      if (wins.length > 1) {
        const names = wins.map((w) => nick(w));
        flash({ big: names.length === 2 ? `Tie! ${names.join(" & ")}` : `${names.length}-way tie!`, sub: `${names.length === 2 ? "Both" : "All"} banked ${pk.points} · round shared`, tone: "tie" }, 3000);
        addLog({ kind: "win", who: wins[0], text: `tied round ${r.index + 1} with ${names.slice(1).join(", ")} ·`, pts: pk.points });
        sfx.cheer();
      } else {
        const best = wins[0];
        flash({ big: `${nick(best)} wins the round!`, sub: `${SHOT_LABEL[pickShot(r.index, best, pk.points)]} · ${pk.name} · ${pk.points} pts` }, 2600);
        addLog({ kind: "win", who: best, text: `won round ${r.index + 1} with ${pk.name} ·`, pts: pk.points });
      }
    }, delay);
    return () => clearTimeout(id);
  }, [r, m, view.phase, nick, flash, addLog, room]);

  // Heartbeat + dribble tempo as heat builds.
  const heat = r?.stage === "hot" ? heatLevel(r.hotStartedAt, t) : 0;

  // Background music follows the game; it starts on the first tap (browser autoplay rules).
  const musicOn = settings.music && !settings.muted;
  useEffect(() => {
    setMood(view.phase === "results" ? "results" : view.phase === "lobby" ? "lobby" : r?.stage === "hot" ? "hot" : "game", heat);
  }, [view.phase, r?.stage, heat]);
  useEffect(() => {
    if (!musicOn) stopMusic();
    else startMusic(); // no-op until audio is unlocked
    return () => stopMusic();
  }, [musicOn]);
  useEffect(() => {
    if (!heat || settings.muted) return;
    const id = setInterval(() => sfx.dribble(), Math.max(600, 1100 - heat * 100));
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

  // Let the round-winner's shot play on the court before the recap sheet slides up.
  // A tie after a catch gets a little longer so its banner isn't covered.
  const tieAfterCatch = !!r && !!m && r.stage === "done" && !!r.caught && roundWinners(r, m.order).length > 1;
  const inRecap = view.phase === "recap" && r && t >= (r.endedAt ?? 0) + (tieAfterCatch ? 5000 : 4400);
  const exit = () => {
    room.leave();
    stopMusic();
    router.push("/");
  };
  const preview = r?.stage === "preview" && view.phase === "preview";

  return (
    <div className={`room ${settings.reducedMotion ? "reduced" : ""}`} onPointerDown={() => {
        unlockAudio();
        if (musicOn) startMusic();
      }}>
      {m?.paused && !m.manualPause && (
        <div className="paused-banner" role="status">
          Waiting for friends to reconnect… {m.aloneUntil ? Math.max(0, Math.ceil((m.aloneUntil - t) / 1000)) : ""}s
        </div>
      )}
      <header className="topbar">
        <div className="meta">
          <span className="row" style={{ gap: 8, minWidth: 0 }}>
            <Link href="/" className="mini-logo" aria-label="Deep Bag home" onClick={(e) => { e.preventDefault(); setConfirmExit(true); }}>
              <BallMark size={24} />
            </Link>
            {r && view.phase !== "results" && view.phase !== "lobby" ? <RoundPips index={r.index} total={r.total} /> : <span className="round-pill">Room {view.code}</span>}
          </span>
          <span className="row" style={{ gap: 6 }}>
            {m?.canPause && (
              <button className="icon-btn" onClick={() => void room.togglePause()} aria-label={m.manualPause ? "Resume" : "Pause"}>{m.manualPause ? "▶️" : "⏸️"}</button>
            )}
            {m && <button className="icon-btn" onClick={() => setShowTaken(true)} aria-label="Taken names and play-by-play">📋 {r?.taken.length ?? 0}</button>}
            <button className="icon-btn" onClick={() => toggle("muted")} aria-label={settings.muted ? "Unmute" : "Mute"}>{settings.muted ? "🔇" : "🔊"}</button>
            <button className="icon-btn" onClick={() => setShowMenu((v) => !v)} aria-label="Settings" aria-expanded={showMenu}>⚙️</button>
            <button className="icon-btn exit-btn" onClick={() => setConfirmExit(true)} aria-label="Exit game">Exit</button>
          </span>
        </div>
        {r && view.phase !== "results" && view.phase !== "lobby" ? (
          <>
            <button className="prompt" onClick={() => setShowDef((v) => !v)} aria-expanded={showDef}>
              <span className="prompt-family">{r.family}</span>
              {r.prompt}
              {showDef ? <small>{r.definition}</small> : <small className="rule-link">ⓘ Exact rule</small>}
            </button>
            <TurnClock view={view} t={t} nick={nick} />
          </>
        ) : null}
        {showMenu && (
          <div className="card menu-card">
            <label className="row"><input type="checkbox" checked={settings.music} onChange={() => toggle("music")} /> Background music</label>
            <label className="row"><input type="checkbox" checked={settings.reducedMotion} onChange={() => toggle("reducedMotion")} /> Reduced motion</label>
            <button className="btn small secondary" onClick={invite}>Invite friends</button>
            <button className="btn small ghost" onClick={() => setConfirmExit(true)}>Exit to home</button>
            <small style={{ color: "var(--muted)" }}>Data v{view.dataVersion} · {view.coverageLabel}. Points are an estimated Deep Bag score, not crowd data.</small>
          </div>
        )}
      </header>

      <section className={`stage ${(view.match && courtClock(view, t)?.tone === "danger") ? "urgent" : ""}`} aria-label="Court">
        <PixelCourt view={view} now={room.now} onEvent={room.onEvent} reducedMotion={settings.reducedMotion} />
        {view.match && <CourtClock view={view} t={t} />}
        <div className="ticker" aria-live="polite">
          {ticker.map((x) => (
            <div className="item" key={x.id}>
              <b>{x.text}</b> · {x.who}
            </div>
          ))}
        </div>
        {banner && (
          <div className={`banner ${banner.tone ?? ""}`} key={banner.id} role="status">
            <div className="big">{banner.big}</div>
            {banner.sub && <div className="sub">{banner.sub}</div>}
          </div>
        )}
        {preview && r && (
          <div className="overlay center" style={{ background: "#0007" }}>
            <div className="card preview-card">
              <div className="preview-round">Round {r.index + 1} of {r.total} · {r.family}</div>
              <div className="q">{r.prompt}</div>
              {r.index === 0 && (
                <ul className="rule">
                  <li>When the ball reaches you, name a player who fits.</li>
                  <li>Deeper cuts score more. Wrong names cost 2.</li>
                  <li>Holding the ball at the buzzer = 0 this round.</li>
                </ul>
              )}
              <div className="preview-go">Tip-off in {Math.max(0, Math.ceil((r.previewEndsAt - t) / 1000))}…</div>
            </div>
          </div>
        )}
      </section>

      {view.phase === "lobby" ? (
        <Lobby view={view} onStart={room.start} onAddBot={room.addBot} onRemoveBot={room.removeBot} onCourt={room.setCourt} onInvite={invite} profile={profile} setProfile={(p) => { setProfile(p); saveProfile(p); room.updateProfile(p); }} />
      ) : view.phase === "results" ? (
        <Results view={view} nick={nick} people={people} onReady={room.ready} onStart={room.start} onDispute={room.dispute} onExit={() => setConfirmExit(true)} />
      ) : (
        <Dock view={view} t={t} nick={nick} seated={seated} room={room} emotes={EMOTES} people={people} log={log} />
      )}

      {inRecap && r && m && (
        <Recap view={view} nick={nick} people={people} t={t} onSkip={room.skipRecap} onDispute={room.dispute} />
      )}
      {showTaken && r && <TakenDrawer round={r} nick={nick} log={log} people={people} onClose={() => setShowTaken(false)} />}
      {m?.manualPause && (
        <div className="overlay center pause-overlay">
          <div className="card pause-card">
            <div className="pause-title">Paused</div>
            <p>Take your time. The bots will wait.</p>
            <button className="btn" onClick={() => void room.togglePause()}>Resume</button>
          </div>
        </div>
      )}
      {confirmExit && (
        <div className="overlay center" onClick={() => setConfirmExit(false)}>
          <div className="card pause-card" onClick={(e) => e.stopPropagation()} role="dialog" aria-label="Exit game">
            <div className="pause-title">Leave this game?</div>
            <p>{m && view.phase !== "results" && seated ? "Your spot on the court will go empty for the rest of the game." : "You can come back with the same link."}</p>
            <div className="row" style={{ justifyContent: "center" }}>
              <button className="btn secondary" onClick={() => setConfirmExit(false)}>Stay</button>
              <button className="btn" onClick={exit}>Exit</button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

export type Nick = (id: string | null | undefined) => string;
export type People = Map<string, PersonView>;
