"use client";
import { useState } from "react";
import type { PersonView, RoundView } from "@/src/shared/protocol";
import { PlayLog, type LogItem } from "./Hud";
import type { Nick } from "./RoomClient";

export function TakenDrawer({ round, nick, log, people, onClose }: { round: RoundView; nick: Nick; log: LogItem[]; people: Map<string, PersonView>; onClose: () => void }) {
  const [tab, setTab] = useState<"log" | "taken">("log");
  return (
    <div className="overlay" onClick={onClose}>
      <div className="sheet" onClick={(e) => e.stopPropagation()} role="dialog" aria-label="Play-by-play and taken names">
        <div className="row" style={{ justifyContent: "space-between" }}>
          <div className="row" role="tablist">
            <button className={`btn small ${tab === "log" ? "" : "ghost"}`} role="tab" aria-selected={tab === "log"} onClick={() => setTab("log")}>Play-by-play</button>
            <button className={`btn small ${tab === "taken" ? "" : "ghost"}`} role="tab" aria-selected={tab === "taken"} onClick={() => setTab("taken")}>Taken ({round.taken.length})</button>
          </div>
          <button className="icon-btn" onClick={onClose} aria-label="Close">✕</button>
        </div>
        {tab === "log" ? (
          <div className="drawer-log"><PlayLog items={log} people={people} /></div>
        ) : (
          <>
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
          </>
        )}
      </div>
    </div>
  );
}
