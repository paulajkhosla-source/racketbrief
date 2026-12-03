import { test, expect } from "@playwright/test";
import { readFileSync } from "node:fs";
import path from "node:path";

type P = { rank: number; player: string; racketBrand: string | null; racketModel: string | null; catalogueId: string | null };
const gb = JSON.parse(readFileSync(path.resolve(__dirname, "../../data/gb-top10.json"), "utf8")) as { men: P[]; women: P[] };
const shownMen = gb.men.filter((p) => p.racketBrand);
const shownWomen = gb.women.filter((p) => p.racketBrand);
const hiddenAll = [...gb.men, ...gb.women].filter((p) => !p.racketBrand);

test.describe("Homepage: What GB's top players use", () => {
  test("renders only confirmed players, with the men's list first, a 'showing' line and sources for the shown", async ({ page }) => {
    await page.goto("/");
    await expect(page.getByRole("heading", { level: 2, name: "What GB's top players use" })).toBeVisible();
    await expect(page.getByText(/top 10 play/i)).toHaveCount(0);
    const men = page.getByTestId("gb-top10-men");
    await expect(men.getByTestId("gb-top10-row")).toHaveCount(shownMen.length);
    await expect(men).toContainText(gb.men.find((p) => p.racketBrand)!.player);
    await expect(men.getByRole("link", { name: /Bullpadel Hack 05/ })).toHaveAttribute("href", "/rackets/bullpadel-hack-05-2027");
    await expect(page.getByTestId("gb-top10-women")).toBeHidden();
    await expect(page.getByTestId("gb-top10-shown-note")).toContainText(
      "Showing players whose racket we've confirmed; more as we confirm them."
    );
    await expect(page.getByTestId("gb-top10-note")).toContainText(/Rankings: GB ranking \(FIP\), as of 30 Nov 2026/);
    await page.getByTestId("gb-top10-sources").locator("summary").click();
    await expect(page.getByTestId("gb-top10-sources").locator("a")).toHaveCount(shownMen.length + shownWomen.length);
  });

  test("hides 'Not confirmed' rows on both tabs, keeps GB rank tags, and switches tabs", async ({ page }) => {
    await page.goto("/");
    const men = page.getByTestId("gb-top10-men");
    for (const p of gb.men.filter((q) => !q.racketBrand)) await expect(men).not.toContainText(p.player);
    await expect(men.getByText("Not confirmed", { exact: true })).toHaveCount(0);
    await expect(men).not.toContainText("Samuel Jones");
    await expect(men.getByTestId("gb-top10-row")).toHaveCount(5);
    const menTags = await men.getByTestId("gb-top10-rank").allTextContents();
    expect(menTags).toEqual(shownMen.map((p) => `M${p.rank}`));
    await page.getByRole("tab", { name: "Women", exact: true }).click();
    const women = page.getByTestId("gb-top10-women");
    await expect(women).toBeVisible();
    await expect(women.getByTestId("gb-top10-row")).toHaveCount(shownWomen.length);
    await expect(women).toContainText("Aimee Gibson");
    for (const p of gb.women.filter((q) => !q.racketBrand)) await expect(women).not.toContainText(p.player);
    await expect(women.getByText("Not confirmed", { exact: true })).toHaveCount(0);
    const womenTags = await women.getByTestId("gb-top10-rank").allTextContents();
    expect(womenTags).toEqual(shownWomen.map((p) => `W${p.rank}`));
    expect(hiddenAll.length).toBeGreaterThan(0);
    await expect(page.getByTestId("gb-top10-sources")).not.toContainText(hiddenAll[0].player);
    await page.getByRole("tab", { name: "Men", exact: true }).click();
    await expect(page.getByTestId("gb-top10-men")).toBeVisible();
  });

  test("brand-only rows are styled more lightly than model rows", async ({ page }) => {
    await page.goto("/");
    const modelRow = page.getByTestId("gb-top10-men").locator('[data-kind="model"]').first();
    const brandRow = page.getByTestId("gb-top10-men").locator('[data-kind="brand"]').first();
    await expect(modelRow).toBeVisible();
    await expect(brandRow).toBeVisible();
    const op = async (l: typeof modelRow) => Number(await l.evaluate((e) => getComputedStyle(e).opacity));
    expect(await op(brandRow)).toBeLessThan(await op(modelRow));
  });

  test("racket links go to RacketBrief racket pages that resolve", async ({ page, request }) => {
    await page.goto("/");
    const expected = [...gb.men, ...gb.women].filter((p) => p.catalogueId).map((p) => `/rackets/${p.catalogueId}`);
    const hrefs: string[] = [];
    for (const tab of ["Men", "Women"]) {
      await page.getByRole("tab", { name: tab, exact: true }).click();
      const links = page.locator('[role="tabpanel"]:not([hidden]) [data-testid="gb-top10-racket-link"]');
      for (const h of await links.evaluateAll((els) => els.map((e) => e.getAttribute("href") ?? ""))) hrefs.push(h);
    }
    expect(hrefs.sort()).toEqual(expected.sort());
    for (const h of hrefs) {
      expect(h.startsWith("/rackets/")).toBe(true);
      const res = await request.get(h);
      expect(res.status(), h).toBe(200);
    }
  });

  test("fits a 390px screen without sideways scrolling", async ({ page }) => {
    await page.setViewportSize({ width: 390, height: 844 });
    await page.goto("/");
    await page.getByRole("heading", { level: 2, name: "What GB's top players use" }).scrollIntoViewIfNeeded();
    const overflow = await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);
    expect(overflow).toBeLessThanOrEqual(0);
  });
  test("the page HTML has no hidden player names, notes or sources, and still has the shown rows", async ({ request }) => {
    const res = await request.get("/");
    expect(res.status()).toBe(200);
    const html = await res.text();
    const hidden = [...gb.men, ...gb.women].filter((p) => !p.racketBrand);
    expect(hidden.length).toBeGreaterThan(0);
    for (const p of hidden) expect(html, p.player).not.toContain(p.player);
    for (const name of ["Samuel Jones", "Sam Jones", "Medina Murphy", "Lobo Wordsworth", "Dollimore", "Götke", "De La Mare", "Quirk", "Çiftçi"]) {
      expect(html, name).not.toContain(name);
    }
    expect(html).not.toContain("samjonespadel.com");
    expect(html).not.toContain("BZpqefnApxw");
    for (const p of [...shownMen, ...shownWomen]) expect(html, p.player).toContain(p.player);
  });
});
