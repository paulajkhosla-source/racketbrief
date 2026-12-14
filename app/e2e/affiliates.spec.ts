import { test, expect, type Page, type Locator } from "@playwright/test";
import { flagOn, racketId, ballId } from "./fixtures/affiliate";

test.describe("Affiliate links stay off by default", () => {
  test("/affiliate-disclosure returns 200 and is linked from the footer", async ({ page, request }) => {
    expect((await request.get("/affiliate-disclosure")).status()).toBe(200);

    await page.goto("/affiliate-disclosure");
    await expect(page.getByRole("heading", { name: /Affiliate disclosure/i })).toBeVisible();
    await expect(page.getByText(/some links on RacketBrief may be affiliate links/i)).toBeVisible();
    await expect(page.getByText(/may earn a commission at no extra cost/i)).toBeVisible();
    await expect(page.getByText(/doesn't affect rankings or specs/i)).toBeVisible();
    await expect(
      page.getByText(/Retailers we have an affiliate relationship with may be listed first; the lowest price is always shown/i),
    ).toBeVisible();

    await page.goto("/");
    const footer = page.locator("footer");
    await expect(footer.getByRole("link", { name: "Affiliate disclosure", exact: true })).toHaveAttribute(
      "href",
      "/affiliate-disclosure",
    );
  });

  test("a racket page has no awin1 or anrdoezrs links while the flag is off", async ({ page, request }) => {
    const path = "/rackets/nox-at10-genius-18k-alum-2026";
    const res = await request.get(path);
    expect(res.status()).toBe(200);
    const html = await res.text();
    expect(html).not.toMatch(/awin1\.com/i);
    expect(html).not.toMatch(/anrdoezrs\.net/i);
    expect(html).not.toMatch(/rel=["']sponsored nofollow noopener["']/);

    await page.goto(path);
    await expect(page.getByRole("heading", { name: /Retailer prices/i })).toBeVisible();
    const hrefs = await page.locator("a[href]").evaluateAll((els) =>
      els.map((el) => (el as HTMLAnchorElement).href),
    );
    expect(hrefs.filter((h) => /awin1\.com|anrdoezrs\.net/i.test(h))).toEqual([]);
    await expect(page.getByTestId("affiliate-disclosure-line")).toHaveCount(0);
    await expect(page.getByText(/No affiliate tags or referral tracking/i)).toBeVisible();
  });

  test("the approved ball retailer still has only plain links", async ({ page }) => {
    await page.goto("/balls/the-padel-ball-co-padel-balls");
    await expect(page.getByTestId("affiliate-disclosure-line")).toHaveCount(0);
    await expect(page.getByText(/Plain shop links, no affiliate tags/)).toBeVisible();
    const links = page.getByTestId("ball-prices").getByRole("link");
    await expect(links.first()).toBeVisible();
    for (const link of await links.all()) {
      await expect(link).toHaveAttribute("rel", "noopener noreferrer");
      await expect(link).toHaveAttribute("href", /^https:\/\/(www\.)?thepadelballco\.com\//);
      await expect(link).not.toContainText("Affiliate link");
    }
  });

  test("price table and best-price headline stay in the original order while the flag is off", async ({ page }) => {
    await page.goto("/rackets/siux-electra-pro-shadow-2026");
    const racketTable = page
      .locator("section")
      .filter({ has: page.getByRole("heading", { name: /Retailer prices/i }) })
      .locator("table");
    const racketShops = await racketTable.locator("tbody tr td:first-child").allTextContents();
    expect(racketShops.map((s) => s.trim())).toEqual([
      "Everything Padel",
      "PDHSports",
      "Padel Market",
      "Corta Padel",
      "Siux",
    ]);
    await expect(page.getByText("Best UK in-stock price")).toBeVisible();
    await expect(page.getByText("£169.99").first()).toBeVisible();
    await expect(page.getByText(/At Everything Padel/)).toBeVisible();
    await expect(page.getByRole("link", { name: /Visit Everything Padel/ })).toBeVisible();

    await page.goto("/balls/adidas-speed-rx");
    const ballShops = await page
      .getByTestId("ball-prices")
      .locator("tbody tr td:first-child a")
      .allTextContents();
    expect(ballShops.map((s) => s.trim())).toEqual([
      "Padel Market",
      "Everything Padel",
      "Everything Padel",
      "PDHSports",
      "Everything Padel",
      "PDHSports",
      "Padel Market",
      "Corta Padel",
      "Corta Padel",
      "Corta Padel",
    ]);
  });
});

const disclosure = "RacketBrief may earn a commission at no extra cost. It doesn't affect rankings or specs.";

async function checkDisclosure(page: Page) {
  const line = page.getByTestId("affiliate-disclosure-line");
  await expect(line).toBeVisible();
  await expect(line).toHaveText(disclosure);
  const text = await page.getByRole("main").innerText();
  expect(text).toContain(disclosure);
  expect(text.indexOf("£")).toBeGreaterThan(text.indexOf(disclosure));
  await expect(page.locator("p p")).toHaveCount(0);
}

async function checkLinks(section: Locator) {
  const plain = section.locator('a[href="https://direct.example/item"]:visible').first();
  const affiliate = section.locator('a[href^="https://tracking.example/"]:visible').first();
  await expect(plain).toHaveAttribute("rel", "noopener noreferrer");
  await expect(plain).not.toContainText("Affiliate link");
  await expect(affiliate).toHaveAttribute("href", "https://tracking.example/?to=https%3A%2F%2Fpartner.example%2Fitem");
  await expect(affiliate).toHaveAttribute("rel", "sponsored nofollow noopener");
  await expect(affiliate).toContainText("Affiliate link");
  return { plain, affiliate };
}

flagOn.describe("Isolated approved retailer", () => {
  flagOn.describe.configure({ mode: "default" });

  flagOn("racket headline, buy button and table identify their actual offers", async ({ page, shop }) => {
    const response = await page.goto(`${shop}/rackets/${racketId}`);
    expect(response?.status()).toBe(200);
    // Chrome repairs nested paragraphs while parsing, so also check the server markup.
    const html = (await response!.text()).replace(/<script\b[^>]*>[\s\S]*?<\/script>/gi, "");
    expect(html).not.toMatch(/<p\b[^>]*>(?:(?!<\/p>)[\s\S])*?<p\b/i);
    await checkDisclosure(page);
    const main = page.getByRole("main");
    await expect(main).toContainText("£179.99");
    await expect(main).not.toContainText("plain link, no affiliate tag");
    await expect(main).not.toContainText("No affiliate tags or referral tracking.");
    const { plain, affiliate } = await checkLinks(main);
    await expect(plain).toHaveAccessibleName("Direct Shop");
    await expect(affiliate).toHaveAccessibleName(/Visit Partner Shop.*£181\.99.*Affiliate link/);
    await checkLinks(page.getByRole("region", { name: "Retailer prices" }));
  });

  flagOn("compare discloses before the headline and excludes unlinked euro prices", async ({ page, shop }) => {
    await page.goto(`${shop}/compare?ids=${racketId}`);
    await page.getByRole("button", { name: /Add racket/ }).click();
    await expect(page.getByRole("searchbox")).toBeVisible();
    await checkDisclosure(page);
    const table = page.getByRole("table");
    const { plain, affiliate } = await checkLinks(table);
    await expect(plain).toHaveAccessibleName("Direct Shop");
    await expect(affiliate).toHaveAccessibleName(/Partner Shop.*Affiliate link/);
    await expect(table.getByRole("columnheader").last()).toContainText("£179.99");
    await expect(table.getByRole("listitem").filter({ hasText: "Partner Shop" })).toContainText("£181.99");

    await page.goto(`${shop}/compare?ids=nox-equation-soft-advanced-2027`);
    await expect(page.getByRole("table")).toBeVisible();
    await expect(page.locator('a[rel~="sponsored"]')).toHaveCount(0);
    await expect(page.getByTestId("affiliate-disclosure-line")).toHaveCount(0);
  });

  for (const path of ["/results?path=upgrade", "/results/all?path=upgrade", "/brands/head"]) {
    flagOn(`${path} keeps the same ranking and shows both shop prices`, async ({ page, shop }) => {
      const rows = path.startsWith("/brands") ? page.getByTestId("landing-row") : page.getByRole("article");
      const order = () => rows.evaluateAll((items) =>
        items.map((item) => item.querySelector('a[href^="/rackets/"]')?.getAttribute("href")),
      );
      await page.goto(path);
      await expect(rows.first()).toBeVisible();
      const off = await order();
      expect(off).toContain(`/rackets/${racketId}`);

      await page.goto(shop + path);
      await checkDisclosure(page);
      expect(await order()).toEqual(off);
      const row = rows.filter({ has: page.locator(`a[href="/rackets/${racketId}"]`) });
      await expect(row).toContainText("£179.99");
      const { plain, affiliate } = await checkLinks(row);
      await expect(plain).toHaveAccessibleName("Direct Shop");
      await expect(affiliate).toHaveAccessibleName(/Partner Shop.*£181\.99.*Affiliate link/);

      if (path.startsWith("/results/all")) {
        const input = page.getByRole("searchbox");
        await input.fill("Adidas");
        await expect(rows.first()).toContainText(/Adidas/i);
        await expect(page.getByTestId("affiliate-disclosure-line")).toHaveCount(0);
        await input.clear();
        await checkDisclosure(page);
        await page.getByRole("button", { name: "Next", exact: true }).click();
        await expect(page.getByTestId("affiliate-disclosure-line")).toHaveCount(0);
      }
    });
  }

  flagOn("shortlist only discloses a hidden shop when its other prices are open", async ({ page, shop }) => {
    await page.goto(`${shop}/results?path=first`);
    const card = page.getByRole("article").filter({ has: page.locator('a[href="/rackets/siux-obsidian-pro-2027"]') });
    const toggle = card.getByRole("button", { name: /other price/ });
    await expect(toggle).toBeVisible();
    await expect(page.getByTestId("affiliate-disclosure-line")).toHaveCount(0);
    await toggle.click();
    await checkDisclosure(page);
    await expect(card.getByRole("link", { name: /Partner Shop.*Affiliate link/ })).toHaveAttribute("rel", "sponsored nofollow noopener");
    await toggle.click();
    await expect(page.getByTestId("affiliate-disclosure-line")).toHaveCount(0);
  });

  flagOn("ball details disclose before the unit price and label each table link", async ({ page, shop }) => {
    await page.goto(`${shop}/balls/${ballId}`);
    await checkDisclosure(page);
    await expect(page.getByTestId("detail-per-ball")).toHaveText("£1.00");
    await expect(page.getByText(/Plain shop links, no affiliate tags/)).toHaveCount(0);
    const { plain, affiliate } = await checkLinks(page.getByTestId("ball-prices"));
    await expect(plain).toHaveAccessibleName("Direct Shop");
    await expect(affiliate).toHaveAccessibleName(/Partner Shop.*Affiliate link/);
  });

  flagOn("BallBrowser keeps affiliates enabled through hydration and filtering", async ({ page, shop, isMobile }) => {
    if (isMobile) await page.setViewportSize({ width: 320, height: 844 });
    const errors: string[] = [];
    page.on("pageerror", (error) => errors.push(error.message));
    page.on("console", (message) => {
      if (message.type() === "error" && /hydrat/i.test(message.text())) errors.push(message.text());
    });

    const response = await page.goto(`${shop}/balls`);
    const html = (await response!.text()).replace(/<script\b[^>]*>[\s\S]*?<\/script>/gi, "");
    expect(html).toContain('data-testid="affiliate-disclosure-line"');
    expect(html).toContain('rel="sponsored nofollow noopener"');

    // Remove and remount the approved offer so stale server markup cannot pass.
    const search = page.getByRole("searchbox");
    await search.fill("Dunlop");
    await expect(page.getByTestId("affiliate-disclosure-line")).toHaveCount(0);
    await expect(page.locator('a[rel~="sponsored"]')).toHaveCount(0);
    await search.fill("FIP Next Pro");
    await checkDisclosure(page);
    await checkLinks(page.getByRole("main"));
    expect(errors).toEqual([]);
  });

  for (const path of ["/balls", "/balls/best/cheapest-padel-balls", `/balls/compare?ids=${ballId}`]) {
    flagOn(`${path} pairs each per-ball price with the right shop and pack`, async ({ page, shop, isMobile }) => {
      if (isMobile) await page.setViewportSize({ width: 320, height: 844 });
      await page.goto(shop + path);
      await checkDisclosure(page);
      expect(await page.evaluate(() => document.documentElement.scrollWidth - innerWidth)).toBeLessThanOrEqual(0);
      const { plain, affiliate } = await checkLinks(page.getByRole("main"));
      await expect(plain).toHaveAccessibleName(/£1\.00 per ball.*Direct Shop.*4 cans, 12 balls/);
      await expect(affiliate).toHaveAccessibleName(/£2\.00 per ball.*Partner Shop.*1 can, 3 balls.*Affiliate link/);
    });
  }
});
