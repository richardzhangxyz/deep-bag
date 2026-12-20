/**
 * One-view check: every screen must fit the window with no page scrolling and nothing cut off.
 * Start the app first (DEEPBAG_TIMING=fast makes games quick), then:
 *   node scripts/check-fit.mjs 390 844 phone m        # phone, full game
 *   node scripts/check-fit.mjs 1280 720 laptop x nogame
 * Env: BASE_URL (default http://localhost:3100), CHROME (browser path), SHOTS=dir to save screenshots.
 * Exits 1 if any screen scrolls, is wider than the window, or hides a control below the fold.
 */
import { chromium } from "playwright-core";
import { readFileSync, mkdirSync } from "node:fs";
const [W, H, tag, mobile, game] = [Number(process.argv[2] || 390), Number(process.argv[3] || 844), process.argv[4] || "phone", process.argv[5] === "m", process.argv[6] !== "nogame"];
const idx = JSON.parse(readFileSync(new URL("../data/index/deepbag-2026.1.json", import.meta.url), "utf8"));
const P = new Map(idx.players.map((p) => [p.id, p]));
const base = process.env.BASE_URL || "http://localhost:3100";
const out = process.env.SHOTS ? `${process.env.SHOTS}/${tag}` : null;
if (out) mkdirSync(out, { recursive: true });
const browser = await chromium.launch({ executablePath: process.env.CHROME || "/usr/bin/google-chrome" });
const ctx = await browser.newContext({ viewport: { width: W, height: H }, isMobile: mobile, hasTouch: mobile, deviceScaleFactor: 1 });
const a = await ctx.newPage();
const errs = [];
a.on("pageerror", (e) => errs.push(e.message));
const bad = [];
const fit = async (name) => {
  await a.waitForTimeout(250);
  const m = await a.evaluate(() => {
    const d = document.scrollingElement;
    const off = [...document.querySelectorAll("body *")].filter((e) => { const r = e.getBoundingClientRect(); const cs = getComputedStyle(e); return r.width > 0 && cs.position !== "fixed" && (r.right > innerWidth + 1) && !e.closest("[data-allow-overflow]"); }).slice(0, 3).map((e) => e.className || e.tagName);
    const vis = (e) => { for (let x = e; x; x = x.parentElement) { const cs = getComputedStyle(x); if (cs.display === "none" || cs.visibility === "hidden") return false; } return true; };
    let clipped = [...document.querySelectorAll("button, a, input, h1, h2, p, li, canvas, select")].filter((e) => { const r = e.getBoundingClientRect(); return r.height > 0 && r.bottom > innerHeight + 1 && vis(e) && !e.closest("[data-allow-overflow], .scroll-y, [role=dialog]"); }).slice(0, 3).map((e) => (e.className || e.tagName) + ":" + (e.textContent || "").trim().slice(0, 20));
    for (const dlg of document.querySelectorAll("[role=dialog]")) if (dlg.scrollHeight > dlg.clientHeight + 1 && !dlg.closest("[data-allow-overflow]")) clipped.push("DIALOG-SCROLLS:" + (dlg.getAttribute("aria-label") || ""));
    return { sh: d.scrollHeight, sw: d.scrollWidth, ih: innerHeight, iw: innerWidth, off, clipped };
  });
  const ok = m.sh <= m.ih + 1 && m.sw <= m.iw + 1 && !m.clipped.length;
  if (!ok) bad.push(name);
  console.log(`${tag} ${ok ? "OK  " : "FAIL"} ${name.padEnd(16)} h ${m.sh}/${m.ih} w ${m.sw}/${m.iw} ${m.off.length ? "wide:" + m.off.join(",") : ""} ${m.clipped.length ? "CLIPPED:" + m.clipped.join(" | ") : ""}`);
  if (out) await a.screenshot({ path: `${out}/${name}.png` });
};
// new visitor
await a.goto(base); await a.waitForTimeout(1200);
await fit("home-new");
await a.fill("#nick", "roddy");
await a.click("text=Done").catch(() => {});
await a.waitForTimeout(300);
await fit("home-play");
await a.click("text=Learn basketball"); await fit("home-learn");
await a.goto(base + "/learn"); await fit("learn-hub");
await a.goto(base + "/learn/b1"); await fit("lesson-card");
await a.goto(base + "/learn/a1"); await a.click("text=/^Next$/"); await fit("lesson-diagram");
await a.goto(base + "/learn/b2"); await fit("lesson-zones");
await a.goto(base + "/learn/h2");
for (let i = 0; i < 8; i++) { const n = a.locator("text=/^Next$/"); if (await n.count()) await n.click(); else break; }
await a.click("text=Check what you learned");
await a.locator(".quiz-choice").first().click(); await fit("quiz-answered");
for (let i = 0; i < 5; i++) { const b = a.locator("button:has-text('Next question'), button:has-text('Finish')"); if (!(await b.count())) break; const t = await b.innerText(); if (/next/i.test(t)) { await b.click(); await a.locator(".quiz-choice").first().click(); } else { await b.click(); break; } }
await fit("lesson-done");
await a.goto(base + "/learn/review"); await fit("review");
await a.goto(base + "/?mode=play"); await a.waitForTimeout(500);
if (game) {
  await a.click("text=Create a game");
  await a.waitForURL(/\/r\/[A-Z]{4}/);
  await a.waitForTimeout(800);
  await fit("lobby-alone");
  for (let i = 0; i < 7; i++) { await a.click("text=+ Add practice bot"); await a.waitForTimeout(250); }
  await fit("lobby-8");
  await a.click("text=/Tip off/");
  await a.waitForTimeout(1500);
  await fit("preview");
  const used = new Set(); let shotDone = false, playShot = false, sawLastRecap = false;
  const t0 = Date.now();
  while (Date.now() - t0 < 300000) {
    if (await a.locator("text=Run It Back").count()) break;
    const tc = (await a.locator(".tc-text").innerText().catch(() => "")) || "";
    if (tc.includes("Round over") && !shotDone) { shotDone = true; await a.waitForTimeout(1800); await fit("shot"); await a.waitForTimeout(3000); await fit("recap"); }
    if (!sawLastRecap && (await a.locator(".overlay [aria-label='Round recap']").count()) && (await a.locator(".rp-text").innerText().catch(() => "")).includes("5/5")) { sawLastRecap = true; await fit("recap-last"); }
    if (await a.locator("button:has-text('Skip')").count()) await a.click("button:has-text('Skip')").catch(() => {});
    if (await a.locator("input#answer.armed").count()) {
      if (!playShot) { playShot = true; await fit("my-turn"); }
      const txt = await a.locator(".prompt").innerText();
      const q = idx.questions.find((x) => txt.includes(x.prompt));
      if (q) {
        const ids = Object.keys(q.eligible).filter((id) => P.get(id).rec && !used.has(P.get(id).name));
        const n = P.get(ids[Math.floor(Math.random() * ids.length)]).name; used.add(n);
        await a.fill("#answer", n); await a.click("button:has-text('Pass')");
      }
    }
    await a.waitForTimeout(300);
  }
  for (let i = 0; i < 40 && (await a.locator(".overlay").count()); i++) await a.waitForTimeout(500);
  await a.waitForTimeout(800);
  await fit("results");
  await a.click("text=Starting fives"); await fit("results-fives");
}
console.log(tag, "FAILED:", bad.length ? bad.join(" ") : "none", errs.length ? "errors " + errs.join("|") : "");
await browser.close();
process.exit(bad.length || errs.length ? 1 : 0);
