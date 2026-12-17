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

const dev = process.env.NODE_ENV !== "production";
const port = Number(process.env.PORT ?? 3000);
const host = process.env.HOST ?? "0.0.0.0";

async function main() {
  const bank = loadBank();
  console.log(`Loaded data ${bank.meta.version}: ${bank.players.size} players, ${bank.questions.size} prompts (${bank.meta.coverageLabel})`);
  const app = next({ dev, hostname: host, port });
  const handle = app.getRequestHandler();
  await app.prepare();

  const httpServer = createServer((req, res) => {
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
  const registry = new RoomRegistry(io, bank, fileLog());
  attachSockets(io, registry);
  httpServer.listen(port, host, () => {
    console.log(`Deep Bag ready on http://localhost:${port} (${dev ? "dev" : "production"})`);
  });
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
