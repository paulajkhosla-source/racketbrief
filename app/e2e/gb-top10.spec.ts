import { test, expect } from "@playwright/test";
import { readFileSync } from "node:fs";
import path from "node:path";

const gb = JSON.parse(readFileSync(path.resolve(__dirname, "../../data/gb-top10.json"), "utf8")) as {
  men: { player: string; racketBrand: string | null; catalogueId: string | null }[];
  women: { player: string; racketBrand: string | null; catalogueId: string | null }[];
};

test.describe("Homepage: What GB's top 10 play", () => {
  test("renders the men's list first, with the ranking note and sources", async ({ page }) => {
    await page.goto("/");
    const heading = page.getByRole("heading", { level: 2, name: /What GB.s top 10 play/i });
    await expect(heading).toBeVisible();
    const men = page.getByTestId("gb-top10-men");
    await expect(men.getByTestId("gb-top10-row")).toHaveCount(10);
    await expect(men).toContainText(gb.men[0].player);
    await expect(men.getByRole("link", { name: /Bullpadel Hack 05/ })).toHaveAttribute("href", "/rackets/bullpadel-hack-05-2027");
    await expect(page.getByTestId("gb-top10-women")).toBeHidden();
    await expect(page.getByTestId("gb-top10-note")).toContainText(/Rankings: GB ranking \(FIP\), as of 30 Nov 2026/);
    await page.getByTestId("gb-top10-sources").locator("summary").click();
    await expect(page.getByTestId("gb-top10-sources").locator("a")).toHaveCount(20);
  });

  test("switches to women and shows the blanks as Not confirmed", async ({ page }) => {
    await page.goto("/");
    await page.getByRole("tab", { name: "Women", exact: true }).click();
    const women = page.getByTestId("gb-top10-women");
    await expect(women).toBeVisible();
    await expect(women.getByTestId("gb-top10-row")).toHaveCount(10);
    await expect(women).toContainText("Aimee Gibson");
    const blanks = gb.women.filter((p) => !p.racketBrand).length;
    expect(blanks).toBeGreaterThan(0);
    await expect(women.getByText("Not confirmed", { exact: true })).toHaveCount(blanks);
    await page.getByRole("tab", { name: "Men", exact: true }).click();
    await expect(page.getByTestId("gb-top10-men")).toBeVisible();
    const menBlanks = gb.men.filter((p) => !p.racketBrand).length;
    await expect(page.getByTestId("gb-top10-men").getByText("Not confirmed", { exact: true })).toHaveCount(menBlanks);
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
    await page.getByRole("heading", { level: 2, name: /What GB.s top 10 play/i }).scrollIntoViewIfNeeded();
    const overflow = await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);
    expect(overflow).toBeLessThanOrEqual(0);
  });
});
