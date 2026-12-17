"use client";
import { matchNames, useDirectory } from "@/lib/names";
import { useEffect, useRef, useState, useMemo } from "react";
import { sfx } from "@/lib/sound";
import type { RoomApi } from "@/lib/useRoom";
import { tierFor } from "@/src/shared/passes";
import type { Emote, RoomView } from "@/src/shared/protocol";
import type { Nick } from "./RoomClient";

export function TierTag({ points }: { points: number }) {
  const t = tierFor(points);
  return <span className={`tier ${t.label.replace(" ", "")}`}>{t.label}</span>;
}

export function Dock({
  view,
  t,
  nick,
  seated,
  heat,
  heatLabel,
  room,
  emotes,
}: {
  view: RoomView;
  t: number;
  nick: Nick;
  seated: boolean;
  heat: number;
  heatLabel: string;
  room: RoomApi;
  emotes: readonly Emote[];
}) {
  const r = view.match!.round;
  const me = view.you;
  const [text, setText] = useState("");
  const [feedback, setFeedback] = useState<{ msg: string; kind: "bad" | "good" | "info" } | null>(null);
  const [suggestion, setSuggestion] = useState<{ playerId: string; name: string } | null>(null);
  const [busy, setBusy] = useState(false);
  const inputRef = useRef<HTMLInputElement>(null);
  const live = r.live[me];
  const isHolder = r.holder === me && (r.stage === "opening" || r.stage === "hot");
  const caught = isHolder && t >= r.catchAt;
  const out = r.out.includes(me);
  const lastTurn = useRef(r.turnId);
  const directory = useDirectory();
  const used = useMemo(() => new Set([...r.taken.map((x) => x.name), ...(view.match!.lineups[me] ?? []).map((s) => s.pick?.name ?? "")]), [r.taken, view.match, me]);
  const matches = useMemo(() => (out ? [] : matchNames(directory, text, 4, used)), [directory, text, used, out]);

  useEffect(() => {
    if (lastTurn.current !== r.turnId) {
      lastTurn.current = r.turnId;
      setSuggestion(null);
      if (!isHolder) setFeedback(null);
    }
    if (isHolder) {
      inputRef.current?.focus({ preventScroll: true });
      if (navigator.vibrate) navigator.vibrate(40);
    }
  }, [r.turnId, isHolder]);

  const send = async (confirmId?: string, override?: string) => {
    if (!caught || busy) return;
    const value = (override ?? text).trim();
    if (!value && !confirmId) return;
    setBusy(true);
    const a = await room.submit(value, confirmId);
    setBusy(false);
    if (a.ok) {
      setText("");
      setSuggestion(null);
      setFeedback({ msg: `${a.accepted!.name} counts! ${a.accepted!.points} pts`, kind: "good" });
    } else {
      sfx.reject();
      if (a.code === "suggest" && a.suggestion) setSuggestion(a.suggestion);
      else setSuggestion(null);
      setFeedback({ msg: a.message ?? "Try again", kind: a.code === "suggest" ? "info" : "bad" });
    }
    inputRef.current?.focus({ preventScroll: true });
  };

  const openingLeft = r.openingDeadline ? Math.max(0, Math.ceil((r.openingDeadline - t) / 1000)) : null;
  const holderName = r.holder ? (r.holder === me ? "You" : nick(r.holder)) : null;
  const inAir = r.holder && t < r.catchAt;

  return (
    <footer className="dock">
      <div className="status-line">
        <span className="holder-badge" aria-live="polite">
          {r.stage === "preview" ? (
            <>Get ready…</>
          ) : r.stage === "done" ? (
            <>Round over</>
          ) : holderName ? (
            <>
              <span className="dot" aria-hidden /> {inAir ? `Ball flying to ${holderName === "You" ? "you" : holderName}…` : holderName === "You" ? "You have the ball!" : `${holderName} has the ball`}
            </>
          ) : null}
        </span>
        {r.stage === "opening" && openingLeft !== null && (
          <span className="countdown" aria-label={`${openingLeft} seconds left in the opening lap`}>⏱ {openingLeft}s</span>
        )}
        {r.stage === "hot" && (
          <span className="heat" aria-label={`Heat level ${heat} of 5: ${heatLabel}`}>
            {r.finalLap && <span className="tier" style={{ background: "#b91c1c" }}>Final lap</span>}
            {heatLabel}
            <span className="heat-bars" aria-hidden>
              {[1, 2, 3, 4, 5].map((i) => (
                <i key={i} className={i <= heat ? "on" : ""} />
              ))}
            </span>
          </span>
        )}
      </div>

      {seated ? (
        <>
          <div className="livepick">
            <span>
              <span className="who">{out ? "Empty chair this round" : "Your live pick (at stake) · est. Deep Bag score"}</span>
              <br />
              <span className="name">{live ? live.name : out ? "—" : "None yet"}</span>
            </span>
            {live && (
              <span className="row" style={{ gap: 6 }}>
                <TierTag points={live.points} />
                <span className="pts live">{live.points}</span>
              </span>
            )}
          </div>
          {matches.length > 0 && (
            <div className="typeahead" role="listbox" aria-label="Matching players">
              {matches.map((n) => (
                <button
                  key={n}
                  type="button"
                  role="option"
                  aria-selected={false}
                  className={`chip ${caught ? "go" : ""}`}
                  onClick={() => {
                    setText(n);
                    if (caught) void send(undefined, n);
                    else inputRef.current?.focus({ preventScroll: true });
                  }}
                >
                  {n}
                  {caught && <span aria-hidden> ➜</span>}
                </button>
              ))}
            </div>
          )}
          <form
            className="answer-row"
            onSubmit={(e) => {
              e.preventDefault();
              void send();
            }}
          >
            <label htmlFor="answer" className="sr-only">Player name</label>
            <input
              id="answer"
              ref={inputRef}
              className={caught ? "armed" : ""}
              value={text}
              onChange={(e) => setText(e.target.value)}
              onKeyDown={(e) => {
                // Desktop: Tab takes the top autocomplete match.
                if (e.key === "Tab" && matches.length && !e.shiftKey) {
                  e.preventDefault();
                  setText(matches[0]);
                }
              }}
              placeholder={caught ? "Name a player!" : out ? "Sit tight until next round" : "Draft your answer…"}
              autoComplete="off"
              autoCorrect="off"
              autoCapitalize="words"
              spellCheck={false}
              enterKeyHint="send"
              maxLength={60}
            />
            <button className="btn" type="submit" disabled={!caught || busy || !text.trim()}>
              Pass
            </button>
          </form>
          <div className={`feedback ${feedback?.kind ?? ""}`} role="status" aria-live="assertive">
            {suggestion ? (
              <span className="suggest">
                Did you mean <b>{suggestion.name}</b>?
                <button className="btn small" type="button" onClick={() => void send(suggestion.playerId)} disabled={!caught}>
                  Yes, pass
                </button>
                <button className="btn small ghost" type="button" onClick={() => setSuggestion(null)}>
                  No
                </button>
              </span>
            ) : (
              feedback?.msg
            )}
          </div>
        </>
      ) : (
        <div className="livepick">
          <span>
            <span className="who">Watching</span>
            <br />
            <span className="name">You&apos;re in next game</span>
          </span>
        </div>
      )}

      {r.holder && r.holder !== me && (r.stage === "opening" || r.stage === "hot") && (
        <div className="predict" role="group" aria-label="Predict the holder">
          <span>Will {nick(r.holder)} survive?</span>
          <button aria-pressed={r.predictions.yours === "survive"} disabled={!!r.predictions.yours} onClick={() => room.predict("survive")}>
            ✅ Pass {r.predictions.survive || ""}
          </button>
          <button aria-pressed={r.predictions.yours === "caught"} disabled={!!r.predictions.yours} onClick={() => room.predict("caught")}>
            🚨 Caught {r.predictions.caught || ""}
          </button>
        </div>
      )}
      <div className="reactions" role="group" aria-label="Reactions">
        {emotes.map((e) => (
          <button key={e} type="button" onClick={() => room.react(e)}>
            {e}
          </button>
        ))}
      </div>
    </footer>
  );
}
