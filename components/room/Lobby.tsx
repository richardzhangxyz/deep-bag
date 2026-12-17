"use client";
import { PixelAvatar } from "@/components/PixelAvatar";
import { useState } from "react";
import { ProfileEditor } from "@/components/ProfileEditor";
import type { Profile, RoomView } from "@/src/shared/protocol";

export function Lobby({
  view,
  onStart,
  onInvite,
  onAddBot,
  onRemoveBot,
  profile,
  setProfile,
}: {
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
  const isHost = view.hostId === view.you;
  const connected = view.people.filter((p) => p.connected);
  return (
    <footer className="dock">
      <div className="card" style={{ display: "grid", gap: 10, maxHeight: "48dvh", overflowY: "auto" }}>
        <div className="row" style={{ justifyContent: "space-between" }}>
          <div>
            <div className="label" style={{ margin: 0 }}>Room code</div>
            <div style={{ fontSize: 28, fontWeight: 900, letterSpacing: "0.18em" }}>{view.code}</div>
          </div>
          <button className="btn secondary" onClick={onInvite}>Invite</button>
        </div>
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
      <p style={{ margin: 0, textAlign: "center", color: "var(--muted)", fontSize: 14 }}>
        Name a player to pass. Your latest pick counts. Get caught with the ball and lose that pick.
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
