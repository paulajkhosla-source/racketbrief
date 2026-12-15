import { expect, test } from "@playwright/test";

test.use({ reducedMotion: "reduce" });

test("quiz prefills, focus, double clicks, shortcuts and back preserve the right step", async ({ page }) => {
  await page.goto("/find/first?budgetMax=150&arm=sometimes", { waitUntil: "networkidle" });
  const budget = page.getByRole("button", { name: /Up to £150/ });
  await expect(budget).toHaveAttribute("aria-pressed", "true");
  await budget.dblclick();
  const question = page.getByRole("heading", { level: 1 });
  await expect(question).toHaveText(/arm feel/);
  await expect(question).toBeFocused();
  await expect(page.getByRole("button", { name: /Sometimes aches/ })).toHaveAttribute("aria-pressed", "true");
  await page.keyboard.press("1");
  await expect(question).toHaveText(/weight feels/);
  await page.keyboard.press("Escape");
  await expect(page.getByRole("button", { name: /Never bothers me/ })).toHaveAttribute("aria-pressed", "true");
});

test("four-racket table scrolls by keyboard with the row labels in view", async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto("/compare?ids=adidas-arrow-hit-control-2026,siux-electra-pro-shadow-2026,oxdog-ultimate-pro-light-2026,oxdog-ultimate-pro-light-2027");
  const table = page.getByRole("region", { name: "Side-by-side racket comparison" });
  await expect(table.getByRole("columnheader")).toHaveCount(5);
  const rowLabel = table.getByRole("rowheader", { name: "Frame" });
  const x = (await rowLabel.boundingBox())!.x;
  await table.focus();
  await page.keyboard.press("ArrowRight");
  await expect.poll(() => table.evaluate((el) => el.scrollLeft)).toBeGreaterThan(0);
  expect((await rowLabel.boundingBox())!.x).toBeCloseTo(x, 0);
  expect(await page.evaluate(() => document.documentElement.scrollWidth - innerWidth)).toBe(0);
});

test("credits retain 50-row pages, search and a direct link to the ball photos", async ({ page }) => {
  await page.goto("/image-credits", { waitUntil: "networkidle" });
  const rows = page.getByTestId("racket-credits").locator("tbody tr");
  await expect(rows).toHaveCount(50);
  const first = await rows.first().innerText();
  await page.getByRole("navigation", { name: "Image credits pagination" }).getByRole("button", { name: "Next" }).click();
  await expect(rows.first()).not.toHaveText(first);
  await expect(page.getByText(/Page 2 of/)).toBeVisible();
  await page.getByLabel("Filter image credits").fill("NOX AT10");
  await expect(rows.first()).toContainText(/NOX AT10/i);
  await expect(rows.first().locator("a").last()).toHaveAttribute("href", /^https:\/\//);
  await page.locator('a[href="#balls"]').click();
  await expect(page.getByTestId("ball-credits").locator("img").first()).toBeInViewport();
});
