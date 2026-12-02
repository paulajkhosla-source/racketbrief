import { test, expect, type Page } from "@playwright/test";
import fs from "node:fs";
import path from "node:path";

const ORIGIN = "https://racketbrief.xyz";

interface R { id: string; brand: string; model: string; audience: string; specs: Record<string, { value: unknown }> }
const rackets: R[] = JSON.parse(fs.readFileSync(path.resolve(__dirname, "../../data/catalogue/rackets.json"), "utf8")).rackets;
const adults = rackets.filter((r) => r.audience !== "junior");
const has = (r: R, k: string) => r.specs[k]?.value != null;

async function sitemapUpgradeSlugs(page: Page): Promise<string[]> {
  const xml = await (await page.request.get("/sitemap.xml")).text();
  return [...xml.matchAll(/<loc>[^<]*\/upgrade\/([^<]+)<\/loc>/g)].map((m) => m[1]);
}
async function jsonLd(page: Page): Promise<Record<string, any>[]> {
  const raw = await page.locator('script[type="application/ld+json"]').allTextContents();
  return raw.flatMap((t) => { const p = JSON.parse(t); return Array.isArray(p) ? p : [p]; });
}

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
