"use client";
import { matchNames, useDirectory } from "@/lib/names";
import { useEffect, useRef, useState, useMemo } from "react";
import { sfx } from "@/lib/sound";
import type { RoomApi } from "@/lib/useRoom";
import { tierFor } from "@/src/shared/passes";
import { EMOTE_ICON, EMOTE_LABEL, type Emote, type PersonView, type RoomView } from "@/src/shared/protocol";
import { PlayLog, Scoreboard, type LogItem } from "./Hud";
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
  room,
  emotes,
  people,
  log,
}: {
  view: RoomView;
  t: number;
  nick: Nick;
  seated: boolean;
  room: RoomApi;
  emotes: readonly Emote[];
  people: Map<string, PersonView>;
  log: LogItem[];
}) {
  const r = view.match!.round;
  const me = view.you;
  const [text, setText] = useState("");
  const [feedback, setFeedback] = useState<{ msg: string; kind: "bad" | "good" | "info" } | null>(null);
  const [suggestion, setSuggestion] = useState<{ playerId: string; name: string } | null>(null);
  const [busy, setBusy] = useState(false);
  const [picked, setPicked] = useState<{ name: string; points: number; id: number } | null>(null);
  useEffect(() => {
    if (!picked) return;
    const id = setTimeout(() => setPicked(null), 2200);
    return () => clearTimeout(id);
  }, [picked]);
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
      setPicked({ name: a.accepted!.name, points: a.accepted!.points, id: Date.now() });
    } else {
      sfx.reject();
      if (a.code === "suggest" && a.suggestion) setSuggestion(a.suggestion);
      else setSuggestion(null);
      setFeedback({ msg: a.code === "not_eligible" ? `❌ ${a.message ?? "Doesn't fit."} Try someone else.` : a.message ?? "Try again", kind: a.code === "suggest" ? "info" : "bad" });
    }
    inputRef.current?.focus({ preventScroll: true });
  };

  const m = view.match!;
  const myTotal = m.totals[me] ?? 0;
  const myRank = [...m.order].sort((a, b) => (m.totals[b] ?? 0) - (m.totals[a] ?? 0)).indexOf(me) + 1;

  return (
    <footer className="dock">
      <Scoreboard view={view} people={people} />
      {seated ? (
        <>
          {picked && (
            <div className="pick-pop" key={picked.id} role="status">
              <small>You picked</small>
              <b>{picked.name}</b>
              <span className="row" style={{ gap: 6, justifyContent: "center" }}>
                <TierTag points={picked.points} />
                <span className="pts live">+{picked.points}</span>
              </span>
            </div>
          )}
          <div className={`livepick ${live ? "has-pick" : ""}`} key={live?.name ?? "none"}>
            <span style={{ minWidth: 0 }}>
              <span className="who">{out ? "You're out this round" : r.stage === "hot" ? "Your pick (lose it if you get caught)" : "Your pick this round"}</span>
              <br />
              <span className="name">{live ? live.name : out ? "0 pts this round" : "None yet"}</span>
              {live && (
                <span className="row" style={{ gap: 6, display: "inline-flex", marginLeft: 8 }}>
                  <TierTag points={live.points} />
                  <span className="pts live">+{live.points}</span>
                </span>
              )}
            </span>
            <span className="my-score" aria-label={`Your score ${myTotal}, rank ${myRank}`}>
              <small>Score</small>
              <b>{myTotal}</b>
              <small>#{myRank} of {m.order.length}</small>
            </span>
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
          <button key={e} type="button" onClick={() => room.react(e)} aria-label={EMOTE_LABEL[e]}>
            <span className="ico">{EMOTE_ICON[e]}</span>
            <span className="lbl">{EMOTE_LABEL[e]}</span>
          </button>
        ))}
      </div>
      <PlayLog items={log} people={people} />
    </footer>
  );
}
