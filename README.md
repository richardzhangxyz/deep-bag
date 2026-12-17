# Deep Bag: Live Pickup

> Everyone thinks they know ball. Prove it.

A mobile-first multiplayer NBA trivia pass game for 2–8 friends. Everyone opens one link, walks onto a 3D neighborhood court, and passes one ball by naming players who fit the prompt. Get caught holding the ball at the buzzer and you lose that round's pick. Five rounds build your starting five.

## Quick start

Requirements: Node 20+ (22 recommended).

```bash
npm install
npm run build        # Next.js production build
npm start            # game server on http://localhost:3000 (Next.js + Socket.IO, one process)
```

For development with hot reload: `npm run dev`.

### Play from a second phone on the same Wi-Fi

1. Start the server (`npm start` or `npm run dev`). It listens on `0.0.0.0:3000`.
2. Find your computer's LAN IP (macOS: `ipconfig getifaddr en0`; Windows: `ipconfig`; Linux: `hostname -I`).
3. On the phone, open `http://<that-ip>:3000`, create or join a room. The Invite button shares the room link.

Audio starts after your first tap (browser autoplay rules). Phones on plain `http://` over LAN can't use the native share sheet, so Invite copies the link instead.

### Fast clocks for UI testing

`DEEPBAG_TIMING=fast npm start` shortens the opening lap to 6 s and the hot ball to 8–12 s. Never use it in production.

## Commands

| Command | What it does |
| --- | --- |
| `npm test` | Vitest: engine rules, worked round, matcher, rooms, bank audit, Socket.IO games with 2 and 8 simulated clients |
| `npm run typecheck` | `tsc --noEmit` |
| `npm run lint` | ESLint (Next.js core-web-vitals + TypeScript) |
| `npm run build` | Next.js production build |
| `npm run audit:bank` | Rebuilds `docs/BANK_REPORT.md`; fails if factual spot checks fail or the bank is too thin |
| `npm run sim -- --url http://localhost:3000 --clients 8` | Drives 8 bot clients through a real match against a running server |
| `npm run data:build` | Rebuilds the data index (see below) |

## How it's built

- `src/engine/` is the authoritative, render-independent rules engine (`Match`). Every method takes `now` explicitly, so tests drive it with a controlled clock.
- `src/data/` holds the player directory, answer matching (accents, nicknames, suffixes, unique surnames, typo confirmation), deck dealing and the bank audit. Validation is local and indexed. There are no live AI calls.
- `src/server/` holds the room server: seats, reconnect tokens, host transfer, pause-when-alone, predictions, reactions, JSON logs and Socket.IO wiring.
- `server/index.ts` runs Next.js and Socket.IO on one port in one process.
- `app/` and `components/` hold the UI. `components/court/` is the React Three Fiber scene: procedural characters, pass choreography, the ball and the court. `Court2D` is the lightweight fallback when WebGL is missing or the player picks it.
- `data/index/deepbag-2026.1.json` is the frozen, versioned data index (players, prompts, eligible answers with evidence and precomputed points).

Gameplay timing knobs live together in `src/shared/config.ts`.

### Restart behavior

Rooms live in memory in one process. Restarting or redeploying the server ends every room. Clients see "That room doesn't exist (or the server restarted). Start a new pickup." Refreshing a page while the server stays up restores your seat through a private reconnect token stored in `localStorage`.

## Deploying (free)

Socket.IO needs a long-running server, so a serverless-only host such as Vercel won't work. The repo includes a Render Blueprint (`render.yaml`) for a **free Render web service**:

1. Push this repo to GitHub (done).
2. In Render: **New → Blueprint**, connect GitHub, pick `deep-bag`. Render reads `render.yaml`.
3. Render builds (`npm ci && npm run build`) and starts (`npm start`). It serves HTTPS with secure WebSockets (`wss://`) on `https://deep-bag.onrender.com` or similar. No environment secrets are needed.

Free-tier caveats ([Render docs](https://render.com/docs/free)): the service sleeps after 15 minutes without traffic, and the first visit then takes about a minute to wake it. Messages on an open WebSocket count as traffic, so a match in progress keeps it awake. The disk is ephemeral, so JSON log lines are also printed to stdout (`DEEPBAG_LOG {...}`) and show up in Render's log viewer. Render may restart free services at any time, which ends open rooms.

Any Node host with WebSockets works the same way: run `npm ci && npm run build`, then `npm start` with `PORT` set. Behind a proxy, make sure WebSocket upgrades are forwarded.

## Data

See [docs/DATA.md](docs/DATA.md) for sources, licenses, coverage, scoring and known gaps, and [docs/BANK_REPORT.md](docs/BANK_REPORT.md) for the per-prompt audit. Product and rule decisions are in [docs/DECISIONS.md](docs/DECISIONS.md).

Deep Bag is a fan-made game and isn't affiliated with or endorsed by the NBA. Player names are used as factual answers. No NBA marks, logos or likenesses are used.

Data credits: [hoopR-nba-data](https://github.com/sportsdataverse/hoopR-nba-data) by SportsDataverse (CC BY 4.0), English Wikipedia (CC BY-SA 4.0), and the [nba_api](https://github.com/swar/nba_api) static player list (MIT).
