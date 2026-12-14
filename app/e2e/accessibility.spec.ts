import { expect, test, type Page } from "@playwright/test";
import axe from "axe-core";

async function audit(page: Page) {
  await page.evaluate(() => document.fonts.ready);
  const violations = await page.evaluate(async () => {
    const { violations } = await (window as typeof window & { axe: typeof axe }).axe.run(document, {
      runOnly: { type: "tag", values: ["wcag2a", "wcag2aa", "wcag21a", "wcag21aa", "wcag22aa"] },
    });
    return violations.map(({ id, nodes }) => ({
      id,
      nodes: nodes.map(({ target, failureSummary }) => ({ target, failureSummary })),
    }));
  });
  expect(violations).toEqual([]);
}

test("axe checks home with both GB panels, open sources and the static story", async ({ page }) => {
  await page.emulateMedia({ colorScheme: "light", reducedMotion: "no-preference" });
  await page.goto("/");
  await expect(page.getByRole("button", { name: "Pause film" })).toBeVisible();
  await page.addScriptTag({ content: axe.source });
  await audit(page);

  await page.emulateMedia({ colorScheme: "dark", reducedMotion: "reduce" });
  await page.getByRole("tab", { name: "Women" }).click();
  await page.getByTestId("gb-top10-sources").locator("summary").click();
  await expect(page.locator("html")).toHaveCSS("color-scheme", "dark");
  await audit(page);
});

test("axe checks the racket detail page in both themes", async ({ page }) => {
  await page.emulateMedia({ colorScheme: "light", reducedMotion: "reduce" });
  await page.goto("/rackets/oxdog-ultimate-pro-light-2027", { waitUntil: "networkidle" });
  await expect(page.getByRole("heading", { level: 1 })).toContainText("Ultimate Pro Light");
  await page.addScriptTag({ content: axe.source });
  await audit(page);

  await page.getByRole("button", { name: "Switch to dark theme" }).click();
  await expect(page.locator("html")).toHaveCSS("color-scheme", "dark");
  await page.getByRole("button", { name: /How sure/ }).click();
  await expect(page.getByRole("dialog")).toBeVisible();
  await audit(page);
});
