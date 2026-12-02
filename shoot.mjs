// Builder's screenshot harness: node shoot.mjs <round> ; uses system Chrome via @playwright/test
import { chromium } from "./app/node_modules/@playwright/test/index.mjs";
const round = process.argv[2] || "r1";
const base = "http://localhost:3100";
const like = "nox-at10-genius-18k-alum-2026";
const pages = [
  ["home", "/"],
  ["find-first", "/find/first"],
  ["find-like", "/find/like"],
  ["results-like", null],
  ["results-first", null],
  ["rackets", "/rackets"],
  ["racket-detail", `/rackets/${like}`],
  ["compare", `/compare?ids=${like},bullpadel-vertex-05-hybrid-2027,bullpadel-hack-05-hybrid-2027`],
  ["how-we-rank", "/how-we-rank"],
  ["disclosure", "/disclosure"],
];
const browser = await chromium.launch({ executablePath: "/usr/bin/google-chrome", args: ["--no-sandbox"] });
const out = [];
for (const [vw, vh, tag, mobile] of [[390, 844, "mobile", true], [1440, 900, "desktop", false]]) for (const theme of ["dark", "light"]) {
  const ctx = await browser.newContext({ viewport: { width: vw, height: vh }, deviceScaleFactor: 2, isMobile: mobile, hasTouch: mobile, colorScheme: theme });
  await ctx.addInitScript((t) => { try { localStorage.setItem("theme", t); localStorage.setItem("rb-theme", t); } catch {} }, theme);
  const page = await ctx.newPage();
  const errs = []; page.on("pageerror", (e) => errs.push(String(e))); page.on("console", (m) => m.type() === "error" && errs.push(m.text()));
  for (const [name, path0] of pages) {
    let path = path0;
    if (name === "results-like") path = `/results?path=like&likedId=${like}&keep=connection,bite&budgetMax=250`;
    if (name === "results-first") path = `/results?path=first&level=beginner&budgetMax=100&arm=none`;
    if (globalThis.SHARE && name.startsWith("results")) path = globalThis.SHARE[name];
    const t0 = Date.now();
    const r = await page.goto(base + path, { waitUntil: "networkidle", timeout: 60000 }).catch((e) => ({ status: () => String(e).slice(0, 80) }));
    await page.waitForTimeout(1200);
    const f = `/workspace/racketbrief/screenshots-review/${round}-${tag}-${theme}-${name}.png`;
    await page.screenshot({ path: f, fullPage: name !== "home" ? false : true });
    out.push(`${r.status()} ${Date.now() - t0}ms ${f}`);
  }
  if (errs.length) out.push(`ERRORS ${tag}-${theme}: ` + [...new Set(errs)].slice(0, 6).join(" | "));
  await ctx.close();
}
await browser.close();
console.log(out.join("\n"));
