"use client";
import { PixelAvatar } from "@/components/PixelAvatar";
import { useState } from "react";
import type { PersonView, RoomView, SlotView } from "@/src/shared/protocol";
import { TierTag } from "./Dock";

/** Lineups with tap-to-inspect evidence and a dispute report button. */
export function Lineups({
  view,
  people,
  highlightRound,
  bestBySeat,
  onDispute,
}: {
  view: RoomView;
  people: Map<string, PersonView>;
  highlightRound?: number;
  bestBySeat?: Record<string, { playerId: string } | null>;
  onDispute?: (round: number, seat: string, note: string) => Promise<boolean>;
}) {
  const m = view.match!;
  const [open, setOpen] = useState<{ seat: string; slot: SlotView } | null>(null);
  const [reported, setReported] = useState<Set<string>>(new Set());
  const order = [...m.order].sort((a, b) => (m.totals[b] ?? 0) - (m.totals[a] ?? 0));
  return (
    <div className="lineups">
      {order.map((seat) => {
        const p = people.get(seat);
        const slots = m.lineups[seat] ?? [];
        return (
          <div className="lineup" key={seat}>
            <header>
              {p && <PixelAvatar avatar={p.avatar} jersey={p.jerseyColor} number={p.jerseyNumber} crop="head" scale={2} />}
              <span className="nick">{p?.nickname}{seat === view.you ? " (you)" : ""}</span>
              <span className="pts banked">{m.totals[seat] ?? 0}</span>
            </header>
            <div className="slots">
              {Array.from({ length: m.round.total }, (_, i) => {
                const s = slots.find((x) => x.round === i);
                const best = s?.pick && bestBySeat?.[seat]?.playerId === s.pick.playerId;
                return (
                  <div key={i} className={`slot ${s && !s.pick ? "empty" : ""} ${highlightRound === i ? "new" : ""} ${best ? "best" : ""}`}>
                    {s ? (
                      <button onClick={() => setOpen(open?.slot === s ? null : { seat, slot: s })} aria-label={`Round ${i + 1}: ${s.pick ? s.pick.name : "empty chair"}`}>
                        {s.pick ? (
                          <>
                            <b>{s.pick.name}</b>
                            <span className="pts banked">{s.pick.points}</span>
                          </>
                        ) : (
                          <>
                            <span aria-hidden>🪑</span>
                            <span>0</span>
                          </>
                        )}
                      </button>
                    ) : (
                      <span style={{ opacity: 0.4 }}>R{i + 1}</span>
                    )}
                  </div>
                );
              })}
            </div>
            {open?.seat === seat && (
              <div className="evidence" style={{ marginTop: 8 }}>
                <div><b>Round {open.slot.round + 1}:</b> {open.slot.prompt}</div>
                {open.slot.pick ? (
                  <>
                    <div className="row" style={{ gap: 6, margin: "4px 0" }}>
                      <b style={{ color: "var(--text)" }}>{open.slot.pick.name}</b> <TierTag points={open.slot.pick.points} /> <span>{open.slot.pick.points} pts (estimated Deep Bag score)</span>
                    </div>
                    <div>Why it counted: {open.slot.pick.evidence}</div>
                    {onDispute && (
                      <button
                        className="btn small ghost"
                        style={{ marginTop: 6 }}
                        disabled={reported.has(`${seat}:${open.slot.round}`)}
                        onClick={async () => {
                          const note = window.prompt("What looks wrong about this answer? (optional)") ?? "";
                          if (await onDispute(open.slot.round, seat, note)) setReported(new Set(reported).add(`${seat}:${open.slot.round}`));
                        }}
                      >
                        {reported.has(`${seat}:${open.slot.round}`) ? "Reported. Thanks!" : "Report a disputed answer"}
                      </button>
                    )}
                  </>
                ) : (
                  <div>Empty chair: caught with the ball or timed out.</div>
                )}
              </div>
            )}
          </div>
        );
      })}
    </div>
  );
}
