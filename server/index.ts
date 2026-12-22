/**
 * Deep Bag server: Next.js pages + Socket.IO on one port, one process.
 * Rooms live in memory; restarting the process ends every room (clients are told to start a new pickup).
 */
import { createServer } from "node:http";
import next from "next";
import { Server } from "socket.io";
import { loadBank } from "../src/data/loadIndex";
import { fileLog } from "../src/server/log";
import { RoomRegistry, attachSockets } from "../src/server/socket";
import { Stats } from "../src/server/stats";

const dev = process.env.NODE_ENV !== "production";
const port = Number(process.env.PORT ?? 3000);
const host = process.env.HOST ?? "0.0.0.0";

/** Where play stats go. The publishable key is safe to commit: nothing works without STATS_ADMIN_KEY. */
const STATS_URL = "https://twxunrttlwavsefnljiz.supabase.co";
const STATS_API_KEY = "sb_publishable_3U-yOVhunemwjcDYHUhkPA_cKgrnNR4";

async function main() {
  const bank = loadBank();
  console.log(`Loaded data ${bank.meta.version}: ${bank.players.size} players, ${bank.questions.size} prompts (${bank.meta.coverageLabel})`);
  const app = next({ dev, hostname: host, port });
  const handle = app.getRequestHandler();
  await app.prepare();

  let registry: RoomRegistry | null = null;
  const namesBody = JSON.stringify({ version: bank.meta.version, names: bank.directoryNames() });
  const stats = new Stats({ url: process.env.STATS_URL ?? STATS_URL, apiKey: process.env.STATS_API_KEY ?? STATS_API_KEY, adminKey: process.env.STATS_ADMIN_KEY });
  console.log(`Play stats: ${stats.enabled ? "on" : "off"}`);
  const httpServer = createServer((req, res) => {
    if (stats.handle(req, res)) return;
    if (req.url === "/api/names") {
      res.writeHead(200, { "content-type": "application/json", "cache-control": "public, max-age=3600" });
      res.end(namesBody);
      return;
    }
    if (req.url === "/api/stats") {
      res.writeHead(200, { "content-type": "application/json", "cache-control": "no-store" });
      res.end(JSON.stringify(registry?.stats() ?? { playing: 0, courts: 0 }));
      return;
    }
    if (req.url === "/healthz") {
      res.writeHead(200, { "content-type": "text/plain" });
      res.end("ok");
      return;
    }
    handle(req, res);
  });
  const io = new Server(httpServer, {
    path: "/socket.io",
    cors: process.env.CORS_ORIGIN ? { origin: process.env.CORS_ORIGIN.split(",") } : undefined,
    pingInterval: 10000,
    pingTimeout: 8000,
  });
  // DEEPBAG_TIMING=fast shortens every clock for local UI testing. Never use it in production.
  const fast = process.env.DEEPBAG_TIMING === "fast";
  const config = fast
    ? { openingTurnMsByRoomSize: { 2: 6000, 3: 6000, 4: 6000, 5: 6000, 6: 6000, 7: 6000, 8: 6000 }, hotBallMinMs: 8000, hotBallMaxMs: 12000, recapReactMs: 3000 }
    : undefined;
  if (fast) console.log("DEEPBAG_TIMING=fast: shortened clocks for testing");
  registry = new RoomRegistry(io, bank, fileLog(), undefined, config, stats);
  attachSockets(io, registry);
  // Render sends SIGTERM before a restart or sleep. Save what's queued first.
  process.once("SIGTERM", () => {
    registry?.recordOpenGames();
    void stats.flush().finally(() => process.exit(0));
  });
  httpServer.listen(port, host, () => {
    console.log(`Deep Bag ready on http://localhost:${port} (${dev ? "dev" : "production"})`);
  });
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
