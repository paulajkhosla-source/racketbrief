import { expect, test } from "@playwright/test";
import { readFileSync } from "node:fs";
import path from "node:path";
import type { Racket } from "../../engine/types";

test("the detail photo enlarges by keyboard and returns focus on Escape", async ({ page, isMobile }) => {
  await page.emulateMedia({ reducedMotion: "reduce" });
  const images: string[] = [];
  page.on("request", (request) => {
    const { pathname } = new URL(request.url());
    if (pathname.startsWith("/racket-images/nox-at10-genius-18k-alum-2026-")) images.push(pathname);
  });
  await page.goto("/rackets/nox-at10-genius-18k-alum-2026", { waitUntil: "networkidle" });
  expect(images).toEqual([`/racket-images/nox-at10-genius-18k-alum-2026-${isMobile ? 400 : 800}.webp`]);
  const expand = page.getByRole("button", { name: "Enlarge product photo" });
  const originalHeight = await page.getByRole("main").locator("img[data-cutout]").first().evaluate((img) => (img as HTMLElement).offsetHeight);
  await expand.press("Enter");
  const photo = page.getByRole("dialog", { name: /NOX AT10/ });
  await expect(photo.getByRole("img")).toBeVisible();
  const zoom = await photo.getByRole("img").boundingBox();
  expect(zoom!.height).toBeGreaterThan(originalHeight * 1.15);
  await page.keyboard.press("Escape");
  await expect(photo).toBeHidden();
  await expect(expand).toBeFocused();
  await page.getByRole("button", { name: "Sources disagree" }).click();
  const conflicts = page.getByRole("dialog", { name: "Disagreeing sources" });
  await expect(conflicts.getByRole("link").first()).toBeVisible();
  await page.keyboard.press("Escape");
  await expect(conflicts).toBeHidden();
  await expect(page.getByRole("link", { name: "Find similar" })).toHaveAttribute(
    "href", "/find/like?likedId=nox-at10-genius-18k-alum-2026",
  );
  const specs = page.getByRole("region", { name: "Published specifications & provenance" });
  await specs.locator("summary").click();
  await expect(specs.getByRole("link").first()).toBeVisible();
  expect(await specs.evaluate((el) => el.scrollWidth - el.clientWidth)).toBe(0);
  await specs.getByRole("button", { name: "Sources disagree" }).first().click();
  await expect(specs.getByRole("dialog")).toBeVisible();
  expect(await page.evaluate(() => document.documentElement.scrollWidth - innerWidth)).toBe(0);
});

test("no key specs or neutral feel scores appear for an undocumented racket", async ({ page }) => {
  const rackets: Racket[] = JSON.parse(readFileSync(path.resolve(__dirname, "../../data/catalogue/rackets.json"), "utf8")).rackets;
  const blank = rackets.find((r) => Object.values(r.specs).every((s) => s.value == null));
  test.skip(!blank, "Every racket in this snapshot has some published information");
  await page.goto(`/rackets/${blank!.id}`);
  await expect(page.locator('dl[aria-label="Key specifications"] dd')).toHaveCount(0);
  const profile = page.getByRole("region", { name: "Feel profile" });
  await expect(profile.getByText(/Too few published specs/)).toBeVisible();
  await expect(profile.locator("dd")).toHaveCount(0);
  await profile.getByText("Which rules produced each score?", { exact: true }).click();
  await expect(profile.getByRole("heading", { name: "Feel words" })).toBeVisible();
  await profile.getByText("Bite", { exact: true }).click();
  await expect(profile.getByText("Grit wears down with play.")).toBeVisible();
  await expect(profile).not.toContainText(/neutral guess|\d\/5/);
});
