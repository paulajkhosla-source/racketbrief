import { test, expect, type Page } from "@playwright/test";

const ORIGIN = "https://racketbrief.xyz";

async function jsonLd(page: Page): Promise<Record<string, any>[]> {
  const raw = await page.locator('script[type="application/ld+json"]').allTextContents();
  return raw.flatMap((t) => {
    const parsed = JSON.parse(t);
    return Array.isArray(parsed) ? parsed : [parsed];
  });
}

test.describe("Padel balls", () => {
  test.beforeEach(async ({ page }) => {
    const errors: string[] = [];
    page.on("pageerror", (err) => errors.push(`pageerror: ${err.message}`));
    page.on("console", (msg) => {
      if (msg.type() === "error") errors.push(`console.error: ${msg.text()}`);
    });
    (page as unknown as { __rbErrors: string[] }).__rbErrors = errors;
  });
  test.afterEach(async ({ page }) => {
    const errors = (page as unknown as { __rbErrors?: string[] }).__rbErrors ?? [];
    expect(errors, `Unexpected browser errors:\n${errors.join("\n")}`).toEqual([]);
  });

  test("/balls lists balls from the nav, filters by type and approval, and sorts by price per ball", async ({ page, isMobile }) => {
    await page.goto("/");
    if (isMobile) await page.getByRole("button", { name: "Open menu" }).click();
    await page.getByRole("link", { name: "Balls", exact: true }).first().click();
    await expect(page).toHaveURL(/\/balls$/);
    await expect(page.getByRole("heading", { level: 1, name: /Padel balls compared/i })).toBeVisible();
    const rows = page.getByTestId("ball-row");
    const total = await rows.count();
    expect(total).toBeGreaterThan(20);

    await page.getByLabel("Type", { exact: true }).selectOption("pressureless");
    await expect(rows).toHaveCount(1);
    await expect(rows.first()).toContainText("Pressureless");
    await page.getByLabel("Type", { exact: true }).selectOption("any");

    await page.getByLabel("Approval", { exact: true }).selectOption("FIP");
    const fip = await rows.count();
    expect(fip).toBeGreaterThan(2);
    expect(fip).toBeLessThan(total);
    for (const t of await rows.allTextContents()) expect(t).toContain("FIP");
    await page.getByLabel("Approval", { exact: true }).selectOption("any");

    await page.getByLabel("Sort by", { exact: true }).selectOption("price");
    const prices = (await page.getByTestId("per-ball").allTextContents()).filter((t) => t.startsWith("£")).map((t) => Number(t.slice(1)));
    expect(prices.length).toBeGreaterThan(10);
    expect(prices).toEqual([...prices].sort((a, b) => a - b));

    await page.getByLabel("Speed", { exact: true }).selectOption("unknown");
    for (const t of await page.getByTestId("speed-chip").allTextContents()) expect(t).toContain("Not enough data");

    await page.goto("/balls"); // fresh load: crawlers never arrive by client-side navigation
    await expect(page.locator('link[rel="canonical"]')).toHaveAttribute("href", `${ORIGIN}/balls`);
    const ld = await jsonLd(page);
    expect(ld.find((d) => d["@type"] === "ItemList")!.itemListElement[0].url).toMatch(new RegExp(`^${ORIGIN}/balls/`));
  });

  test("ball detail page shows scored speed and longevity with basis, sourced specs, lab test, UK prices and Product JSON-LD", async ({ page }) => {
    await page.goto("/balls/bullpadel-fip-next-pro");
    await expect(page.getByRole("heading", { level: 1, name: /Bullpadel FIP Next Pro padel balls/ })).toBeVisible();
    const speed = page.getByTestId("speed-score");
    await expect(speed).toContainText("Fast");
    await expect(speed).toContainText("Independent lab");
    await expect(speed).toContainText(/court pace rate 50/i);
    await expect(page.getByTestId("longevity-score")).toContainText("6.9/10");
    await expect(page.getByTestId("lab-result")).toContainText("Testfakta");
    await expect(page.getByTestId("lab-caveat")).toContainText("31 Aug 2023");
    await expect(page.getByTestId("lab-caveat")).toContainText("Newer versions of the same ball may differ");
    const specs = page.getByTestId("ball-specs");
    await expect(specs.getByRole("row", { name: /Approvals/ })).toContainText("FIP");
    await expect(specs.getByRole("row", { name: /^Rebound/ })).toContainText("Not published");
    await expect(page.getByTestId("detail-per-ball")).toHaveText(/^£\d+\.\d{2}$/);
    await expect(page.getByTestId("ball-prices").getByRole("link").first()).toHaveAttribute("href", /^https:\/\//);
    await expect(page.locator('link[rel="canonical"]')).toHaveAttribute("href", `${ORIGIN}/balls/bullpadel-fip-next-pro`);
    const ld = await jsonLd(page);
    const product = ld.find((d) => d["@type"] === "Product")!;
    expect(product.category).toBe("Padel balls");
    expect(product.offers.priceCurrency).toBe("GBP");
    expect(ld.find((d) => d["@type"] === "BreadcrumbList")!.itemListElement.at(-1).item).toBe(`${ORIGIN}/balls/bullpadel-fip-next-pro`);

    await page.goto("/balls/lok-fresh");
    await expect(page.getByTestId("longevity-score")).toContainText("Not enough data");

    await page.goto("/balls/babolat-ace");
    await expect(page.getByTestId("speed-score")).toContainText("Not enough data");
    await expect(page.getByTestId("speed-score")).toContainText(/template label/);
    const stated = page.getByTestId("ball-specs").getByRole("row", { name: /Speed \(stated\)/ });
    await expect(stated).toContainText("Medium");
    await expect(stated).toContainText("not used for the speed score");
  });

  test("compare: tick two balls on the list, then see them side by side", async ({ page }) => {
    await page.goto("/balls");
    await page.getByLabel("Compare Bullpadel FIP Next Pro").check();
    await page.getByLabel("Compare Dunlop Pro").check();
    await page.getByTestId("ball-compare-link").click();
    await expect(page).toHaveURL(/\/balls\/compare\?ids=/);
    const table = page.getByTestId("ball-compare");
    await expect(table.getByRole("columnheader")).toHaveCount(3);
    await expect(table).toContainText("Bullpadel FIP Next Pro");
    await expect(table).toContainText("Dunlop Pro");
    await expect(table.getByRole("row", { name: /^Longevity/ })).toContainText("9.2/10");

    await page.getByLabel("Ball 3").selectOption("lok-fresh");
    await page.getByRole("button", { name: "Compare" }).click();
    await expect(page.getByTestId("ball-compare").getByRole("columnheader")).toHaveCount(4);
    await expect(page.getByTestId("ball-compare").getByRole("row", { name: /^Longevity/ })).toContainText("Not enough data");
  });

  test("ball guides rank on stated data, and the sitemap lists ball pages", async ({ page, request }) => {
    await page.goto("/balls/best/long-lasting-padel-balls");
    await expect(page.getByRole("heading", { level: 1, name: /Long-lasting padel balls/ })).toBeVisible();
    const rows = page.getByRole("list", { name: /Long-lasting/ }).getByTestId("ball-guide-row");
    expect(await rows.count()).toBeGreaterThan(2);
    await expect(rows.first()).toContainText("Independent lab");
    await page.goto("/balls/best/fast-padel-balls");
    await expect(page.getByTestId("ball-guide-row").first()).toContainText("Fast");

    const xml = await (await request.get("/sitemap.xml")).text();
    for (const must of ["/balls", "/balls/best/fast-padel-balls", "/balls/bullpadel-fip-next-pro"]) expect(xml).toContain(`<loc>${ORIGIN}${must}</loc>`);
  });
});
