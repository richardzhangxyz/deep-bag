"use client";
import { PixelAvatar } from "@/components/PixelAvatar";
import { useState } from "react";
import { ProfileEditor } from "@/components/ProfileEditor";
import { COURTS, courtLabel, type CourtSetting } from "@/src/shared/courts";
import type { Profile, RoomView } from "@/src/shared/protocol";

export function Lobby({
  view,
  onStart,
  onInvite,
  onAddBot,
  onRemoveBot,
  onCourt,
  profile,
  setProfile,
}: {
  onCourt: (c: CourtSetting) => void;
  view: RoomView;
  onStart: () => Promise<{ ok: boolean; error?: string }>;
  onInvite: () => void;
  onAddBot: () => Promise<{ ok: boolean; error?: string }>;
  onRemoveBot: (id: string) => Promise<{ ok: boolean; error?: string }>;
  profile: Profile;
  setProfile: (p: Profile) => void;
}) {
  const [err, setErr] = useState<string | null>(null);
  const [editing, setEditing] = useState(false);
  const [draft, setDraft] = useState(profile);
  const [copied, setCopied] = useState(false);
  const link = typeof window !== "undefined" ? `${window.location.host}/r/${view.code}` : `/r/${view.code}`;
  const copy = async () => {
    try {
      await navigator.clipboard.writeText(`${window.location.origin}/r/${view.code}`);
      setCopied(true);
      setTimeout(() => setCopied(false), 1800);
    } catch {
      onInvite();
    }
  };
  const isHost = view.hostId === view.you;
  const connected = view.people.filter((p) => p.connected);
  return (
    <footer className="dock">
      <div className="card" style={{ display: "grid", gap: 10, maxHeight: "48dvh", overflowY: "auto" }}>
        <div className="invite">
          <div className="invite-title">Invite friends to this game</div>
          <p className="invite-sub">Send them this link. Opening it puts them right on your court.</p>
          <div className="invite-link">
            <span>{link}</span>
            <button className="btn small" onClick={copy}>{copied ? "Copied!" : "Copy link"}</button>
          </div>
          <div className="row" style={{ justifyContent: "space-between", flexWrap: "wrap", gap: 8 }}>
            <span className="invite-code">Or they enter code <b>{view.code}</b> on the home page</span>
            <button className="btn small secondary" onClick={onInvite}>Share…</button>
          </div>
        </div>
        <div className="court-pick">
          <label className="label" htmlFor="court" style={{ margin: 0 }}>Court</label>
          {isHost ? (
            <select id="court" className="field" value={view.courtSetting} onChange={(e) => onCourt(e.target.value as CourtSetting)}>
              <option value="random">🎲 Random (new court every round)</option>
              {COURTS.map((c) => (
                <option key={c.id} value={c.id}>{c.label}</option>
              ))}
            </select>
          ) : (
            <span>{view.courtSetting === "random" ? "🎲 Random (new court every round)" : courtLabel(view.courtSetting)}</span>
          )}
        </div>
        <div className="label" style={{ margin: 0 }}>On the court ({view.people.filter((p) => p.seated).length}/8)</div>
        <div className="people">
          {view.people.map((p) => (
            <div key={p.id} className={`person ${p.connected ? "" : "offline"}`}>
              <PixelAvatar avatar={p.avatar} jersey={p.jerseyColor} number={p.jerseyNumber} crop="head" scale={2} />
              <span className="jersey-num" style={{ background: p.jerseyColor }}>{p.jerseyNumber}</span>
              <span className="nick">{p.nickname}{p.id === view.you ? " (you)" : ""}</span>
              <span className="tags">
                {p.bot ? "Bot" : p.id === view.hostId ? "Host" : ""} {!p.connected ? "· away" : ""} {p.wins ? `· ${p.wins}W` : ""} {!p.seated ? "· watching" : ""}
              </span>
              {p.bot && isHost && (
                <button className="btn small ghost bot-x" aria-label={`Remove ${p.nickname}`} onClick={async () => { const a = await onRemoveBot(p.id); setErr(a.ok ? null : a.error ?? "Could not remove"); }}>✕</button>
              )}
            </div>
          ))}
        </div>
        {isHost && view.people.filter((p) => p.seated && p.connected).length < 8 && (
          <button
            className="btn small secondary"
            onClick={async () => {
              const a = await onAddBot();
              setErr(a.ok ? null : a.error ?? "Could not add a bot");
            }}
          >
            + Add practice bot
          </button>
        )}
        {editing ? (
          <>
            <ProfileEditor value={draft} onChange={setDraft} />
            <button className="btn small" onClick={() => { setProfile(draft); setEditing(false); }}>Save look</button>
          </>
        ) : (
          <button className="btn small ghost" onClick={() => { setDraft(profile); setEditing(true); }}>Change jersey or avatar</button>
        )}
      </div>
      <p className="lobby-hint">
        {connected.length < 2 ? "Send the link to a friend, or add a practice bot to play now." : "Name a player to pass. Deeper cuts score more. Don't get caught holding the ball."}
      </p>
      {isHost ? (
        <button
          className="btn"
          disabled={connected.length < 2}
          onClick={async () => {
            const a = await onStart();
            setErr(a.ok ? null : a.error ?? "Could not start");
          }}
        >
          {connected.length < 2 ? "Waiting for at least 1 friend…" : `Tip off with ${Math.min(8, connected.length)}`}
        </button>
      ) : (
        <div className="btn secondary" style={{ textAlign: "center" }}>Waiting for the host to tip off…</div>
      )}
      {err && <div className="feedback bad">{err}</div>}
    </footer>
  );
}
