import { expect, test, type Page } from "@playwright/test";

function film(page: Page) {
  const hero = page.getByTestId("film-hero");
  const posters: string[] = [];
  // A browser can make several range requests for the same encode.
  const videos = new Set<string>();
  page.on("request", (request) => {
    const { pathname } = new URL(request.url());
    if (pathname.startsWith("/films/") && /\.(avif|webp)$/.test(pathname)) posters.push(pathname);
    if (request.resourceType() === "media" || /\.(webm|mp4)$/.test(pathname)) videos.add(pathname);
  });
  return {
    hero, posters, videos,
    poster: hero.locator("picture img"),
    video: hero.locator("video"),
    play: hero.getByRole("button", { name: "Play film" }),
    pause: hero.getByRole("button", { name: "Pause film" }),
  };
}

async function scroll(page: Page, top: boolean) {
  await page.evaluate((top) => {
    window.scrollTo({ top: top ? 0 : document.body.scrollHeight, behavior: "instant" });
  }, top);
}

test("one crop autoplays silently and a keyboard pause survives scrolling away and back", async ({ page, isMobile }) => {
  const { hero, posters, videos, video, play, pause } = film(page);
  await page.addInitScript(() => {
    new PerformanceObserver((list) => {
      for (const entry of list.getEntries() as LargestContentfulPaint[]) {
        performance.mark("home-lcp", { detail: entry.url });
      }
    }).observe({ type: "largest-contentful-paint", buffered: true });
  });
  await page.goto("/");
  await expect(hero.getByText("Welcome to RacketBrief")).toBeVisible();
  await expect(pause).toBeVisible();
  await expect(video).toHaveJSProperty("preload", "none");
  await expect(video).toHaveJSProperty("muted", true);
  await expect(video).toHaveJSProperty("playsInline", true);
  await expect(video).toHaveJSProperty("loop", true);
  await expect(video).toHaveJSProperty("videoWidth", isMobile ? 640 : 1280);
  await expect(video).toHaveJSProperty("videoHeight", isMobile ? 800 : 720);
  expect(await video.evaluate((v: HTMLVideoElement) => v.duration)).toBeCloseTo(5, 2);
  await expect.poll(() => video.evaluate((v: HTMLVideoElement) => v.currentTime)).toBeGreaterThan(0.35);
  const prefix = isMobile ? "/films/welcome-p-v2" : "/films/welcome-w-v2";
  // The first video frame can be a later LCP candidate, even if it was
  // fetched after the image was painted. Check before the first interaction.
  const lcp = await page.evaluate(() => (performance.getEntriesByName("home-lcp").at(-1) as PerformanceMark)?.detail);
  expect(lcp).toBe(new URL(prefix + ".avif", page.url()).href);
  const hints = page.locator('head link[rel="preload"][as="image"][type="image/avif"][fetchpriority="high"]');
  expect(await hints.evaluateAll((links: HTMLLinkElement[]) =>
    links.filter((link) => matchMedia(link.media).matches).map((link) => new URL(link.href).pathname)
  )).toEqual([prefix + ".avif"]);
  expect(posters).toEqual([prefix + ".avif"]);
  expect([...videos]).toEqual([prefix + ".webm"]);

  await pause.press("Space");
  await expect(play).toBeVisible();
  await scroll(page, false);
  await expect(hero).not.toBeInViewport();
  await scroll(page, true);
  await expect(hero).toBeInViewport({ ratio: 0.5 });
  await expect(video).toHaveJSProperty("paused", true);
  await play.press("Enter");
  await expect(pause).toBeVisible();
  await expect(video).toHaveJSProperty("paused", false);
});

test("reduced motion requests only the poster and switching back to it detaches the film", async ({ page }) => {
  const { posters, videos, hero, poster, pause } = film(page);
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.goto("/", { waitUntil: "networkidle" });
  await expect(poster).toBeInViewport();
  await expect(poster).toHaveCSS("opacity", "1");
  expect(await poster.evaluate((img: HTMLImageElement) => img.naturalWidth)).toBeGreaterThan(0);
  await expect(hero.locator("video[src], video source[src]")).toHaveCount(0);
  expect(posters).toHaveLength(1);
  expect(videos.size).toBe(0);
  await page.emulateMedia({ reducedMotion: "no-preference" });
  await expect(pause).toBeVisible();
  await page.emulateMedia({ reducedMotion: "reduce" });
  await expect(hero.locator("video[src], video source[src]")).toHaveCount(0);
  await expect(poster).toBeVisible();
  await expect(pause).toBeHidden();
});

for (const saveData of [true, false]) {
  test((saveData ? "Save-Data" : "2G") + " waits for explicit play", async ({ page }) => {
    await page.addInitScript((saveData) => {
      const connection = Object.assign(new EventTarget(), { saveData, effectiveType: saveData ? "4g" : "2g" });
      Object.defineProperty(navigator, "connection", { value: connection });
    }, saveData);
    const { videos, poster, play, pause } = film(page);
    await page.goto("/", { waitUntil: "networkidle" });
    await expect(poster).toBeVisible();
    await expect(play).toBeVisible();
    expect(videos.size).toBe(0);
    await play.click();
    await expect(pause).toBeVisible();
    await expect.poll(() => videos.size).toBe(1);
  });
}

test("a finder anchor skips the film until it comes into view, then leaving pauses it", async ({ page }) => {
  const { videos, pause, play, video, poster } = film(page);
  await page.goto("/#find-options", { waitUntil: "networkidle" });
  await expect(page.locator("#ways-in-heading")).toBeInViewport();
  expect(videos.size).toBe(0);
  const show = (fraction: number) => poster.evaluate((el, fraction) => {
    const box = el.getBoundingClientRect();
    window.scrollBy({ top: box.bottom - box.height * fraction, behavior: "instant" });
  }, fraction);
  await show(0.48);
  await expect(poster).toBeInViewport({ ratio: 0.47 });
  await expect(poster).not.toBeInViewport({ ratio: 0.5 });
  await expect(play).toBeHidden();
  expect(videos.size).toBe(0);
  await show(0.52);
  await expect(poster).toBeInViewport({ ratio: 0.5 });
  await expect(pause).toBeVisible();
  await scroll(page, true);
  await expect(pause).toBeVisible();
  await scroll(page, false);
  await expect(video).toHaveJSProperty("paused", true);
  await scroll(page, true);
  await expect(video).toHaveJSProperty("paused", false);
});

test("a refused autoplay keeps the poster and allows a retry", async ({ page }) => {
  await page.addInitScript(() => {
    const play = HTMLMediaElement.prototype.play;
    HTMLMediaElement.prototype.play = function () {
      HTMLMediaElement.prototype.play = play;
      performance.mark("autoplay-refused", { detail: this.src });
      return Promise.reject(new DOMException("Autoplay blocked", "NotAllowedError"));
    };
  });
  const { poster, play, pause, video } = film(page);
  await page.goto("/");
  await page.waitForFunction(() => performance.getEntriesByName("autoplay-refused").length);
  await expect(poster).toBeVisible();
  await play.click();
  await expect(pause).toBeVisible();
  const original = await page.evaluate(() => (performance.getEntriesByName("autoplay-refused")[0] as PerformanceMark).detail);
  await expect(video).toHaveJSProperty("src", original);
});

test("a browser with VP9 but no AV1 waits for poster paint, load and idle before MP4", async ({ page }) => {
  await page.addInitScript(() => {
    const supports = HTMLVideoElement.prototype.canPlayType;
    HTMLVideoElement.prototype.canPlayType = function (type) {
      return type.includes("av01") ? "" : supports.call(this, type);
    };
    const idle = window.requestIdleCallback.bind(window);
    window.requestIdleCallback = (callback, options) => idle((deadline) => {
      performance.mark("idle-slot");
      callback(deadline);
    }, options);
    const play = HTMLVideoElement.prototype.play;
    HTMLVideoElement.prototype.play = function () {
      performance.mark("film-play");
      return play.call(this);
    };
    new PerformanceObserver((list) => {
      for (const entry of list.getEntries() as LargestContentfulPaint[]) {
        if (entry.element?.matches('[data-testid="film-hero"] picture img')) {
          performance.mark("poster-painted", { startTime: entry.startTime });
        }
      }
    }).observe({ type: "largest-contentful-paint", buffered: true });
  });
  const { videos, pause, video } = film(page);
  await page.goto("/");
  await expect(pause).toBeVisible();
  expect([...videos]).toEqual([expect.stringMatching(/\.mp4$/)]);
  expect(await video.evaluate((v: HTMLVideoElement) => v.duration)).toBeCloseTo(5, 2);
  await page.waitForFunction(() => performance.getEntriesByName("poster-painted").length);
  const ordered = await page.evaluate(() => {
    const paint = performance.getEntriesByName("poster-painted")[0].startTime;
    const load = (performance.getEntriesByType("navigation")[0] as PerformanceNavigationTiming).loadEventEnd;
    const play = performance.getEntriesByName("film-play")[0].startTime;
    return performance.getEntriesByName("idle-slot").some(({ startTime }) =>
      startTime >= Math.max(paint, load) && startTime <= play);
  });
  expect(ordered).toBe(true);
});

test("the poster stands alone when neither AV1 nor H.264 is supported", async ({ page }) => {
  await page.addInitScript(() => {
    HTMLVideoElement.prototype.canPlayType = (type) => type.includes("vp9") ? "probably" : "";
  });
  const { videos, posters, video, poster, hero } = film(page);
  await page.goto("/", { waitUntil: "networkidle" });
  await expect(poster).toBeVisible();
  await expect(video).not.toHaveAttribute("src");
  await expect(hero.getByRole("button")).toHaveCount(0);
  expect(posters).toHaveLength(1);
  expect(videos.size).toBe(0);
});

test("crossing the crop breakpoint keeps poster and film paired", async ({ page, isMobile }) => {
  const { videos, posters, video, pause } = film(page);
  await page.goto("/");
  await expect(pause).toBeVisible();
  await page.setViewportSize({ width: isMobile ? 1024 : 390, height: 844 });
  const next = isMobile ? "/films/welcome-w-v2" : "/films/welcome-p-v2";
  await expect(video).toHaveAttribute("src", next + ".webm");
  await expect(pause).toBeVisible();
  expect(posters.at(-1)).toBe(next + ".avif");
  expect(videos.size).toBe(2);
});

test("hidden tabs defer and pause playback without moving the finder or cancelling a manual pause", async ({ page }) => {
  await page.addInitScript(() => Object.defineProperty(document, "hidden", { configurable: true, value: true }));
  const hidden = (value: boolean) => page.evaluate((value) => {
    Object.defineProperty(document, "hidden", { configurable: true, value });
    document.dispatchEvent(new Event("visibilitychange"));
  }, value);
  const { videos, pause, play, video } = film(page);
  await page.goto("/");
  await expect(play).toBeVisible();
  expect(videos.size).toBe(0);
  const links = page.locator('[href="/#find-options"], #find-options a');
  const positions = () => links.evaluateAll((items: HTMLElement[]) => items.map((el) => {
    let y = 0;
    for (let node: HTMLElement | null = el; node; node = node.offsetParent as HTMLElement | null) y += node.offsetTop;
    return y;
  }));
  await page.evaluate(() => document.fonts.ready);
  const before = await positions();
  expect(before).toHaveLength(5);
  await hidden(false);
  await expect(pause).toBeVisible();
  expect(await positions()).toEqual(before);
  await hidden(true);
  await expect(video).toHaveJSProperty("paused", true);
  await hidden(false);
  await expect(pause).toBeVisible();
  await pause.press("Enter");
  await expect(play).toBeVisible();
  await hidden(true);
  await hidden(false);
  await expect(video).toHaveJSProperty("paused", true);
});

test("a broken WebM leaves the poster until an explicit retry uses the supported alternative", async ({ page }) => {
  await page.route("**/films/*.webm", (route) => route.fulfill({ contentType: "video/webm", body: "invalid" }));
  const { poster, videos, video, play, pause } = film(page);
  await page.goto("/", { waitUntil: "networkidle" });
  await expect(play).toBeVisible();
  await expect(poster).toBeVisible();
  await expect(video).not.toHaveAttribute("src");
  expect([...videos]).toEqual([expect.stringMatching(/\.webm$/)]);
  await play.press("Enter");
  await expect(pause).toBeVisible();
  await expect(video).toHaveAttribute("src", /\.mp4$/);
  expect(videos.size).toBe(2);
});

test("client navigation detaches the film and direct decision pages request no film assets", async ({ page }) => {
  const { hero, video, pause } = film(page);
  await page.goto("/");
  await expect(pause).toBeVisible();
  const previous = await video.elementHandle();
  await hero.getByRole("link", { name: /Browse/ }).click();
  await expect(page).toHaveURL(/\/rackets$/);
  await expect.poll(() => previous!.evaluate((el) => (el as HTMLVideoElement).paused && !el.hasAttribute("src"))).toBe(true);

  const { videos, posters } = film(page);
  for (const path of ["/find/first", "/rackets/oxdog-ultimate-pro-light-2027"]) {
    await page.goto(path, { waitUntil: "networkidle" });
    await expect(video).toHaveCount(0);
    expect(videos.size).toBe(0);
    expect(posters).toHaveLength(0);
  }
});
