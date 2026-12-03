import { test, expect } from "@playwright/test";

test.describe("Affiliate links stay off by default", () => {
  test("/affiliate-disclosure returns 200 and is linked from the footer", async ({ page, request }) => {
    expect((await request.get("/affiliate-disclosure")).status()).toBe(200);

    await page.goto("/affiliate-disclosure");
    await expect(page.getByRole("heading", { name: /Affiliate disclosure/i })).toBeVisible();
    await expect(page.getByText(/some links on RacketBrief may be affiliate links/i)).toBeVisible();
    await expect(page.getByText(/may earn a commission at no extra cost/i)).toBeVisible();
    await expect(page.getByText(/doesn't affect rankings or specs/i)).toBeVisible();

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
});
