import { test, expect } from "@playwright/test";
import { readFileSync } from "node:fs";
import path from "node:path";
import type { GbTop10Data } from "../src/lib/gbTop10";

const gb = JSON.parse(readFileSync(path.resolve(__dirname, "../../data/gb-top10.json"), "utf8")) as GbTop10Data;
const shownMen = gb.men.filter((p) => p.racketBrand);
const shownWomen = gb.women.filter((p) => p.racketBrand);
const hiddenAll = [...gb.men, ...gb.women].filter((p) => !p.racketBrand);

test.describe("Homepage: What GB's top players use", () => {
  test("renders only confirmed players, with the men's list first, a 'showing' line and sources for the shown", async ({ page }) => {
    await page.goto("/");
    await expect(page.getByRole("heading", { level: 2, name: "What GB's top players use" })).toBeVisible();
    await expect(page.getByText(/top 10 play/i)).toHaveCount(0);
    const men = page.getByTestId("gb-top10-men");
    await expect(men.getByTestId("gb-top10-row")).toHaveCount(shownMen.length);
    await expect(men).toContainText(gb.men.find((p) => p.racketBrand)!.player);
    await expect(men.getByRole("link", { name: /Bullpadel Hack 05/ })).toHaveAttribute("href", "/rackets/bullpadel-hack-05-2027");
    await expect(page.getByTestId("gb-top10-women")).toBeHidden();
    await expect(page.getByTestId("gb-top10-shown-note")).toContainText(
      "Showing players whose racket we've confirmed; more as we confirm them."
    );
    await expect(page.getByTestId("gb-top10-note")).toContainText(/Rankings: GB ranking \(FIP\), as of 30 Nov 2026/);
    await page.getByTestId("gb-top10-sources").locator("summary").click();
    await expect(page.getByTestId("gb-top10-sources").locator("a")).toHaveCount(shownMen.length + shownWomen.length);
  });

  test("hides 'Not confirmed' rows on both tabs, keeps GB rank tags, and switches tabs", async ({ page }) => {
    await page.goto("/");
    const men = page.getByTestId("gb-top10-men");
    for (const p of gb.men.filter((q) => !q.racketBrand)) await expect(men).not.toContainText(p.player);
    await expect(men.getByText("Not confirmed", { exact: true })).toHaveCount(0);
    await expect(men).not.toContainText("Samuel Jones");
    await expect(men.getByTestId("gb-top10-row")).toHaveCount(shownMen.length);
    const menTags = await men.getByTestId("gb-top10-rank").allTextContents();
    expect(menTags).toEqual(shownMen.map((p) => `M${p.rank}`));
    await page.getByRole("tab", { name: "Women", exact: true }).click();
    const women = page.getByTestId("gb-top10-women");
    await expect(women).toBeVisible();
    await expect(women.getByTestId("gb-top10-row")).toHaveCount(shownWomen.length);
    await expect(women).toContainText("Aimee Gibson");
    for (const p of gb.women.filter((q) => !q.racketBrand)) await expect(women).not.toContainText(p.player);
    await expect(women.getByText("Not confirmed", { exact: true })).toHaveCount(0);
    const womenTags = await women.getByTestId("gb-top10-rank").allTextContents();
    expect(womenTags).toEqual(shownWomen.map((p) => `W${p.rank}`));
    expect(hiddenAll.length).toBeGreaterThan(0);
    await expect(page.getByTestId("gb-top10-sources")).not.toContainText(hiddenAll[0].player);
    await page.getByRole("tab", { name: "Men", exact: true }).click();
    await expect(page.getByTestId("gb-top10-men")).toBeVisible();
  });

  test("one tab stop follows focus with Left, Right, Home, End and wrapping", async ({ page }) => {
    await page.emulateMedia({ reducedMotion: "reduce" });
    await page.goto("/");
    const tabs = page.getByRole("tablist", { name: "GB top players by category" });
    const men = tabs.getByRole("tab", { name: "Men", exact: true });
    const women = tabs.getByRole("tab", { name: "Women", exact: true });
    await men.focus();
    await expect(men).toHaveAttribute("tabindex", "0");
    await expect(women).toHaveAttribute("tabindex", "-1");
    for (const [key, name] of [
      ["ArrowLeft", "Women"], ["ArrowRight", "Men"],
      ["ArrowRight", "Women"], ["ArrowLeft", "Men"],
      ["End", "Women"], ["Home", "Men"], ["End", "Women"],
    ]) {
      await page.keyboard.press(key);
      const active = tabs.getByRole("tab", { name, exact: true, selected: true });
      await expect(active).toBeFocused();
      await expect(active).toHaveAttribute("tabindex", "0");
      await expect(tabs.getByRole("tab", { selected: false })).toHaveAttribute("tabindex", "-1");
      const panel = page.getByRole("tabpanel", { name, exact: true });
      await expect(panel).toBeVisible();
      await expect(active).toHaveAttribute("aria-controls", (await panel.getAttribute("id"))!);
    }
    await page.keyboard.press("Tab");
    await expect(page.getByRole("tabpanel", { name: "Women" })).toBeFocused();
    await page.keyboard.press("Shift+Tab");
    await expect(women).toBeFocused();
  });

  test("brand-only rows are styled more lightly than model rows", async ({ page }) => {
    await page.goto("/");
    const modelRow = page.getByTestId("gb-top10-men").locator('[data-kind="model"]').first();
    const brandRow = page.getByTestId("gb-top10-men").locator('[data-kind="brand"]').first();
    await expect(modelRow).toBeVisible();
    await expect(brandRow).toBeVisible();
    const op = async (l: typeof modelRow) => Number(await l.evaluate((e) => getComputedStyle(e).opacity));
    expect(await op(brandRow)).toBeLessThan(await op(modelRow));
  });

  test("ranks and confidence labels retain 4.5:1 contrast after row opacity in both themes", async ({ page }) => {
    await page.emulateMedia({ colorScheme: "light", reducedMotion: "reduce" });
    await page.goto("/");
    for (const theme of ["light", "dark"]) {
      if (theme === "dark") await page.getByRole("button", { name: "Switch to dark theme" }).click();
      await expect(page.locator("html")).toHaveCSS("color-scheme", theme);
      for (const name of ["Men", "Women"]) {
        await page.getByRole("tab", { name, exact: true }).click();
        const panel = page.getByRole("tabpanel", { name, exact: true });
        await expect(panel.getByTestId("gb-top10-confidence").first()).toBeVisible();
        const ratios = await panel.evaluate((card) => {
          const rgb = (colour: string) => colour.match(/[\d.]+/g)!.map(Number);
          const surface = rgb(getComputedStyle(card).backgroundColor);
          // Composite each opaque text or badge colour onto the card before computing luminance.
          const luminance = (colour: number[], opacity: number) => {
            const [r, g, b] = surface.map((base, i) => {
              const c = (colour[i] * opacity + base * (1 - opacity)) / 255;
              return c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4;
            });
            return 0.2126 * r + 0.7152 * g + 0.0722 * b;
          };
          return [...card.querySelectorAll('[data-testid="gb-top10-rank"], [data-testid="gb-top10-confidence"]')].map((label) => {
            const opacity = Number(getComputedStyle(label.closest("li")!).opacity);
            const style = getComputedStyle(label);
            const bg = rgb(style.backgroundColor);
            const a = luminance(rgb(style.color), opacity);
            const b = luminance(bg[3] === 0 ? surface : bg, opacity);
            return { text: label.textContent, ratio: (Math.max(a, b) + 0.05) / (Math.min(a, b) + 0.05) };
          });
        });
        for (const { text, ratio } of ratios) expect(ratio, `${theme} ${name} ${text}`).toBeGreaterThanOrEqual(4.5);
      }
    }
  });

  test("racket links go to RacketBrief racket pages that resolve", async ({ page, request }) => {
    await page.goto("/");
    const expected = [...gb.men, ...gb.women].filter((p) => p.catalogueId).map((p) => `/rackets/${p.catalogueId}`);
    const hrefs: string[] = [];
    for (const tab of ["Men", "Women"]) {
      await page.getByRole("tab", { name: tab, exact: true }).click();
      const links = page.locator('[role="tabpanel"]:not([hidden]) [data-testid="gb-top10-racket-link"]');
      for (const h of await links.evaluateAll((els) => els.map((e) => e.getAttribute("href") ?? ""))) hrefs.push(h);
    }
    expect(hrefs.sort()).toEqual(expected.sort());
    for (const h of hrefs) {
      expect(h.startsWith("/rackets/")).toBe(true);
      const res = await request.get(h);
      expect(res.status(), h).toBe(200);
    }
  });

  test("fits a 390px screen without sideways scrolling", async ({ page }) => {
    await page.setViewportSize({ width: 390, height: 844 });
    await page.goto("/");
    await page.getByRole("heading", { level: 2, name: "What GB's top players use" }).scrollIntoViewIfNeeded();
    const overflow = await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);
    expect(overflow).toBeLessThanOrEqual(0);
  });
  test("the page HTML has no hidden player names, notes or sources, and still has the shown rows", async ({ request }) => {
    const res = await request.get("/");
    expect(res.status()).toBe(200);
    const html = await res.text();
    const hidden = [...gb.men, ...gb.women].filter((p) => !p.racketBrand);
    expect(hidden.length).toBeGreaterThan(0);
    for (const p of hidden) expect(html, p.player).not.toContain(p.player);
    for (const name of ["Samuel Jones", "Sam Jones", "Lobo Wordsworth", "Götke", "De La Mare", "Quirk", "Çiftçi"]) {
      expect(html, name).not.toContain(name);
    }
    expect(html).not.toContain("samjonespadel.com");
    expect(html).not.toContain("BZpqefnApxw");
    for (const p of [...shownMen, ...shownWomen]) expect(html, p.player).toContain(p.player);
  });

  test("private GB data stays out of HTML, React payloads and client bundles", async ({ page, request }) => {
    const scripts: Promise<string>[] = [];
    page.on("response", (response) => {
      if (response.request().resourceType() === "script" && response.url().includes("/_next/static/")) {
        scripts.push(response.text());
      }
    });
    const document = await page.goto("/");
    const react = await request.get("/", { headers: { RSC: "1" } });
    expect(react.headers()["content-type"]).toContain("text/x-component");
    const payload = await react.text();
    expect(payload).toContain(shownWomen[0].player);
    const bundles = (await Promise.all(scripts)).join("\n");
    expect(bundles).toContain("gb-top10-rank");
    const privateValues = [
      gb.ranking.note, "extraEvidence",
      ...hiddenAll.flatMap((p) => [p.player, p.sourceUrl]),
      ...[...gb.men, ...gb.women].flatMap((p) => [
        p.note, ...(p.extraEvidence ?? []).flatMap((entry) => [entry.claim, entry.url]),
      ]),
    ];
    for (const [kind, contents] of Object.entries({ html: await document!.text(), payload, bundles })) {
      expect(privateValues.filter((value) => contents.includes(value)), kind).toEqual([]);
    }
  });
});

test.describe("GB rankings without JavaScript", () => {
  test.use({ javaScriptEnabled: false });
  test("both public lists have headings and links without interactive tabs", async ({ page }) => {
    await page.goto("/");
    await expect(page.getByRole("tablist")).toHaveCount(0);
    for (const name of ["Men", "Women"]) {
      const panel = page.getByTestId(`gb-top10-${name.toLowerCase()}`);
      await expect(panel.getByRole("heading", { name, exact: true })).toBeVisible();
      await expect(panel.getByRole("link").first()).toBeVisible();
    }
  });
});
