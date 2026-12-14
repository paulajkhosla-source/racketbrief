import { expect, test, type Page } from "@playwright/test";
import { RULES } from "../../engine/feel";

const shapes = ["round", "teardrop", "hybrid", "diamond"] as const;
const story = (page: Page) => page.getByRole("region", { name: /Four shapes, four feels/ });

async function staticChapters(page: Page) {
  const section = story(page);
  await expect(section.getByText("Spec-based approximation, not lab-tested.")).toBeVisible();
  await expect(section.getByRole("link", { name: "How we rank" })).toHaveAttribute("href", "/how-we-rank");
  await expect(section.locator("[data-current]")).toHaveCount(0);
  for (const shape of shapes) {
    const row = section.locator(`[data-shape="${shape}"]`);
    const diagram = row.locator("div[aria-hidden=true]").first();
    await expect(diagram).toHaveCSS("position", "relative");
    await expect(diagram).toHaveCSS("opacity", "1");
    await expect(diagram.locator("svg")).toBeVisible();
    await expect(row.getByRole("heading", { name: new RegExp(shape, "i") })).toBeVisible();
    await expect(row.locator("dt")).toHaveText(["Control", "Power"]);
    await expect(row.locator("dd")).toHaveText([`${RULES.control.shape[shape]}/5`, `${RULES.power.shape[shape]}/5`]);
    await expect(row.getByRole("link")).toHaveAttribute("href", `/rackets?shape=${shape}`);
  }
}

test("the current outline follows scroll and keyboard focus, with inline diagrams on mobile", async ({ page, isMobile }) => {
  await page.goto("/");
  const section = story(page);
  const current = section.locator("[data-current]");
  await expect(current).toHaveAttribute("data-shape", "round");
  for (const shape of shapes) {
    const chapter = section.locator(`[data-shape="${shape}"] article`);
    await chapter.evaluate((node) => {
      const { top, height } = node.getBoundingClientRect();
      window.scrollBy({ top: top + height / 2 - window.innerHeight * 0.55, behavior: "instant" });
    });
    await expect(current).toHaveAttribute("data-shape", shape);
    const diagram = current.locator("div[aria-hidden=true]").first();
    await expect(diagram).toHaveCSS("position", isMobile ? "relative" : "sticky");
    await expect(diagram).toHaveCSS("opacity", "1");
    await expect(diagram).toBeInViewport();
  }

  const links = section.getByRole("article").getByRole("link");
  await links.last().focus();
  await page.keyboard.press("Shift+Tab");
  await expect(links.nth(2)).toBeFocused();
  await expect(current).toHaveAttribute("data-shape", "hybrid");
  await page.emulateMedia({ reducedMotion: "reduce" });
  await staticChapters(page);
  await page.keyboard.press("Enter");
  await expect(page).toHaveURL(/\/rackets\?shape=hybrid$/);
  await expect(page.getByRole("button", { name: "Shape: Hybrid" })).toBeVisible();
});

test("missing visibility tracking leaves all shapes and the poster usable", async ({ page }) => {
  await page.addInitScript(() => { Reflect.deleteProperty(window, "IntersectionObserver"); });
  await page.goto("/", { waitUntil: "networkidle" });
  await staticChapters(page);
  await expect(page.getByTestId("film-hero").locator("picture img")).toBeVisible();
  await expect(page.locator("video[src]")).toHaveCount(0);
});

test.describe("without JavaScript", () => {
  test.use({ javaScriptEnabled: false });
  test("all four diagrams, starting scores and catalogue links are in HTML", async ({ page }) => {
    await page.goto("/");
    await staticChapters(page);
  });
});
