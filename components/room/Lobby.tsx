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
    <footer className="dock lobby-dock">
      <div className="card lobby-card">
        <div className="invite">
          <div className="invite-title">Invite friends · code <b>{view.code}</b></div>
          <div className="invite-link">
            <span>{link}</span>
            <button className="btn small" onClick={copy}>{copied ? "Copied!" : "Copy link"}</button>
            <button className="btn small secondary" onClick={onInvite} aria-label="Share link">Share</button>
          </div>
        </div>
        <div className="lobby-controls">
          <div className="court-pick">
            <label className="label" htmlFor="court">Court</label>
            {isHost ? (
              <select id="court" className="field" value={view.courtSetting} onChange={(e) => onCourt(e.target.value as CourtSetting)}>
                <option value="random">🎲 Random each round</option>
                {COURTS.map((c) => (
                  <option key={c.id} value={c.id}>{c.label}</option>
                ))}
              </select>
            ) : (
              <span>{view.courtSetting === "random" ? "🎲 Random each round" : courtLabel(view.courtSetting)}</span>
            )}
          </div>
          {isHost && view.people.filter((p) => p.seated && p.connected).length < 8 && (
            <button
              className="btn small secondary add-bot"
              onClick={async () => {
                const a = await onAddBot();
                setErr(a.ok ? null : a.error ?? "Could not add a bot");
              }}
            >
              + Add practice bot
            </button>
          )}
        </div>
        <div className="people-head">
          <span className="label">On the court ({view.people.filter((p) => p.seated).length}/8)</span>
          <button className="linkish" onClick={() => { setDraft(profile); setEditing(true); }}>Change my look</button>
        </div>
        <div className="people">
          {view.people.map((p) => (
            <div key={p.id} className={`person ${p.connected ? "" : "offline"}`}>
              <PixelAvatar avatar={p.avatar} jersey={p.jerseyColor} number={p.jerseyNumber} crop="head" scale={1} />
              <span className="nick">{p.nickname}{p.id === view.you ? " (you)" : ""}</span>
              <span className="tags">
                {p.bot ? "Bot" : p.id === view.hostId ? "Host" : ""}{!p.connected ? " · away" : ""}{p.wins ? ` · ${p.wins}W` : ""}{!p.seated ? " · watching" : ""}
              </span>
              {p.bot && isHost && (
                <button className="bot-x" aria-label={`Remove ${p.nickname}`} onClick={async () => { const a = await onRemoveBot(p.id); setErr(a.ok ? null : a.error ?? "Could not remove"); }}>✕</button>
              )}
            </div>
          ))}
        </div>
      </div>
      {editing && (
        <div className="sheet-wrap" onClick={(e) => e.target === e.currentTarget && setEditing(false)}>
          <div className="sheet" role="dialog" aria-modal="true" aria-label="Change my look">
            <h2>Change my look <button className="how-close" onClick={() => setEditing(false)} aria-label="Close">✕</button></h2>
            <ProfileEditor value={draft} onChange={setDraft} />
            <button className="btn" style={{ width: "100%", marginTop: 10 }} onClick={() => { setProfile(draft); setEditing(false); }}>Save look</button>
          </div>
        </div>
      )}
      <p className="lobby-hint">
        {connected.length < 2 ? "Send the link, or add a practice bot to play now." : "Name a player to pass. Deep cuts score more."}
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
