import { test, expect, type Page } from "@playwright/test";

const ORIGIN = "https://racketbrief.xyz";

async function jsonLd(page: Page): Promise<Record<string, any>[]> {
  const raw = await page.locator('script[type="application/ld+json"]').allTextContents();
  return raw.flatMap((t) => {
    const parsed = JSON.parse(t); // throws if invalid JSON
    return Array.isArray(parsed) ? parsed : [parsed];
  });
}

test.describe("SEO: landing pages, sitemap, structured data", () => {
  test("budget landing page: heading, ranked rows under £100, canonical, Open Graph, ItemList and BreadcrumbList", async ({ page }) => {
    await page.goto("/best/best-padel-rackets-under-100");
    await expect(page.getByRole("heading", { level: 1, name: /under £100/i })).toBeVisible();
    await expect(page.getByText(/prices checked \d+ \w+ \d{4}/i).first()).toBeVisible();

    const rows = page.getByTestId("landing-row");
    await expect(rows).toHaveCount(15);
    const prices = (await rows.locator(".font-mono-num.text-base").allTextContents()).map((t) => Number(t.replace(/[^0-9.]/g, "")));
    expect(prices).toHaveLength(15);
    for (const p of prices) expect(p).toBeLessThan(100);
    await expect(rows.first().getByRole("link", { name: /Full specs/ })).toHaveAttribute("href", /^\/rackets\/.+/);

    await expect(page.locator('link[rel="canonical"]')).toHaveAttribute("href", `${ORIGIN}/best/best-padel-rackets-under-100`);
    await expect(page.locator('meta[property="og:title"]')).toHaveAttribute("content", /Under £100.*RacketBrief/);
    await expect(page.locator('meta[property="og:url"]')).toHaveAttribute("content", `${ORIGIN}/best/best-padel-rackets-under-100`);
    await expect(page.locator('meta[property="og:image"]')).toHaveAttribute("content", `${ORIGIN}/og.png`);
    await expect(page.locator('meta[name="description"]')).toHaveAttribute("content", /in UK stock, from £/);

    const ld = await jsonLd(page);
    const list = ld.find((d) => d["@type"] === "ItemList")!;
    expect(list.itemListElement).toHaveLength(15);
    expect(list.itemListElement.map((e: any) => e.position)).toEqual(Array.from({ length: 15 }, (_, i) => i + 1));
    expect(list.itemListElement[0].url).toMatch(new RegExp(`^${ORIGIN}/rackets/`));
    const crumbs = ld.find((d) => d["@type"] === "BreadcrumbList")!;
    expect(crumbs.itemListElement.map((e: any) => e.name)[0]).toBe("Home");
    expect(crumbs.itemListElement.at(-1).item).toBe(`${ORIGIN}/best/best-padel-rackets-under-100`);
  });

  test("brand page and hub list their pages and link onwards", async ({ page }) => {
    await page.goto("/best");
    await expect(page.getByRole("heading", { level: 1, name: /buying guides/i })).toBeVisible();
    await expect(page.getByRole("link", { name: /Best padel rackets for beginners/i }).first()).toBeVisible();
    await expect(page.locator('a[href^="/compare/"]').first()).toBeVisible();
    await page.goto("/brands/bullpadel");
    await expect(page.getByRole("heading", { level: 1, name: /Bullpadel padel rackets/i })).toBeVisible();
    await expect(page.getByTestId("landing-row").first()).toBeVisible();
  });

  test("racket page has valid Product JSON-LD with GBP offers, canonical and a breadcrumb", async ({ page }) => {
    await page.goto("/rackets/bullpadel-vertex-05-geo-2026");
    await expect(page.locator('link[rel="canonical"]')).toHaveAttribute("href", `${ORIGIN}/rackets/bullpadel-vertex-05-geo-2026`);
    const ld = await jsonLd(page);
    const product = ld.find((d) => d["@type"] === "Product")!;
    expect(product.name).toMatch(/Vertex 05 Geo/);
    expect(product.brand.name).toBe("Bullpadel");
    expect(product.offers.priceCurrency).toBe("GBP");
    expect(product.offers.offers.length).toBeGreaterThan(0);
    for (const o of product.offers.offers) {
      expect(typeof o.price).toBe("number");
      expect(["https://schema.org/InStock", "https://schema.org/OutOfStock"]).toContain(o.availability);
    }
    expect(product.additionalProperty.map((p: any) => p.name)).toContain("Shape");
    expect(ld.find((d) => d["@type"] === "BreadcrumbList")).toBeTruthy();
  });

  test("comparison page renders a two-racket table and ItemList", async ({ page }) => {
    await page.goto("/best");
    const href = await page.locator('a[href^="/compare/"]').first().getAttribute("href");
    await page.goto(href!);
    await expect(page.getByRole("heading", { level: 1 })).toContainText(" vs ");
    await expect(page.getByRole("table")).toBeVisible();
    await expect(page.getByRole("link", { name: /Open interactive compare/ })).toBeVisible();
    const ld = await jsonLd(page);
    expect(ld.find((d) => d["@type"] === "ItemList")!.itemListElement).toHaveLength(2);
    await expect(page.locator('link[rel="canonical"]')).toHaveAttribute("href", `${ORIGIN}${href}`);
  });

  test("sitemap.xml lists guides, brands, comparisons and rackets with unique absolute URLs; robots.txt points at it", async ({ request }) => {
    const res = await request.get("/sitemap.xml");
    expect(res.status()).toBe(200);
    expect(res.headers()["content-type"]).toContain("xml");
    const xml = await res.text();
    expect(xml).toContain("<urlset");
    const locs = [...xml.matchAll(/<loc>(.*?)<\/loc>/g)].map((m) => m[1]);
    expect(locs.length).toBeGreaterThan(300);
    expect(new Set(locs).size).toBe(locs.length);
    for (const l of locs) expect(l.startsWith(ORIGIN)).toBe(true);
    for (const must of ["/", "/best", "/brands", "/best/best-padel-rackets-under-100", "/brands/bullpadel", "/rackets/bullpadel-vertex-05-geo-2026", "/contact", "/privacy"]) {
      expect(locs).toContain(`${ORIGIN}${must === "/" ? "/" : must}`);
    }
    expect(locs.some((l) => l.includes("/compare/") && l.includes("-vs-"))).toBe(true);
    expect(locs.some((l) => l.includes("/results"))).toBe(false);

    const robots = await (await request.get("/robots.txt")).text();
    expect(robots).toMatch(/User-Agent: \*/i);
    expect(robots).toContain(`Sitemap: ${ORIGIN}/sitemap.xml`);
  });

  test("home includes Impact site-verification meta with a value attribute", async ({ page }) => {
    await page.goto("/");
    const tag = page.locator('meta[name="impact-site-verification"]');
    await expect(tag).toHaveAttribute("value", "f4524a29-27df-4ee2-9bfb-92015967267c");
    expect(await tag.getAttribute("content")).toBeNull();
  });

  test("home, nav and footer link to the new pages", async ({ page }) => {
    await page.goto("/");
    await expect(page.locator('#guides-heading')).toBeVisible();
    await expect(page.locator('main a[href="/best/best-padel-rackets-for-beginners"]').first()).toBeVisible();
    const footer = page.locator("footer");
    await expect(footer.locator('a[href="/best"]')).toBeVisible();
    await expect(footer.locator('a[href="/brands"]')).toBeVisible();
    await expect(footer.locator('a[href="/best/best-padel-rackets-under-100"]')).toBeVisible();
    await expect(footer.locator('a[href="/contact"]')).toBeVisible();
    await expect(footer.locator('a[href="/privacy"]')).toBeVisible();
    const canonical = await page.locator('link[rel="canonical"]').getAttribute("href");
    expect(canonical).toMatch(new RegExp(`^${ORIGIN}/?$`));
  });

  test("unknown guide slugs 404", async ({ request }) => {
    expect((await request.get("/best/not-a-real-guide")).status()).toBe(404);
    expect((await request.get("/compare/a-vs-b")).status()).toBe(404);
  });
});
