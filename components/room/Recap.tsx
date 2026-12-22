"use client";
import type { PersonView, RoomView } from "@/src/shared/protocol";
import { Lineups } from "./Lineups";
import type { Nick } from "./RoomClient";

export function Recap({
  view,
  nick,
  people,
  t,
  onSkip,
  onDispute,
}: {
  view: RoomView;
  nick: Nick;
  people: Map<string, PersonView>;
  t: number;
  onSkip: () => void;
  onDispute: (round: number, seat: string, note: string) => Promise<boolean>;
}) {
  const r = view.match!.round;
  const left = r.recapEndsAt ? Math.max(0, Math.ceil((r.recapEndsAt - t) / 1000)) : 0;
  const last = r.index + 1 >= r.total;
  const headline =
    r.endReason === "caught"
      ? `${nick(r.caught)} got caught${r.lostPick ? ` and loses ${r.lostPick.name}` : ""}`
      : r.endReason === "finalLapComplete"
        ? "Everyone survived the final lap"
        : r.endReason === "poolExhausted"
          ? "The pool ran dry. Everyone still in banks."
          : r.endReason === "openingCollapse"
            ? "Too many empty chairs. Survivors bank."
            : "Round over";
  return (
    <div className="overlay">
      <div className="sheet" role="dialog" aria-label="Round recap">
        <div className="row" style={{ justifyContent: "space-between" }}>
          <h2>{headline}</h2>
          {(() => {
            const waiting = view.match!.order.filter((s) => {
              const p = people.get(s);
              return p && !p.bot && p.connected && !r.skipped.includes(s);
            });
            return r.skipped.includes(view.you) && waiting.length ? (
              <span className="skip-wait">Waiting on {waiting.map((s) => nick(s)).join(", ")}</span>
            ) : (
              <button className="btn small skip-btn" onClick={onSkip}>Skip ⏭</button>
            );
          })()}
        </div>
        <p className="evidence">
          Round {r.index + 1}: {r.prompt} · {last ? "Starting fives" : "Next prompt"} in {left}s
        </p>
        <Lineups view={view} people={people} highlightRound={r.index} onDispute={onDispute} />
      </div>
    </div>
  );
}
