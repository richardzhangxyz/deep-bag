"use client";
import { PixelAvatar } from "@/components/PixelAvatar";
import { useState } from "react";
import { saveShareCard } from "@/lib/shareCard";
import type { PersonView, RoomView } from "@/src/shared/protocol";
import { TierTag } from "./Dock";
import { Lineups } from "./Lineups";
import type { Nick } from "./RoomClient";

export function Results({
  view,
  nick,
  people,
  onReady,
  onStart,
  onDispute,
  onExit,
}: {
  onExit: () => void;
  view: RoomView;
  nick: Nick;
  people: Map<string, PersonView>;
  onReady: (ready: boolean) => void;
  onStart: () => Promise<{ ok: boolean; error?: string }>;
  onDispute: (round: number, seat: string, note: string) => Promise<boolean>;
}) {
  const m = view.match!;
  const me = view.people.find((p) => p.id === view.you);
  const readyCount = view.people.filter((p) => p.connected && p.ready).length;
  const isHost = view.hostId === view.you;
  const [tab, setTab] = useState<"standings" | "fives">("standings");
  const [saved, setSaved] = useState<string | null>(null);
  const save = async () => {
    setSaved("Saving…");
    const r = await saveShareCard(view, people);
    setSaved(r === "failed" ? "Couldn't save" : r === "shared" ? "Shared!" : "Saved!");
    setTimeout(() => setSaved(null), 2500);
  };
  const aw = m.awards!;
  return (
    <footer className="dock results-dock">
      <div className="card results-card">
        {m.abandoned ? (
          <h2 style={{ margin: 0 }}>Game ended early. No winner this time.</h2>
        ) : (
          <div className="podium">
            <div className="podium-over">Game over · Deepest Bag</div>
            <div className="podium-row">
              {aw.deepestBag.map((seat) => {
                const p = people.get(seat);
                return p ? (
                  <div key={seat} className="podium-one">
                    <PixelAvatar avatar={p.avatar} jersey={p.jerseyColor} number={p.jerseyNumber} crop="bust" scale={1.5} pose="cheer" />
                    <span className="podium-name">
                      <b>{p.nickname}</b>
                      <span className="podium-pts">{m.standings!.find((x) => x.seat === seat)?.total ?? 0} pts</span>
                    </span>
                  </div>
                ) : null;
              })}
            </div>
          </div>
        )}
        {aw.pullOfTheGame && (
          <div className="award">
            <div className="t">Pull of the game</div>
            <div className="row" style={{ gap: 6 }}>
              <b>{aw.pullOfTheGame.pick.name}</b> <TierTag points={aw.pullOfTheGame.pick.points} />
              <span className="pts banked">{aw.pullOfTheGame.pick.points}</span> · {nick(aw.pullOfTheGame.seat)}
            </div>
            <div className="evidence">{aw.pullOfTheGame.pick.evidence}</div>
          </div>
        )}
        <div className="row results-tabs" role="tablist">
          <button className={`btn small ${tab === "standings" ? "" : "ghost"}`} role="tab" aria-selected={tab === "standings"} onClick={() => setTab("standings")}>Standings</button>
          <button className={`btn small ${tab === "fives" ? "" : "ghost"}`} role="tab" aria-selected={tab === "fives"} onClick={() => setTab("fives")}>Starting fives</button>
          <button className="btn small secondary save-shot" onClick={() => void save()} disabled={saved === "Saving…"} title="Save a picture of the final scores">
            {saved ?? "📸 Save"}
          </button>
        </div>
        {tab === "standings" ? (
          <div className="standings scroll-y">
            {m.standings!.map((s) => {
              const p = people.get(s.seat);
              const best = aw.bestBySeat[s.seat];
              return (
                <div key={s.seat} className={`standing ${s.winner ? "winner" : ""}`}>
                  <span className="rank">{s.rank}</span>
                  {p && <PixelAvatar avatar={p.avatar} jersey={p.jerseyColor} number={p.jerseyNumber} crop="head" scale={1} expr={s.winner ? "happy" : "neutral"} />}
                  <span className="standing-main">
                    <b>{p?.nickname}</b> {p?.wins ? <small>· {p.wins}W</small> : null}
                    <small className="evidence">
                      {s.filled}/5 filled{best ? ` · best: ${best.name} (${best.points})` : ""}{s.penalty ? ` · −${s.penalty} wrong names` : ""}
                      {p && p.calls.total ? ` · calls ${p.calls.right}/${p.calls.total}` : ""}
                    </small>
                  </span>
                  <span className="pts banked">{s.total}</span>
                </div>
              );
            })}
          </div>
        ) : (
          <div className="fives scroll-y">
            <Lineups view={view} people={people} bestBySeat={aw.bestBySeat} onDispute={onDispute} />
          </div>
        )}
      </div>
      <div className="results-actions">
        <button className="btn" onClick={() => onReady(!me?.ready)}>
          {me?.ready ? `Ready! Waiting (${readyCount}/${view.people.filter((p) => p.connected).length})` : "Run It Back"}
        </button>
        {isHost && readyCount >= 2 && readyCount < view.people.filter((p) => p.connected).length && (
          <button className="btn secondary" onClick={() => void onStart()}>Start with {readyCount}</button>
        )}
        <button className="btn ghost" onClick={onExit}>Exit</button>
      </div>
    </footer>
  );
}
