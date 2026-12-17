"use client";
import type { RoundView } from "@/src/shared/protocol";
import type { Nick } from "./RoomClient";

export function TakenDrawer({ round, nick, onClose }: { round: RoundView; nick: Nick; onClose: () => void }) {
  return (
    <div className="overlay" onClick={onClose}>
      <div className="sheet" onClick={(e) => e.stopPropagation()} role="dialog" aria-label="Taken names">
        <div className="row" style={{ justifyContent: "space-between" }}>
          <h2>Taken this round ({round.taken.length})</h2>
          <button className="icon-btn" onClick={onClose} aria-label="Close">✕</button>
        </div>
        <p className="evidence">Every accepted name stays off the board for the rest of the round, even if it was replaced.</p>
        <div className="drawer-list">
          {round.taken.length === 0 && <span className="evidence">Nobody yet.</span>}
          {round.taken
            .slice()
            .reverse()
            .map((x) => (
              <div key={x.name} className={x.replaced ? "replaced" : ""}>
                <b>{x.name}</b> · {nick(x.by)} {x.replaced && "(replaced)"}
              </div>
            ))}
        </div>
      </div>
    </div>
  );
}
