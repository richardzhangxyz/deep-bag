/**
 * Simulate a room against a running server:
 *   npm run sim -- --url http://localhost:3000 --clients 8 --matches 1
 * Uses real timings, so one match takes a few minutes.
 */
import { loadBank } from "../src/data/loadIndex";
import { runBots } from "../src/sim/bots";

const arg = (name: string, def: string) => {
  const i = process.argv.indexOf(`--${name}`);
  return i > 0 ? process.argv[i + 1] : def;
};

runBots({
  url: arg("url", "http://localhost:3000"),
  clients: Number(arg("clients", "8")),
  matches: Number(arg("matches", "1")),
  bank: loadBank(),
  thinkMs: Number(arg("think", "2500")),
  timeoutMs: 20 * 60 * 1000,
  log: console.log,
})
  .then((r) => {
    console.log(`done: room ${r.code}, ${r.matchesCompleted} match(es), clients agree: ${new Set(r.finalViews.map((v) => JSON.stringify(v.match?.standings))).size === 1}`);
    process.exit(0);
  })
  .catch((e) => {
    console.error(e);
    process.exit(1);
  });
