import { test, expect, type Page } from "@playwright/test";
import fs from "node:fs";
import path from "node:path";
import type { Racket } from "../../engine/types";
import { upgradeCheck } from "../../engine/upgrade";

const ORIGIN = "https://racketbrief.xyz";

const rackets: Racket[] = JSON.parse(fs.readFileSync(path.resolve(__dirname, "../../data/catalogue/rackets.json"), "utf8")).rackets;
const adults = rackets.filter((r) => r.audience !== "junior");
const has = (r: Racket, k: keyof Racket["specs"]) => r.specs[k]?.value != null;

async function sitemapUpgradeSlugs(page: Page): Promise<string[]> {
  const xml = await (await page.request.get("/sitemap.xml")).text();
  return [...xml.matchAll(/<loc>[^<]*\/upgrade\/([^<]+)<\/loc>/g)].map((m) => m[1]);
}
async function jsonLd(page: Page): Promise<Record<string, any>[]> {
  const raw = await page.locator('script[type="application/ld+json"]').allTextContents();
  return raw.flatMap((t) => { const p = JSON.parse(t); return Array.isArray(p) ? p : [p]; });
}

test.describe("Oxdog search landing page without JavaScript", () => {
  // Ask Next to send the metadata in the initial head, including on the dev server.
  test.use({ javaScriptEnabled: false, userAgent: "Google-InspectionTool/1.0" });
  const pairPath = "/upgrade/oxdog-ultimate-pro-light-2026-vs-oxdog-ultimate-pro-light-2027";
  const url = ORIGIN + pairPath;
  const [y, x] = pairPath.slice("/upgrade/".length).split("-vs-");
  const older = rackets.find((r) => r.id === y);
  const newer = rackets.find((r) => r.id === x);

  if (!older || !newer) {
    const remaining = older ?? newer;
    const destination = remaining ? `/rackets/${remaining.id}` : "/upgrade";
    test("returns a direct 301 to a working replacement after removal", async ({ request }) => {
      const response = await request.get(pairPath, { maxRedirects: 0 });
      expect(response.status()).toBe(301);
      expect(response.headers().location).toBe(destination);
      expect((await request.get(destination, { maxRedirects: 0 })).status()).toBe(200);
    });

    test("omits the retired comparison from the sitemap and picker", async ({ page }) => {
      const slugs = await sitemapUpgradeSlugs(page);
      expect(slugs).not.toContain(`${y}-vs-${x}`);
      expect(slugs).not.toContain(`${x}-vs-${y}`);
      await page.goto("/upgrade");
      await expect(page.locator(`a[href="${pairPath}"]`)).toHaveCount(0);
    });
    return;
  }

  test("returns an indexable 200 with the ordered comparison in HTML", async ({ page }) => {
    const response = await page.request.get(pairPath, { maxRedirects: 0 });
    expect(response.status()).toBe(200);
    expect(response.headers().location).toBeUndefined();
    expect(response.headers()["x-robots-tag"] ?? "").not.toMatch(/\b(noindex|none)\b/i);
    await page.goto(pairPath);
    const robots = page.locator('meta[name="robots" i], meta[name="googlebot" i]');
    for (const tag of await robots.all()) {
      expect((await tag.getAttribute("content")) ?? "").not.toMatch(/\b(noindex|none)\b/i);
    }

    const names = "Oxdog Ultimate Pro Light 2026 to Oxdog Ultimate Pro Light 2027";
    await expect(page).toHaveTitle(`${names}: Worth the Upgrade? · RacketBrief`);
    await expect(page.locator('link[rel="canonical"]')).toHaveAttribute("href", url);
    await expect(page.locator('meta[property="og:url"]')).toHaveAttribute("content", url);
    const crumbs = (await jsonLd(page)).find((d) => d["@type"] === "BreadcrumbList");
    expect(crumbs?.itemListElement.at(-1)).toMatchObject({ name: names, item: url });
    await expect(page.getByRole("heading", { level: 1 })).toContainText(/Oxdog Ultimate Pro Light 2026.*Oxdog Ultimate Pro Light 2027/);
    const links = page.getByRole("region", { name: "The two rackets" }).getByRole("link");
    await expect(links.nth(0)).toHaveAttribute("href", `/rackets/${y}`);
    await expect(links.nth(1)).toHaveAttribute("href", `/rackets/${x}`);

    const verdict = upgradeCheck(older, newer);
    await expect(page.getByTestId("verdict-headline")).toBeVisible();
    await expect(page.getByTestId("verdict-headline")).toHaveText(verdict.headline);
    if (verdict.armNote) await expect(page.getByTestId("arm-note")).toContainText(verdict.armNote);
    if (verdict.limitedNote) await expect(page.getByTestId("limited-note")).toHaveText(verdict.limitedNote);
    const table = page.getByTestId("diff-table");
    await expect(table.getByRole("rowheader")).toHaveCount(9);
    for (const row of verdict.rows) {
      await expect(table.getByTestId(`row-${row.key}`).getByRole("cell")).toHaveText([row.y, row.x, /\S/]);
    }
  });

  test("is listed once in the sitemap and linked from the picker and both rackets", async ({ page }) => {
    const xml = await (await page.request.get("/sitemap.xml")).text();
    const urls = [...xml.matchAll(/<loc>([^<]+)<\/loc>/g)].map((m) => m[1]);
    expect(urls.filter((loc) => loc === url)).toEqual([url]);
    expect(urls).not.toContain(`${ORIGIN}/upgrade/${x}-vs-${y}`);
    for (const source of ["/upgrade", `/rackets/${y}`, `/rackets/${x}`]) {
      await page.goto(source);
      await expect(page.locator(`a[href="${pairPath}"]`)).toBeVisible();
    }
  });
});

test.describe("Upgrade check", () => {
  test("picker: search both rackets, then see the verdict page", async ({ page }) => {
    await page.goto("/upgrade");
    await expect(page.getByRole("heading", { level: 1, name: /thinking of another/i })).toBeVisible();
    const go = page.getByRole("button", { name: /check the upgrade/i });
    await expect(go).toBeDisabled();

    const slotY = page.getByTestId("slot-y"), slotX = page.getByTestId("slot-x");
    await slotY.getByRole("searchbox").fill("bullpadel vertex");
    const options = slotY.getByTestId("racket-option");
    expect(await options.count()).toBeGreaterThan(0);
    expect(await options.count()).toBeLessThanOrEqual(6);
    await expect(options.first()).toContainText(/bullpadel/i);
    await options.first().click();
    await expect(page.getByTestId("selected-y")).toContainText(/bullpadel/i);
    await expect(go).toBeDisabled();

    await slotX.getByRole("searchbox").fill("nox at10");
    await slotX.getByTestId("racket-option").first().click();
    await expect(page.getByTestId("selected-x")).toContainText(/nox/i);
    await expect(go).toBeEnabled();
    await go.click();

    await expect(page).toHaveURL(/\/upgrade\/.+-vs-.+/);
    await expect(page.getByTestId("verdict-headline")).toBeVisible();
    await expect(page.getByTestId("diff-table").getByRole("row")).toHaveCount(10); // header + nine rows
  });

  test("picker: the same racket can't be picked on both sides, and Enter picks the top match", async ({ page }) => {
    await page.goto("/upgrade");
    const slotY = page.getByTestId("slot-y"), slotX = page.getByTestId("slot-x");
    await slotY.getByRole("searchbox").fill("nox at10");
    await slotY.getByRole("searchbox").press("Enter");
    const chosen = (await page.getByTestId("selected-y").innerText()).split("\n").join(" ");
    expect(chosen).toMatch(/nox/i);
    await slotX.getByRole("searchbox").fill("nox at10");
    const texts = await slotX.getByTestId("racket-option").allInnerTexts();
    expect(texts.some((t) => chosen.includes(t.split("\n")[1] ?? "§§"))).toBe(false);
  });

  test("shareable page for a sitemap pair: verdict, table, canonical, Open Graph, breadcrumbs, indexable", async ({ page }) => {
    const slugs = await sitemapUpgradeSlugs(page);
    expect(slugs.length).toBeGreaterThan(20);
    const slug = slugs[0];
    await page.goto(`/upgrade/${slug}`);
    await expect(page.getByRole("heading", { level: 1 })).toContainText(/Thinking of the/);
    await expect(page.getByTestId("verdict-headline")).toContainText(/\w+/);
    for (const k of ["shape", "balance", "weight", "stiffness", "sweetSpot", "power", "control", "comfort", "price"]) await expect(page.getByTestId(`row-${k}`)).toBeVisible();
    await expect(page.locator('link[rel="canonical"]')).toHaveAttribute("href", `${ORIGIN}/upgrade/${slug}`);
    await expect(page.locator('meta[property="og:title"]')).toHaveAttribute("content", /Worth the Upgrade\? · RacketBrief/);
    await expect(page.locator('meta[property="og:url"]')).toHaveAttribute("content", `${ORIGIN}/upgrade/${slug}`);
    await expect(page.locator('meta[property="og:image"]')).toHaveAttribute("content", `${ORIGIN}/og.png`);
    await expect(page.locator('meta[name="description"]')).toHaveAttribute("content", /.{40,}/);
    await expect(page.locator('meta[name="robots"][content*="noindex"]')).toHaveCount(0);
    const crumbs = (await jsonLd(page)).find((d) => d["@type"] === "BreadcrumbList")!;
    expect(crumbs.itemListElement.at(-1).item).toBe(`${ORIGIN}/upgrade/${slug}`);
    await expect(page.getByRole("link", { name: /swap them round/i })).toHaveAttribute("href", new RegExp(`/upgrade/.+-vs-.+`));
  });

  test("a valid pair outside the sitemap set still works, but is noindex", async ({ page }) => {
    const listed = new Set(await sitemapUpgradeSlugs(page));
    const [a, b] = adults.filter((r) => has(r, "shape") && has(r, "balance") && has(r, "weightMin") && has(r, "core"));
    const slug = `${a.id}-vs-${b.id}`;
    expect(listed.has(slug)).toBe(false);
    const res = await page.goto(`/upgrade/${slug}`);
    expect(res?.status()).toBe(200);
    await expect(page.getByTestId("verdict-headline")).toBeVisible();
    await expect(page.locator('meta[name="robots"]')).toHaveAttribute("content", /noindex/);
    await expect(page.locator('link[rel="canonical"]')).toHaveAttribute("href", `${ORIGIN}/upgrade/${slug}`);
  });

  test("unknown specs show 'Unknown' and a limited verdict, never a guess", async ({ page }) => {
    const known = adults.find((r) => has(r, "shape") && has(r, "balance") && has(r, "weightMin") && has(r, "core"))!;
    const gappy = adults.find((r) => has(r, "shape") && !has(r, "balance") && !has(r, "weightMin") && r.id !== known.id)!;
    expect(gappy).toBeTruthy();
    await page.goto(`/upgrade/${known.id}-vs-${gappy.id}`);
    await expect(page.getByTestId("limited-note")).toContainText(/Verdict limited/);
    await expect(page.getByTestId("limited-note")).toContainText(/nothing here is guessed/);
    await expect(page.getByTestId("row-balance")).toContainText("Unknown");
    await expect(page.getByTestId("row-weight")).toContainText("Unknown");
    await expect(page.getByTestId("full-note")).toHaveCount(0);
  });

  test("a bad slug is a 404", async ({ page }) => {
    const real = rackets[0].id;
    for (const bad of ["not-a-pair", `${real}-vs-no-such-racket`, `no-such-racket-vs-${real}`, `${real}-vs-${real}`, `${real}-vs-`]) {
      const res = await page.goto(`/upgrade/${bad}`);
      expect(res?.status(), bad).toBe(404);
      await expect(page.getByRole("heading", { name: /couldn.t find that page/i })).toBeVisible();
    }
  });

  test("entry points: home, nav, and the racket page", async ({ page, isMobile }) => {
    await page.goto("/");
    await expect(page.getByTestId("home-upgrade-link")).toHaveAttribute("href", "/upgrade");
    if (!isMobile) await expect(page.getByRole("navigation", { name: "Primary" }).getByRole("link", { name: /upgrade check/i })).toHaveAttribute("href", "/upgrade");

    const r = adults.find((x) => has(x, "shape") && has(x, "balance"))!;
    await page.goto(`/rackets/${r.id}`);
    await expect(page.getByRole("heading", { name: /thinking of switching from this\?/i })).toBeVisible();
    await page.getByRole("link", { name: /I have this/i }).click();
    await expect(page).toHaveURL(new RegExp(`/upgrade\\?y=${r.id}`));
    await expect(page.getByTestId("selected-y")).toContainText(r.model.split(" ")[0]);
    await expect(page.getByTestId("selected-x")).toHaveCount(0);

    await page.goto(`/rackets/${r.id}`);
    await page.getByRole("link", { name: /thinking of buying this/i }).click();
    await expect(page.getByTestId("selected-x")).toContainText(r.model.split(" ")[0]);
  });

  test("sitemap lists the upgrade check and a capped set of pairs, never both directions", async ({ page }) => {
    const xml = await (await page.request.get("/sitemap.xml")).text();
    expect(xml).toContain(`${ORIGIN}/upgrade</loc>`);
    const slugs = await sitemapUpgradeSlugs(page);
    expect(slugs.length).toBeLessThanOrEqual(300);
    expect(new Set(slugs).size).toBe(slugs.length);
    const flip = new Set(slugs.map((s) => s.split("-vs-").reverse().join("-vs-")));
    expect(slugs.filter((s) => flip.has(s))).toEqual([]);
  });
});
