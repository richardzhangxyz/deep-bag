"use client";
import { PixelAvatar } from "@/components/PixelAvatar";
import type { PersonView, RoomView } from "@/src/shared/protocol";
import type { Nick } from "./RoomClient";

/** Round number as five pips plus text. */
export function RoundPips({ index, total }: { index: number; total: number }) {
  return (
    <span className="round-pips" aria-label={`Round ${index + 1} of ${total}`}>
      <span className="rp-text">Round {index + 1}/{total}</span>
      {Array.from({ length: total }, (_, i) => (
        <i key={i} className={i < index ? "done" : i === index ? "now" : ""} />
      ))}
    </span>
  );
}

/**
 * Where the round is and how much time the ball holder has: a stage strip (opening lap, hot ball,
 * final lap) and a bar that drains.
 */
export function TurnClock({ view, t, nick }: { view: RoomView; t: number; nick: Nick }) {
  const r = view.match!.round;
  const me = view.you;
  const who = r.holder ? (r.holder === me ? "You" : nick(r.holder)) : "";
  const inAir = !!r.holder && t < r.catchAt;
  let pct = 0;
  let tone: "ok" | "warn" | "danger" | "idle" = "idle";
  let text = "";
  if (r.stage === "preview") {
    const left = Math.max(0, r.previewEndsAt - t);
    pct = Math.min(1, left / (r.index === 0 ? 6000 : 3000));
    text = `Read the prompt. Tip-off in ${Math.ceil(left / 1000)}s`;
  } else if (r.stage === "opening" && r.openingDeadline) {
    const left = Math.max(0, r.openingDeadline - Math.max(t, r.catchAt));
    pct = Math.min(1, left / r.openingTurnMs);
    tone = pct > 0.5 ? "ok" : pct > 0.25 ? "warn" : "danger";
    const s = Math.ceil(left / 1000);
    text = inAir ? `Ball flying to ${who === "You" ? "you" : who}…` : who === "You" ? `Your pass! ${s}s left` : `${who} has ${s}s to pass`;
  } else if (r.stage === "hot") {
    const safeLeft = r.safeUntil ? r.safeUntil - Math.max(t, r.catchAt) : 0;
    if (inAir) {
      pct = 1;
      tone = "ok";
      text = `Ball flying to ${who === "You" ? "you" : who}…`;
    } else if (safeLeft > 0) {
      pct = Math.min(1, safeLeft / 6000);
      tone = "warn";
      text = who === "You" ? `You're safe for ${Math.ceil(safeLeft / 1000)}s. Pass fast!` : `${who} is safe for ${Math.ceil(safeLeft / 1000)}s`;
    } else {
      pct = 1;
      tone = "danger";
      text = who === "You" ? "Buzzer could go any second. Pass now!" : `${who} could get caught any second`;
    }
  } else if (r.stage === "done") {
    text = "Round over";
  }
  const step = r.stage === "preview" ? 0 : r.stage === "opening" ? 1 : r.stage === "hot" ? (r.finalLap ? 3 : 2) : 4;
  return (
    <div className="turnclock" role="status" aria-live="polite">
      <div className="tc-steps" aria-hidden>
        <span className={step === 1 ? "now" : step > 1 ? "done" : ""}>Opening lap</span>
        <span className={step === 2 ? "now" : step > 2 ? "done" : ""}>Hot ball{r.stage === "hot" && r.lap && !r.finalLap ? ` · lap ${r.lap}` : ""}</span>
        <span className={step === 3 ? "now" : step > 3 ? "done" : ""}>Final lap</span>
      </div>
      <div className={`tc-bar ${tone}`}>
        <i style={{ width: `${Math.round(pct * 100)}%` }} />
      </div>
      <div className={`tc-text ${tone}`}>{text}</div>
    </div>
  );
}

/**
 * Big clock on the court while YOU hold the ball, so the countdown can't be missed on a wide screen.
 * Returns the urgency too, so the court frame can pulse red.
 */
export function courtClock(view: RoomView, t: number): { text: string; sub: string; tone: "ok" | "warn" | "danger" } | null {
  const r = view.match?.round;
  if (!r || r.holder !== view.you || t < r.catchAt) return null;
  if (r.stage === "opening" && r.openingDeadline) {
    const left = Math.max(0, r.openingDeadline - t);
    const s = Math.ceil(left / 1000);
    const pct = left / r.openingTurnMs;
    return { text: String(s), sub: s <= 3 ? "Pass now!" : "Your pass", tone: pct > 0.5 ? "ok" : pct > 0.3 ? "warn" : "danger" };
  }
  if (r.stage === "hot") {
    const safe = r.safeUntil ? r.safeUntil - t : 0;
    if (safe > 0) return { text: String(Math.ceil(safe / 1000)), sub: "Safe, then the buzzer can hit", tone: "warn" };
    return { text: "PASS!", sub: "Buzzer could go any second", tone: "danger" };
  }
  return null;
}

export function CourtClock({ view, t }: { view: RoomView; t: number }) {
  const c = courtClock(view, t);
  if (!c) return null;
  return (
    <div className={`court-clock ${c.tone}`} role="timer" aria-live="off">
      <b key={c.text}>{c.text}</b>
      <small>{c.sub}</small>
    </div>
  );
}

/** Live leaderboard: banked total, plus this round's pick that is still at stake. */
export function Scoreboard({ view, people, compact }: { view: RoomView; people: Map<string, PersonView>; compact?: boolean }) {
  const m = view.match!;
  const r = m.round;
  const rows = m.order
    .map((seat) => {
      const live = r.stage !== "done" ? r.live[seat] : null;
      const out = r.out.includes(seat) || r.caught === seat;
      return { seat, total: m.totals[seat] ?? 0, live: live?.points ?? 0, out, pen: m.penalties[seat] ?? 0 };
    })
    .sort((a, b) => b.total - a.total || b.live - a.live);
  return (
    <div className={`scoreboard ${compact ? "compact" : ""}`} aria-label="Leaderboard">
      {!compact && <div className="sb-title">Leaderboard</div>}
      {rows.map((row, i) => {
        const p = people.get(row.seat);
        if (!p) return null;
        const holder = r.holder === row.seat && (r.stage === "opening" || r.stage === "hot");
        return (
          <div key={row.seat} className={`sb-row ${row.seat === view.you ? "me" : ""} ${holder ? "holder" : ""} ${row.out ? "out" : ""}`}>
            <span className="sb-rank">{i + 1}</span>
            <PixelAvatar avatar={p.avatar} jersey={p.jerseyColor} number={p.jerseyNumber} crop="head" scale={1} />
            <span className="sb-name">{p.nickname}{holder ? " 🏀" : ""}</span>
            <span className="sb-pts">
              {row.total}
              {row.out ? <em className="sb-out">OUT</em> : row.live ? <em>+{row.live}</em> : null}
            </span>
          </div>
        );
      })}
      {!compact && <div className="sb-foot">Banked points · <em>+at stake this round</em></div>}
    </div>
  );
}

export interface LogItem {
  id: number;
  kind: "pass" | "out" | "caught" | "react" | "info" | "win";
  who?: string;
  text: string;
  pts?: number;
}

/** Play-by-play: everything that happened this game, newest first. */
export function PlayLog({ items, people }: { items: LogItem[]; people: Map<string, PersonView> }) {
  return (
    <div className="playlog" aria-label="Play-by-play">
      <div className="sb-title">Play-by-play</div>
      <div className="pl-list">
        {items.length === 0 && <div className="pl-empty">Passes and reactions show up here.</div>}
        {items
          .slice()
          .reverse()
          .map((it) => {
            const p = it.who ? people.get(it.who) : undefined;
            return (
              <div key={it.id} className={`pl-item ${it.kind}`}>
                {p && <span className="pl-dot" style={{ background: p.jerseyColor }} aria-hidden />}
                <span>
                  {p && <b>{p.nickname} </b>}
                  {it.text}
                  {it.pts != null && <em> {it.pts} pts</em>}
                </span>
              </div>
            );
          })}
      </div>
    </div>
  );
}
