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
  await page.goto("/");
  await expect(pause).toBeVisible();
  await expect(video).toHaveJSProperty("muted", true);
  await expect(video).toHaveJSProperty("playsInline", true);
  await expect(video).toHaveJSProperty("loop", true);
  await expect.poll(() => video.evaluate((v: HTMLVideoElement) => v.currentTime)).toBeGreaterThan(0);
  const prefix = isMobile ? "/films/light-p-v1" : "/films/light-w-v1";
  expect(posters).toEqual([prefix + ".avif"]);
  expect([...videos]).toEqual([expect.stringMatching(new RegExp(prefix + "\\.(webm|mp4)$"))]);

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
  const { videos, pause, video } = film(page);
  await page.goto("/#find-options", { waitUntil: "networkidle" });
  await expect(page.locator("#ways-in-heading")).toBeInViewport();
  expect(videos.size).toBe(0);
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
      performance.mark("autoplay-refused");
      return Promise.reject(new DOMException("Autoplay blocked", "NotAllowedError"));
    };
  });
  const { poster, play, pause } = film(page);
  await page.goto("/");
  await page.waitForFunction(() => performance.getEntriesByName("autoplay-refused").length);
  await expect(poster).toBeVisible();
  await play.click();
  await expect(pause).toBeVisible();
});
