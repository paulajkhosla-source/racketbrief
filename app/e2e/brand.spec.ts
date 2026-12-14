import { expect, test } from "@playwright/test";

test("brand cards keep their ranks and comparison choices when sorted by price", async ({ page }) => {
  await page.goto("/brands/adidas", { waitUntil: "networkidle" });
  const cards = page.getByTestId("landing-row");
  await expect(cards).toHaveCount(15);
  const order = () => cards.locator("h3 a").evaluateAll((links) => links.map((link) => link.getAttribute("href")));
  const ranked = await order();
  const list = await page.locator('script[type="application/ld+json"]').evaluateAll((scripts) =>
    scripts.map((s) => JSON.parse(s.textContent!)).find((s) => s["@type"] === "ItemList"),
  );
  expect(list.itemListElement.map((item: { url: string }) => new URL(item.url).pathname)).toEqual(ranked);

  const leader = cards.filter({ has: page.locator(`h3 a[href="${ranked[0]}"]`) });
  const compare = leader.locator("button");
  await compare.click();
  await expect(compare).toHaveAttribute("aria-pressed", "true");
  const toolbar = page.getByRole("group", { name: "Sort top picks" });
  await toolbar.getByRole("button", { name: "Price" }).press("Enter");
  const prices = await cards.locator(".font-mono-num.text-base").allTextContents();
  expect(prices).toHaveLength(ranked.length);
  const amounts = prices.map((text) => Number(text.replace("£", "")));
  expect(amounts).toEqual([...amounts].sort((a, b) => a - b));
  await expect(leader.getByText("#1", { exact: true })).toBeVisible();
  await expect(compare).toHaveAttribute("aria-pressed", "true");

  await toolbar.getByRole("button", { name: "Rank" }).click();
  expect(await order()).toEqual(ranked);
  await compare.press("Enter");
  await leader.locator("summary").click();
  await expect(leader.getByText("Weight")).toBeVisible();
  expect(await page.evaluate(() => document.documentElement.scrollWidth - innerWidth)).toBe(0);
});
