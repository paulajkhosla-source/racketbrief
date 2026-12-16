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


  const CLUB = "https://sevenoakspadel.co.uk/";
  const LOGO_PAGES: Record<string, number> = {
    // Visible club logo images per viewport: header shows the monogram below sm and the wordmark from sm.
    "/7op": 0,
    "/7op/about": 0,
    ["/7op" + RACKET]: 0,
  };

  for (const path of Object.keys(LOGO_PAGES)) {
    test(`${path}: every club logo links to the Sevenoaks Padel website`, async ({ page }) => {
      await page.goto(path, { waitUntil: "networkidle" });
      const logos = page.locator('img[src^="/partners/"]');
      const total = await logos.count();
      expect(total).toBeGreaterThan(0);
      let visible = 0;
      for (let i = 0; i < total; i++) {
        const img = logos.nth(i);
        const info = await img.evaluate((el) => {
          const a = el.closest("a");
          return {
            alt: el.getAttribute("alt"),
            nested: a ? a.querySelectorAll("a").length + (a.parentElement?.closest("a") ? 1 : 0) : -1,
            href: a?.getAttribute("href") ?? null,
            target: a?.getAttribute("target") ?? null,
            rel: a?.getAttribute("rel") ?? "",
            shown: !!(el as HTMLElement).offsetParent || (el as HTMLElement).getClientRects().length > 0,
          };
        });
        expect(info.href, `logo ${i} on ${path} is linked`).toBe(CLUB);
        expect(info.target).toBe("_blank");
        expect(info.rel.split(/\s+/)).toContain("noopener");
        expect(info.alt).toBe("");
        expect(info.nested, "no nested links").toBe(0);
        if (info.shown) visible++;
      }
      expect(visible).toBeGreaterThan(0);

      const links = page.getByRole("link", { name: /^Sevenoaks Padel Club website/ });
      const linkCount = await links.count();
      expect(linkCount).toBeGreaterThan(0);
      for (let i = 0; i < linkCount; i++) {
        const link = links.nth(i);
        await expect(link).toHaveAttribute("href", CLUB);
        await expect(link).toHaveAttribute("target", "_blank");
        expect((await link.getAttribute("rel")) ?? "").toMatch(/\bnoopener\b/);
        if (await link.isVisible()) {
          const box = await link.boundingBox();
          expect(box!.width).toBeGreaterThanOrEqual(24);
          expect(box!.height).toBeGreaterThanOrEqual(24);
          await link.focus();
          const outline = await link.evaluate((el) => {
            const cs = getComputedStyle(el);
            return { style: cs.outlineStyle, width: parseFloat(cs.outlineWidth) };
          });
          expect(outline.style).not.toBe("none");
          expect(outline.width).toBeGreaterThan(0);
        }
      }
      // The prefix script must leave the absolute club links alone.
      expect(await page.locator(`a[href="${CLUB}"]`).count()).toBe(linkCount);
      expect(page.url()).toContain(path);
    });
  }

  for (const path of ["/", "/about", RACKET]) {
    test(`${path} has no link to the club site`, async ({ request }) => {
      expect(await (await request.get(path)).text()).not.toContain("sevenoakspadel");
    });
  }

  test("sitemap and llms.txt do not list /7op", async ({ request }) => {
    for (const path of ["/sitemap.xml", "/llms.txt", "/robots.txt"]) {
      const body = await (await request.get(path)).text();
      expect(body).not.toMatch(/\/7op/);
    }
  });
});
