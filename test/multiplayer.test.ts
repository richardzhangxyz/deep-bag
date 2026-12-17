import { createServer } from "node:http";
import type { AddressInfo } from "node:net";
import { Server } from "socket.io";
import { describe, expect, it } from "vitest";
import { existsSync } from "node:fs";
import { indexPath, loadBank } from "../src/data/loadIndex";
import { RoomRegistry, attachSockets } from "../src/server/socket";
import { memoryLog } from "../src/server/log";
import { runBots } from "../src/sim/bots";

const FAST = {
  promptPreviewMs: 60,
  openingTurnMsByRoomSize: { 2: 400, 3: 400, 4: 400, 5: 400, 6: 400, 7: 400, 8: 400 },
  hotBallMinMs: 300,
  hotBallMaxMs: 500,
  minTurnMs: 200,
  passWindowMs: 40,
  recapRevealMs: 50,
  recapReactMs: 80,
};

async function startServer() {
  const bank = loadBank();
  const http = createServer();
  const io = new Server(http);
  const log = memoryLog();
  const registry = new RoomRegistry(io, bank, log, undefined, FAST);
  attachSockets(io, registry);
  await new Promise<void>((r) => http.listen(0, "127.0.0.1", r));
  const { port } = http.address() as AddressInfo;
  return { bank, url: `http://127.0.0.1:${port}`, close: () => new Promise((r) => io.close(() => r(null))), log };
}

describe.runIf(existsSync(indexPath()))("multiplayer over Socket.IO", () => {
  for (const clients of [2, 8]) {
    it(`${clients} clients play five rounds, agree on results and rematch without refreshing`, async () => {
      const srv = await startServer();
      try {
        const res = await runBots({ url: srv.url, clients, matches: 2, bank: srv.bank, timeoutMs: 60000 });
        expect(res.matchesCompleted).toBe(2);
        const finals = res.finalViews.map((v) => JSON.stringify({ s: v.match!.standings, l: v.match!.lineups, w: v.people.map((p) => p.wins) }));
        expect(new Set(finals).size).toBe(1); // every client sees identical results
        const v = res.finalViews[0];
        expect(Object.values(v.match!.lineups).every((l) => l.length === 5)).toBe(true);
        expect(srv.log.entries.filter((e) => e.type === "match_end").length).toBe(2);
      } finally {
        await srv.close();
      }
    }, 70000);
  }
});
