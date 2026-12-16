import { test, expect } from "@playwright/test";

const RACKET = "/rackets/bullpadel-elite-02-2027";
const MARKERS = /sevenoaks|\/partners\/|partner-lockup|footer-partnership|rb-7op-prefix/i;

test.describe("Sevenoaks Padel partnership at /7op", () => {
  test("/7op shows the partnership and is noindex", async ({ page, request }) => {
    const res = await request.get("/7op");
    expect(res.status()).toBe(200);
    expect(res.headers()["x-robots-tag"]).toMatch(/noindex/);
    await page.goto("/7op");
    await expect(page.getByTestId("partner-lockup")).toBeVisible();
    await expect(page.getByTestId("footer-partnership")).toBeVisible();
    await expect(page.getByRole("complementary", { name: "Partnership" })).toBeVisible();
    await expect(page.locator('meta[name="robots"]')).toHaveAttribute("content", /noindex/);
  });

  test("/7op/about shows the partnership panel and is noindex", async ({ page, request }) => {
    const res = await request.get("/7op/about");
    expect(res.status()).toBe(200);
    expect(res.headers()["x-robots-tag"]).toMatch(/noindex/);
    await page.goto("/7op/about");
    await expect(page.getByTestId("partner-lockup")).toBeVisible();
    await expect(page.locator("#partner-heading")).toHaveText(/Sevenoaks Padel/);
  });

  test("navigation from /7op stays under /7op", async ({ page }) => {
    await page.goto("/7op", { waitUntil: "networkidle" });
    const hrefs = await page.locator("a[href^='/']").evaluateAll((as) => as.map((a) => a.getAttribute("href") ?? ""));
    const escaped = hrefs.filter(
      (h) => !(h === "/7op" || h.startsWith("/7op/") || h.startsWith("/7op?") || h.startsWith("/7op#")) && !/\.[a-z0-9]+$/i.test(h.split(/[?#]/)[0])
    );
    expect(escaped).toEqual([]);
    const about = page.locator('header a[href="/7op/about"]:visible').first();
    if (await about.count()) {
      await about.click();
    } else {
      await page.getByRole("button", { name: /Open menu/i }).click();
      await page.locator('#mobile-navigation a[href="/7op/about"]').click();
    }
    await page.waitForURL(/\/7op\/about$/);
    await expect(page.getByTestId("partner-lockup")).toBeVisible();
  });

  for (const path of ["/", "/about", RACKET, "/compare", "/disclosure", "/llms.txt", "/sitemap.xml"]) {
    test(`${path} has no partnership branding`, async ({ request }) => {
      const res = await request.get(path);
      expect(res.status()).toBe(200);
      expect(res.headers()["x-robots-tag"]).toBeUndefined();
      expect(await res.text()).not.toMatch(MARKERS);
    });
  }

  test("sitemap and llms.txt do not list /7op", async ({ request }) => {
    for (const path of ["/sitemap.xml", "/llms.txt", "/robots.txt"]) {
      const body = await (await request.get(path)).text();
      expect(body).not.toMatch(/\/7op/);
    }
  });
});
