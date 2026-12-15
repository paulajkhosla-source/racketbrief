import { test, expect } from "@playwright/test";

test.describe("RacketBrief core UK padel flows", () => {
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

  test("home leads with the film, finder CTA, daily picks below the facts and live footer stats", async ({
    page,
  }) => {
    await page.goto("/");
    await expect(page.getByRole("heading", { name: /plain English/i })).toBeVisible();
    await expect(page.getByRole("link", { name: /Find my racket/i })).toBeVisible();
    await expect(page.getByRole("link", { name: /Buying my first racket/i }).first()).toBeVisible();
    await expect(page.getByRole("link", { name: /Ready to upgrade/i }).first()).toBeVisible();
    await expect(page.getByRole("link", { name: /Like my racket/i }).first()).toBeVisible();

    const hero = page.getByTestId("film-hero");
    await expect(page.getByRole("heading", { level: 1 })).toHaveCount(1);
    await expect(hero.locator("picture img")).toBeInViewport();
    await expect(hero.locator("picture img")).toHaveAttribute("fetchpriority", "high");
    await expect(hero.getByRole("link", { name: "Find my racket" })).toBeInViewport({ ratio: 1 });
    await expect(page.locator('[data-testid="film-hero"] + #find-options + [aria-label="Catalogue facts"] + section #daily-heading')).toBeVisible();

    const active = page.getByRole("link", { name: /^View / }).first();
    const original = await active.getAttribute("href");
    // The relocated buttons still update the active detail link and photo.
    const stackButtons = page.getByRole("group", { name: /Featured UK rackets/i }).locator("button");
    await expect(stackButtons).toHaveCount(3);
    await expect(stackButtons.nth(0)).toHaveAttribute("aria-pressed", "true");
    await stackButtons.nth(1).click();
    await expect(stackButtons.nth(1)).toHaveAttribute("aria-pressed", "true");

    await expect(active).not.toHaveAttribute("href", original!);
    await expect(active.locator("[data-photo-state]")).toBeVisible();

    await expect(page.getByText(/No brand pays to be listed/i)).toBeVisible();
    await expect(page.getByText(/Last pipeline run:/i)).toBeVisible();
    await expect(page.getByRole("link", { name: /Image credits/i })).toBeVisible();
    await expect(
      page.getByText(/Some UK shops are not included because their terms don't allow automated collection/i)
    ).toBeVisible();
  });

  test("the skip link and compact navigation work by keyboard without moving the page", async ({ page }) => {
    await page.emulateMedia({ reducedMotion: "reduce" });
    await page.goto("/");
    await page.keyboard.press("Tab");
    await expect(page.getByRole("link", { name: "Skip to main content" })).toBeFocused();
    await page.keyboard.press("Enter");
    const main = page.getByRole("main");
    await expect(main).toBeFocused();
    await expect(page.locator("html")).toHaveCSS("scroll-behavior", "auto");

    const header = page.getByRole("banner");
    const menu = page.getByRole("navigation", { name: "Mobile navigation" });
    for (const width of [320, 768]) {
      await page.setViewportSize({ width, height: 568 });
      const toggle = header.getByRole("button", { name: /menu/i });
      await toggle.focus();
      const before = await main.boundingBox();
      await page.keyboard.press("Enter");
      await expect(menu).toBeVisible();
      await expect(header).toHaveCSS("height", "64px");
      expect((await main.boundingBox())!.y).toBe(before!.y);
      await page.keyboard.press("Tab");
      await expect(menu.getByRole("link", { name: "Finder" })).toBeFocused();
      await page.keyboard.press("Escape");
      await expect(menu).toBeHidden();
      await expect(toggle).toBeFocused();
      await expect(toggle).toHaveAttribute("aria-expanded", "false");
    }
  });

  test("Find my racket scrolls to the four options, and the upgrade quiz card still opens the quiz", async ({
    page,
  }) => {
    await page.goto("/");
    const cta = page.getByRole("link", { name: /^Find my racket$/i });
    await expect(cta).toHaveAttribute("href", "/#find-options");
    await cta.click();
    await expect(page).toHaveURL(/#find-options/);

    const section = page.locator("#find-options");
    await expect(section).toBeVisible();
    await expect(page.getByRole("heading", { name: /Four ways to a shortlist/i })).toBeInViewport();

    await expect(async () => {
      const headerBox = await page.locator("header").boundingBox();
      const headingBox = await page.locator("#ways-in-heading").boundingBox();
      expect(headerBox).not.toBeNull();
      expect(headingBox).not.toBeNull();
      expect(headingBox!.y).toBeGreaterThanOrEqual(headerBox!.y + headerBox!.height - 2);
    }).toPass({ timeout: 5_000 });

    await expect(page.getByRole("link", { name: /Buying my first racket/i }).first()).toBeVisible();
    await expect(page.getByRole("link", { name: /Ready to upgrade/i }).first()).toBeVisible();
    await expect(page.getByRole("link", { name: /Like my racket/i }).first()).toBeVisible();
    await expect(page.getByTestId("home-upgrade-link")).toBeVisible();

    await page.getByRole("link", { name: /Ready to upgrade/i }).first().click();
    await page.waitForURL(/\/find\/upgrade/);
    await expect(page.getByText(/Ready to upgrade/i).first()).toBeVisible();
    await expect(page.getByText(/1\/6/)).toBeVisible();
    await expect(page.getByRole("heading", { name: /Which side of the court do you play/i })).toBeVisible();
  });

  test("opening /#find-options from another page lands on the options section", async ({ page }) => {
    await page.goto("/about");
    await expect(page.getByRole("heading", { name: /Honest UK padel/i })).toBeVisible();
    await page.goto("/#find-options");
    await expect(page).toHaveURL(/#find-options/);
    await expect(page.locator("#find-options")).toBeInViewport();
    await expect(async () => {
      const headerBox = await page.locator("header").boundingBox();
      const headingBox = await page.locator("#ways-in-heading").boundingBox();
      expect(headerBox).not.toBeNull();
      expect(headingBox).not.toBeNull();
      expect(headingBox!.y).toBeGreaterThanOrEqual(headerBox!.y + headerBox!.height - 2);
    }).toPass({ timeout: 5_000 });
  });

  test("first racket quiz completes in 4 taps, #1 card is above fold, radar & confidence popover work", async ({
    page,
  }) => {
    await page.goto("/find/first", { waitUntil: "networkidle" });
    await expect(page.getByText(/rackets? match/i)).toBeVisible();

    await page.getByRole("button", { name: /Up to £150/i }).click();
    await page.getByRole("button", { name: /Sometimes aches/i }).click();
    await page.getByRole("button", { name: /Lighter & quicker/i }).click();
    await page.getByRole("button", { name: /Once a week/i }).click();

    await page.waitForURL(/\/results\?.*path=first/);
    await expect(page.getByRole("heading", { name: /UK padel/i })).toBeVisible();
    await expect(page.getByText(/Why it fits/i).first()).toBeVisible();
    await expect(page.getByText(/What you give up/i).first()).toBeVisible();
    await expect(page.getByRole("button", { name: /Show women's models/i })).toHaveAttribute(
      "aria-pressed",
      "false"
    );

    // #1 pick card is clearly visible inside the first viewport (390x844 or desktop)
    const cards = page.locator("article");
    const cardCount = await cards.count();
    expect(cardCount).toBeGreaterThan(0);

    const firstCardBox = await cards.first().boundingBox();
    expect(firstCardBox).not.toBeNull();
    expect(firstCardBox!.y).toBeLessThan(360);

    // Every results card must show either a real product photo or the neutral placeholder
    for (let i = 0; i < cardCount; i++) {
      const photoOrPlaceholder = cards.nth(i).locator("[data-photo-state]").first();
      await expect(photoOrPlaceholder).toBeVisible();
      const state = await photoOrPlaceholder.getAttribute("data-photo-state");
      expect(["photo", "placeholder"]).toContain(state);
    }

    // Target radar overlay renders
    await expect(page.getByRole("heading", { name: /Your target vs Pick #1/i })).toBeVisible();

    // Confidence "How sure?" popover opens
    await page.getByRole("button", { name: /spec confidence.*How sure/i }).first().click();
    await expect(page.getByText(/How sure are we\?/i)).toBeVisible();

    const fullListLink = page.getByRole("link", { name: /See the full ranked list/i });
    if (await fullListLink.isVisible()) {
      await fullListLink.click();
      await page.waitForURL(/\/results\/all\?/);
      await expect(page.getByRole("heading", { name: /matching UK rackets/i })).toBeVisible();
    }
  });

  test("like my racket quiz supports search, keep/change and results tweaks", async ({ page }) => {
    await page.goto("/find/like");
    await page.getByLabel(/Search for the racket you love/i).fill("NOX");
    await page.locator("button").filter({ hasText: /NOX/i }).first().click();

    await page.getByRole("button", { name: "Connection", exact: true }).click();
    await page.getByRole("button", { name: /Continue/i }).click();

    await page.getByRole("button", { name: /Nothing — keep it as close as possible/i }).click();
    await page.getByRole("button", { name: /No budget cap/i }).click();
    await page.getByRole("button", { name: /Never bothers me/i }).click();

    await page.waitForURL(/\/results\?.*path=like/);
    await expect(page.getByRole("heading", { name: /UK padel/i })).toBeVisible();

    await page.getByRole("button", { name: /Softer/i }).click();
    await page.waitForURL(/change=softer/);
  });

  test("catalogue defaults to Featured round-robin sort, supports Grid/List toggle and card tap", async ({
    page,
  }) => {
    await page.goto("/rackets");
    await expect(page.getByRole("heading", { name: /Browse all padel rackets/i })).toBeVisible();
    await expect(page.getByLabel("Sort rackets")).toHaveValue("featured");

    // Verify Featured interleaves multiple brands in first 4 cards
    const firstBrands = await page
      .getByTestId("catalogue-brand")
      .evaluateAll((els) => els.slice(0, 4).map((el) => (el.textContent ?? "").split("·")[0].trim()));
    expect(firstBrands).toHaveLength(4);
    expect(new Set(firstBrands).size).toBeGreaterThanOrEqual(2);

    await page.getByRole("button", { name: "List view" }).click();
    await page.getByRole("button", { name: "Grid view" }).click();

    await page.getByLabel("Search padel rackets").fill("Gravity");
    await expect(page).toHaveURL(/q=Gravity/);

    const firstRacketLink = page.locator('article a[href^="/rackets/"]').first();
    await expect(firstRacketLink).toBeVisible();
    await firstRacketLink.click();

    await page.waitForURL(/\/rackets\/.+/);
    await expect(page.getByText(/Which rules produced each score/i)).toBeVisible();
    await expect(page.getByText(/Published specifications & provenance/i)).toBeVisible();
  });

  test("the compare tray restores v1 entries, keeps the URL order and drops unused data", async ({ page }) => {
    await page.goto("/rackets", { waitUntil: "networkidle" });
    const cards = page.locator("article");
    const pictured = cards.filter({ has: page.locator("img") }).first();
    const src = await pictured.locator("img").first().getAttribute("src");
    await pictured.getByRole("button", { name: /^Compare / }).click();
    await cards.getByRole("button", { name: /^Compare / }).first().click();
    const tray = page.getByRole("link", { name: "Compare (2)" });
    await expect(tray).toBeVisible();
    const entries = await page.evaluate(() => {
      const items = JSON.parse(sessionStorage.getItem("rb-compare-v1")!);
      const legacy = structuredClone(items);
      Object.assign(legacy[0].photo, { credit: "Old credit", page: "/source" });
      delete legacy[1].photo;
      sessionStorage.setItem("rb-compare-v1", JSON.stringify(legacy));
      return items;
    });
    expect(entries).toHaveLength(2);
    expect(Object.keys(entries[0]).sort()).toEqual(["brand", "id", "model", "photo", "year"]);
    expect(entries[0].photo).toEqual({ src400: src, src800: expect.any(String), cutout: expect.any(Boolean) });
    await page.goto("/about");
    await expect(tray).toHaveAttribute("href", `/compare?ids=${entries[0].id}%2C${entries[1].id}`);
    await expect(page.locator(`img[src="${src}"]`)).toBeVisible();
    expect(await page.evaluate(() => JSON.parse(sessionStorage.getItem("rb-compare-v1")!))).toEqual([
      entries[0], { ...entries[1], photo: null },
    ]);
  });

  test("compare icon buttons add rackets and render non-overlapping comparison table", async ({
    page,
  }) => {
    await page.goto("/rackets", { waitUntil: "networkidle" });
    const compareButtons = page.locator('article button[aria-label^="Compare "]');
    await compareButtons.nth(0).click();
    await compareButtons.nth(1).click();

    await page.getByRole("link", { name: /Compare \(2\)/i }).click();
    await page.waitForURL(/\/compare\?ids=/);
    await expect(page.getByRole("heading", { name: /Compare padel rackets/i })).toBeVisible();
    await expect(page.getByText(/Feel profile/i)).toBeVisible();

    const theadBox = await page.locator("thead").boundingBox();
    const firstRowBox = await page.locator("tbody tr >> visible=true").first().boundingBox();
    expect(theadBox).not.toBeNull();
    expect(firstRowBox).not.toBeNull();
    expect(firstRowBox!.y).toBeGreaterThanOrEqual(theadBox!.y + theadBox!.height - 2);
  });

  test("how-we-rank, about, disclosure and theme toggle work cleanly", async ({ page }) => {
    await page.goto("/how-we-rank");
    await expect(page.getByText(/Spec-based approximation, not lab-tested/i)).toBeVisible();
    await expect(page.getByText(/feel-1\.0/i)).toBeVisible();

    await page.goto("/about");
    await expect(page.getByRole("heading", { name: /Honest UK padel/i })).toBeVisible();
    await expect(page.getByText(/Current catalogue snapshot/i)).toBeVisible();
    await expect(page.getByText(/run by Paul Khosla/i)).toBeVisible();
    await expect(page.getByRole("link", { name: "hello@racketbrief.xyz" })).toHaveAttribute(
      "href",
      "mailto:hello@racketbrief.xyz"
    );
    await expect(
      page.getByText(/Some UK shops are not included because their terms don't allow automated collection/i).first()
    ).toBeVisible();

    await page.goto("/disclosure");
    await expect(
      page.getByText(/Some links to retailers may be affiliate links/i)
    ).toBeVisible();
    await expect(
      page.getByText(/Some retailer links may be affiliate links/i)
    ).toBeVisible();
    await expect(
      page.getByText(/disclosure line sits above the prices/i)
    ).toBeVisible();
    await expect(
      page.locator("main").getByText(/RacketBrief itself sets no cookies; shops you click through to may set their own/i)
    ).toBeVisible();
    await expect(page.getByRole("link", { name: /privacy policy/i }).first()).toHaveAttribute(
      "href",
      "/privacy"
    );
    await expect(page.getByRole("link", { name: /image credits/i }).first()).toBeVisible();

    await page.goto("/image-credits");
    await expect(page.getByRole("heading", { name: /Image credits/i })).toBeVisible();
    await expect(
      page.getByText(/Product photos are the property of the brands and shops named/i)
    ).toBeVisible();
    await expect(page.getByText(/remove images within 48 hours/i)).toBeVisible();

    const themeBtn = page.getByRole("button", { name: /Switch to (dark|light) theme/i });
    const hadDarkBefore = await page.evaluate(() =>
      document.documentElement.classList.contains("dark")
    );
    await themeBtn.click();
    const hasDarkAfter = await page.evaluate(() =>
      document.documentElement.classList.contains("dark")
    );
    expect(hasDarkAfter).not.toBe(hadDarkBefore);
  });

  test("contact and privacy pages return 200, show the public email, and are linked from the footer", async ({
    page,
    request,
  }) => {
    expect((await request.get("/contact")).status()).toBe(200);
    expect((await request.get("/privacy")).status()).toBe(200);

    await page.goto("/contact");
    await expect(page.getByRole("heading", { name: /Get in touch/i })).toBeVisible();
    await expect(page.getByRole("heading", { name: /General questions/i })).toBeVisible();
    await expect(page.getByRole("heading", { name: /Corrections/i })).toBeVisible();
    await expect(page.getByRole("heading", { name: /Photo takedowns/i })).toBeVisible();
    await expect(page.getByRole("link", { name: "hello@racketbrief.xyz" }).first()).toHaveAttribute(
      "href",
      "mailto:hello@racketbrief.xyz"
    );

    await page.goto("/privacy");
    await expect(page.getByRole("heading", { name: /Privacy policy/i })).toBeVisible();
    await expect(page.getByText(/data controller is Paul Khosla/i)).toBeVisible();
    await expect(page.getByText(/legitimate interests/i)).toBeVisible();
    await expect(page.getByRole("link", { name: /ico\.org\.uk/i })).toBeVisible();
    await expect(page.getByRole("link", { name: "hello@racketbrief.xyz" }).first()).toHaveAttribute(
      "href",
      "mailto:hello@racketbrief.xyz"
    );
    await expect(page.getByText(/does not run accounts/i)).toBeVisible();
    await expect(
      page.locator("main").getByText(/RacketBrief itself sets no cookies; shops you click through to may set their own/i)
    ).toBeVisible();

    await page.goto("/");
    const footer = page.locator("footer");
    await expect(footer.getByRole("link", { name: "Contact", exact: true })).toHaveAttribute(
      "href",
      "/contact"
    );
    await expect(footer.getByRole("link", { name: "Privacy", exact: true })).toHaveAttribute(
      "href",
      "/privacy"
    );
    await footer.getByRole("link", { name: "Contact", exact: true }).click();
    await page.waitForURL("/contact");
    await expect(page.getByRole("heading", { name: /Get in touch/i })).toBeVisible();
  });

  test("no horizontal viewport overflow at 390px on /results, /rackets, /compare, and /rackets/[id]", async ({
    page,
  }) => {
    await page.setViewportSize({ width: 390, height: 844 });
    const routes = [
      "/results?path=first&budgetMax=150&arm=sometimes&weightPref=light&frequency=weekly",
      "/results?path=like&likedId=nox-at10-genius-18k-alum-2026&keep=connection&arm=none",
      "/rackets",
      "/compare?ids=nox-at10-genius-18k-alum-2026,adidas-adipower-3-2-2023",
      "/rackets/nox-at10-genius-18k-alum-2026",
    ];
    for (const url of routes) {
      await page.goto(url, { waitUntil: "networkidle" });
      const { scrollWidth, innerWidth } = await page.evaluate(() => ({
        scrollWidth: document.documentElement.scrollWidth,
        innerWidth: window.innerWidth,
      }));
      expect(
        scrollWidth,
        `Horizontal overflow on ${url}: scrollWidth=${scrollWidth} > innerWidth=${innerWidth}`
      ).toBeLessThanOrEqual(innerWidth);
    }
  });

  test("retailer prices stack at 390px with no horizontal scroll", async ({ page }) => {
    await page.setViewportSize({ width: 390, height: 844 });
    await page.goto("/rackets/nox-at10-genius-18k-alum-2026", { waitUntil: "networkidle" });

    const section = page
      .locator("section")
      .filter({ has: page.getByRole("heading", { name: /Retailer prices/i }) });
    await expect(section.getByTestId("retailer-prices-list")).toBeVisible();
    // One semantic price table now lays out its rows as cards on phones.
    await expect(section.locator("table")).toHaveCount(1);
    const rows = section.locator("tbody tr");
    await expect(rows.first()).toBeVisible();
    for (const row of await rows.all()) {
      await expect(row).toHaveCSS("display", "grid");
      await expect(row.getByRole("link")).toBeVisible();
      const cells = row.locator("td");
      const shop = await cells.nth(0).boundingBox();
      const price = await cells.nth(1).boundingBox();
      expect(price!.y).toBeGreaterThanOrEqual(shop!.y + shop!.height - 1);
    }

    const overflow = await section.evaluate((el) => el.scrollWidth - el.clientWidth);
    expect(overflow, `Retailer prices section scrolls sideways by ${overflow}px`).toBeLessThanOrEqual(0);

    const { scrollWidth, innerWidth } = await page.evaluate(() => ({
      scrollWidth: document.documentElement.scrollWidth,
      innerWidth: window.innerWidth,
    }));
    expect(
      scrollWidth,
      `Horizontal overflow on racket page: scrollWidth=${scrollWidth} > innerWidth=${innerWidth}`
    ).toBeLessThanOrEqual(innerWidth);
  });
});
