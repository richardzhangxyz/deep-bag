# Deep Bag: rule and implementation decisions

Gaps in the original brief that were filled with defaults, approved by Richard on 2026-12-17. Every timing knob lives in `src/shared/config.ts`, so these are playtest defaults, not final values.

## Rules

| Gap | Decision |
| --- | --- |
| Can a player name the same NBA player twice across rounds? | No. A name already in your own lineup is rejected with "already in your lineup from Round N". Other people can still use it in their own lineups. Within a round, a name is taken once for the whole room. |
| Opening lap length | Scaled to room size: 10 s per seat for 2–4 people, 9 s for 5, 8 s for 6, 7 s for 7–8. |
| Hot-ball timer | Hidden, sampled once per round, uniformly between 35 and 55 s after the opening lap. |
| Fairness for the receiver | Each receiver gets at least 6 s after the catch. Every pass tier uses the same 600 ms animation window, so a fancy pass never costs time. |
| Endless rounds | At most 2 extra laps after the opening lap. The last one is announced as the final lap. If the answer pool runs out, everyone banks their pick and the round ends. |
| Surname-only answers | Accepted only when the surname is unique across the full player directory (all 2,189 historical names plus the bank), not just within the prompt's pool. Otherwise you get "which one?" with suggestions. |
| Pre-coverage players | Players whose careers ended before box-score coverage (1993–94) are recognized and told so, rather than marked wrong. |
| Spectators | People who are not holding the ball can send emote reactions (rate limited to one per 1.2 s) and predict whether the holder survives. Predictions are scored in the recap. |
| Someone leaves | Reconnect restores the seat (token in local storage). The host role moves to the next connected person. If only one person is left mid-match, the game pauses for 20 s, then ends with no winner. |
| Disputes | Any player can flag a lineup entry from the results screen. The flag is written to the server log with the evidence shown. |
| Data version | The frozen data version (`2026.1`) is shown in the UI and recorded in every log entry, so a dispute can be checked against the exact data used. |

## Scoring

- Points per pick = 100 − round(90 × rank within that prompt's pool), where the rank comes from prominence. Obscure correct answers score higher.
- Prominence = 0.6 × minutes percentile + 0.4 × All-Star percentile. Stars from before coverage, and active players with 2+ All-Star selections, use the All-Star percentile in place of minutes. See `docs/DATA.md`.
- Pass tier is shown from your live pick's estimated score: Solid (chest pass) 10–34, Hooper (bounce) 35–59, Deep cut (behind the back) 60–84, Legendary (no-look) 85–100.

## Deck

- 5 rounds per match. The deck opens with 1–2 intersection prompts (team × college, team × draft, and similar), then broad prompts from different families. The prompt with the most recognizable names goes last.
- A prompt can be dealt for a room of N only if its pool has at least max(18, 4N) names and at least 2N recognizable ones (All-Star, 15k+ minutes, or prominence ≥ 0.85).
- Prompts used in a room are not repeated until the bank cycles.

## Implementation

- The server is authoritative. `src/engine/match.ts` has no rendering or socket code, takes an injected clock and rng, and is fully unit-tested.
- One Node process serves both Next.js and Socket.IO, so a single free web service hosts everything.
- Every action carries a turn id and request id, so duplicate taps and stale submits are ignored, and expiry fires exactly once.
- Server log: JSONL in `logs/` plus a `DEEPBAG_LOG {...}` line on stdout (Render's disk is ephemeral, so stdout is the record there).
- 3D: characters, passes and the court are procedural (React Three Fiber), so there are no asset licenses and the bundle stays small. The 2D SVG court is the fallback when WebGL is unavailable.

## Practice bots

- The host can add up to 7 server-run practice bots in the lobby (and remove them between games) so one person can play a full match.
- Bots answer 1.2–3.5 s after the catch, mostly with familiar names and the odd deep cut. In the hot stage they freeze about 12% of the time so the buzzer can catch them.
- Bots never become host, are always ready for a rematch, and sometimes react to your passes. If the last human leaves, the game pauses and ends with no winner, as usual.

## One view per screen (2026-12-20)

Every screen must fit the browser window with no page scrolling and nothing cut off, on phones (down to 360×640) and laptops (down to 1280×720). Layouts use `height: 100dvh` with one flexible region (the court, the lesson diagram, or the lesson list) that shrinks to make room. Long detail lists (a full 8-player lineup on the smallest phones, the playbook glossary) may scroll inside their own box, never the page. Before shipping UI changes, start the app with `DEEPBAG_TIMING=fast` and run `npm run check:fit -- 390 844 phone m` and `npm run check:fit -- 1280 720 laptop x`.
