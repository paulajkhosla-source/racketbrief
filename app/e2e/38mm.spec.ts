import { test, expect } from "@playwright/test";

test.describe("/38mm preview route", () => {
  test("renders, is noindex,nofollow and stays out of the sitemap", async ({ page, request }) => {
    const res = await request.get("/38mm");
    expect(res.status()).toBe(200);
    const html = await res.text();
    expect(html).not.toContain('data-testid="r38-intro"'); // intro is client-only

    await page.goto("/38mm");
    await expect(page.getByRole("heading", { level: 1 })).toContainText(/plain English/i);
    const robots = await page.locator('meta[name="robots"]').getAttribute("content");
    expect(robots).toMatch(/noindex/);
    expect(robots).toMatch(/nofollow/);

    const ways = page.getByTestId("r38-way");
    await expect(ways).toHaveCount(4);
    const hrefs = await ways.evaluateAll((els) => els.map((el) => el.getAttribute("href")));
    expect(hrefs).toEqual(["/find/first", "/find/upgrade", "/find/like", "/upgrade"]);
    await expect(page.getByTestId("r38-gb")).toBeVisible();
    // same filtered list as the home page section (getGbDisplay), so at most 10 + 10
    const rows = await page.getByTestId("r38-gb-row").count();
    expect(rows).toBeGreaterThan(0);
    expect(rows).toBeLessThanOrEqual(20);
    await expect(page.getByTestId("r38-disclosure")).toContainText(/may earn a commission at no extra cost/i);

    const sitemap = await (await request.get("/sitemap.xml")).text();
    expect(sitemap).toContain("<urlset");
    expect(sitemap).not.toMatch(/38mm/i);
    await expect(page.locator('header a[href="/38mm"]')).toHaveCount(0);
  });

  test("intro plays on first visit, Skip closes it and it does not replay", async ({ page }) => {
    await page.goto("/38mm");
    const intro = page.getByTestId("r38-intro");
    await expect(intro).toBeVisible();
    const skip = page.getByTestId("r38-skip");
    await expect(skip).toBeFocused();
    // the page underneath is rendered, not hidden
    await expect(page.getByRole("heading", { level: 1 })).toBeAttached();
    await skip.click();
    await expect(intro).toHaveCount(0);
    await expect(page.locator("#r38-h1")).toBeFocused();
    await page.reload();
    await page.waitForLoadState("networkidle");
    await expect(page.getByTestId("r38-intro")).toHaveCount(0);
  });

  test("reduced motion skips the intro and keeps the poster", async ({ browser }) => {
    const ctx = await browser.newContext({ reducedMotion: "reduce" });
    const page = await ctx.newPage();
    await page.goto("/38mm");
    await page.waitForLoadState("networkidle");
    await expect(page.getByTestId("r38-intro")).toHaveCount(0);
    await expect(page.getByTestId("r38-stage")).not.toHaveAttribute("data-live", "true");
    await ctx.close();
  });
});
