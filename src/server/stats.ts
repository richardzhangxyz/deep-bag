import { createHash, randomUUID, timingSafeEqual } from "node:crypto";
import type { IncomingMessage, ServerResponse } from "node:http";
import type { Profile } from "../shared/protocol";

/**
 * Private play stats. Events are queued in memory and written in batches to Supabase through two
 * key-checked functions (see db/stats.sql). IP addresses are never stored.
 */
export type StatType = "visit" | "look" | "start" | "play" | "finish";

interface StatEvent {
  id: string;
  at: number;
  type: StatType;
  visitor: string | null;
  data: Record<string, unknown>;
}

export interface StatsConfig {
  url?: string;
  apiKey?: string;
  adminKey?: string;
}

const FLUSH_MS = 5000;
const MAX_QUEUE = 5000;
const BATCH = 500;
/** Ceiling on page-visit events a minute, so nobody can fill the free database. */
const MAX_VISITS_PER_MIN = 600;
const MAX_TRACKED = 20000;

export const isVisitorId = (v: unknown): v is string => typeof v === "string" && /^[a-z0-9-]{16,40}$/.test(v);

let zoneToCountry: Map<string, string> | null = null;

/** The runtime's preferred spelling of a zone (Asia/Kolkata and Asia/Calcutta are the same place). */
function canon(z: string): string {
  try {
    return new Intl.DateTimeFormat("en", { timeZone: z }).resolvedOptions().timeZone;
  } catch {
    return z;
  }
}

/** Country from a browser time zone, using the runtime's own zone tables. */
export function countryForZone(tz: string): string | null {
  if (!zoneToCountry) {
    zoneToCountry = new Map();
    const names = new Intl.DisplayNames(["en"], { type: "region", fallback: "none" });
    for (let a = 65; a <= 90; a++)
      for (let b = 65; b <= 90; b++) {
        const cc = String.fromCharCode(a, b);
        if (!names.of(cc)) continue;
        const loc = new Intl.Locale(`und-${cc}`) as Intl.Locale & { getTimeZones?: () => string[] | undefined; timeZones?: string[] };
        for (const z of loc.getTimeZones?.() ?? loc.timeZones ?? []) {
          if (!zoneToCountry.has(z)) zoneToCountry.set(z, cc);
          const c = canon(z);
          if (!zoneToCountry.has(c)) zoneToCountry.set(c, cc);
        }
      }
  }
  return zoneToCountry.get(tz) ?? zoneToCountry.get(canon(tz)) ?? null;
}

function sourceOf(ref: unknown, host: string | undefined): string {
  try {
    const h = new URL(String(ref)).hostname.replace(/^www\./, "");
    if (!h || h === host?.split(":")[0]) return "direct";
    return h === "t.co" || h === "twitter.com" ? "x.com" : h.slice(0, 80);
  } catch {
    return "direct";
  }
}

const PAGES = ["home", "learn", "lesson", "room"];

function readBody(req: IncomingMessage, limit = 2000): Promise<Record<string, unknown>> {
  return new Promise((resolve, reject) => {
    let s = "";
    req.on("data", (d) => {
      s += d;
      if (s.length > limit) {
        reject(new Error("too large"));
        req.destroy();
      }
    });
    req.on("error", reject);
    req.on("end", () => {
      try {
        const v: unknown = JSON.parse(s || "{}");
        resolve(v && typeof v === "object" ? (v as Record<string, unknown>) : {});
      } catch (e) {
        reject(e);
      }
    });
  });
}

export class Stats {
  private queue: StatEvent[] = [];
  private flushing: Promise<void> | null = null;
  private lastLook = new Map<string, string>();
  private visits = { minute: 0, n: 0 };
  private badKeys = { minute: 0, n: 0 };

  constructor(
    private cfg: StatsConfig,
    private fetcher: typeof fetch = fetch,
  ) {
    if (this.enabled) setInterval(() => void this.flush(), FLUSH_MS).unref();
  }

  get enabled() {
    return !!(this.cfg.url && this.cfg.apiKey && this.cfg.adminKey);
  }

  track(type: StatType, visitor: string | null, data: Record<string, unknown>, at = Date.now()) {
    if (!this.enabled) return;
    if (this.queue.length >= MAX_QUEUE) this.queue.shift();
    this.queue.push({ id: randomUUID(), at, type, visitor, data });
  }

  /** Record a character the first time this visitor uses it. */
  look(visitor: string, p: Profile) {
    const data = { nickname: p.nickname, avatar: p.avatar, color: p.jerseyColor, number: p.jerseyNumber };
    const key = JSON.stringify(data);
    if (this.lastLook.get(visitor) === key) return;
    if (this.lastLook.size > MAX_TRACKED) this.lastLook.clear();
    this.lastLook.set(visitor, key);
    this.track("look", visitor, data);
  }

  private async rpc(fn: string, args: Record<string, unknown>): Promise<unknown> {
    const res = await this.fetcher(`${this.cfg.url}/rest/v1/rpc/${fn}`, {
      method: "POST",
      headers: { "content-type": "application/json", apikey: this.cfg.apiKey! },
      body: JSON.stringify({ p_key: this.cfg.adminKey, ...args }),
      signal: AbortSignal.timeout(10000),
    });
    if (!res.ok) throw new Error(`${fn} ${res.status}`);
    return res.json();
  }

  /** Write everything queued. A failed batch stays queued; ids make retries safe. */
  flush(): Promise<void> {
    if (!this.enabled) return Promise.resolve();
    if (!this.queue.length && !this.flushing) return Promise.resolve();
    this.flushing ??= (async () => {
      try {
        while (this.queue.length) {
          const batch = this.queue.slice(0, BATCH);
          await this.rpc("deepbag_stats_write", { p_events: batch });
          const sent = new Set(batch.map((e) => e.id));
          this.queue = this.queue.filter((e) => !sent.has(e.id));
        }
      } catch (err) {
        console.error("stats write failed:", (err as Error).message);
      } finally {
        this.flushing = null;
      }
    })();
    return this.flushing;
  }

  private keyOk(given: string): boolean {
    const h = (s: string) => createHash("sha256").update(s).digest();
    return !!this.cfg.adminKey && timingSafeEqual(h(given), h(this.cfg.adminKey));
  }

  /** Handles /api/visit and /api/admin/stats. Returns false when the URL isn't ours. */
  handle(req: IncomingMessage, res: ServerResponse): boolean {
    const url = (req.url ?? "").split("?")[0];
    if (url !== "/api/visit" && url !== "/api/admin/stats") return false;
    const send = (code: number, body?: unknown) => {
      res.writeHead(code, { "content-type": "application/json", "cache-control": "no-store" });
      res.end(body === undefined ? undefined : JSON.stringify(body));
    };
    const run = url === "/api/visit" ? this.visit(req, send) : this.report(req, send);
    run.catch(() => !res.headersSent && send(400, { error: "Bad request." }));
    return true;
  }

  private async visit(req: IncomingMessage, send: (code: number, body?: unknown) => void) {
    if (req.method !== "POST") return send(405);
    const b = await readBody(req);
    const minute = Math.floor(Date.now() / 60000);
    if (this.visits.minute !== minute) this.visits = { minute, n: 0 };
    if (isVisitorId(b.visitor) && PAGES.includes(String(b.page)) && ++this.visits.n <= MAX_VISITS_PER_MIN) {
      const tz = typeof b.tz === "string" && /^[A-Za-z0-9_+\-/]{1,60}$/.test(b.tz) ? b.tz : "";
      const header = String(req.headers["cf-ipcountry"] ?? "");
      const country = /^[A-Z]{2}$/.test(header) && header !== "XX" ? header : countryForZone(tz);
      const city = tz.includes("/") && !tz.startsWith("Etc/") ? tz.split("/").pop()!.replaceAll("_", " ") : null;
      this.track("visit", b.visitor, { page: b.page, country, city, source: sourceOf(b.ref, req.headers.host) });
    }
    send(204);
  }

  private async report(req: IncomingMessage, send: (code: number, body?: unknown) => void) {
    if (req.method !== "POST") return send(405);
    if (!this.enabled) return send(503, { error: "Stats aren't connected yet." });
    const minute = Math.floor(Date.now() / 60000);
    if (this.badKeys.minute !== minute) this.badKeys = { minute, n: 0 };
    if (this.badKeys.n >= 20) return send(429, { error: "Too many tries. Wait a minute." });
    if (!this.keyOk(String(req.headers["x-admin-key"] ?? ""))) {
      this.badKeys.n++;
      return send(401, { error: "That key isn't right." });
    }
    const b = await readBody(req);
    const days = [7, 30].includes(Number(b.days)) ? Number(b.days) : null;
    let tz = "UTC";
    try {
      tz = new Intl.DateTimeFormat("en", { timeZone: String(b.tz) }).resolvedOptions().timeZone;
    } catch {}
    await this.flush();
    try {
      send(200, await this.rpc("deepbag_stats_report", { p_days: days, p_tz: tz }));
    } catch (err) {
      console.error("stats report failed:", (err as Error).message);
      send(502, { error: "The stats database didn't answer. Try again in a moment." });
    }
  }
}
