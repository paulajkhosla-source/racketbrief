import { describe, it, expect, beforeAll, afterAll } from "vitest";
import { existsSync, readFileSync, mkdirSync, mkdtempSync, rmSync } from "fs";
import os from "os";
import path from "path";
import { buildLlmsTxt, readLlmsFigures } from "../app/src/lib/llms";
import { GET, dynamic } from "../app/src/app/(site)/llms.txt/route";

// The app's data loaders resolve ../data relative to app/, where Next.js runs.
const repoRoot = process.cwd();
const appDir = path.join(repoRoot, "app");
beforeAll(() => process.chdir(appDir));
afterAll(() => process.chdir(repoRoot));

const read = (rel: string) => JSON.parse(readFileSync(path.join(repoRoot, rel), "utf8"));
const fmt = (n: number) => n.toLocaleString("en-GB");
const longDate = (iso: string) => {
  const [y, m, d] = iso.slice(0, 10).split("-").map(Number);
  const months = ["January", "February", "March", "April", "May", "June", "July", "August", "September", "October", "November", "December"];
  return `${d} ${months[m - 1]} ${y}`;
};

describe("/llms.txt figures follow the catalogue data", () => {
  const cat = read("data/catalogue/rackets.json") as { generatedAt: string; rackets: { brand: string }[] };
  const report = read("data/catalogue/report.json") as {
    sourceListings: number;
    withUkInStockPrice: number;
    byBrand: Record<string, number>;
  };
  const balls = read("data/catalogue/balls.json") as { balls: { brand: string }[] };
  let text = "";
  beforeAll(() => {
    process.chdir(appDir);
    text = buildLlmsTxt(readLlmsFigures(), "https://racketbrief.xyz");
  });

  it("states the racket count from rackets.json", () => {
    expect(text).toContain(`covers ${fmt(cat.rackets.length)} rackets`);
  });

  it("states the brand count from the catalogue", () => {
    const brands = new Set(cat.rackets.map((r) => r.brand)).size;
    expect(Object.keys(report.byBrand).length).toBe(brands);
    expect(text).toContain(`from ${fmt(brands)} brands,`);
    expect(text).toContain(`Index of the ${fmt(brands)} brands in the catalogue.`);
  });

  it("states the listing and UK in-stock counts from report.json", () => {
    expect(text).toContain(`built from ${fmt(report.sourceListings)} listings`);
    expect(text).toContain(`with ${fmt(report.withUkInStockPrice)} showing a UK in-stock price`);
  });

  it("states the refresh date from the data's own timestamp", () => {
    expect(text).toContain(`The current racket catalogue (${longDate(cat.generatedAt)}) covers`);
  });

  it("states the ball and ball brand counts from balls.json", () => {
    const ballBrands = new Set(balls.balls.map((b) => b.brand)).size;
    expect(text).toContain(`A separate balls catalogue covers ${fmt(balls.balls.length)} models from ${fmt(ballBrands)} brands.`);
  });

  it("no longer carries the 2 December 2026 snapshot figures", () => {
    expect(text).not.toMatch(/2 December 2026|\b762 rackets|1,301 listings|\b28 brands/);
  });

  it("is no longer a static file in public/", () => {
    expect(existsSync(path.join(repoRoot, "app/public/llms.txt"))).toBe(false);
  });

  it("serves text/plain with utf-8 as static output", async () => {
    expect(dynamic).toBe("force-static");
    const res = GET();
    expect(res.headers.get("content-type")).toBe("text/plain; charset=utf-8");
    const body = await res.text();
    expect(body).toContain(`covers ${fmt(cat.rackets.length)} rackets`);
    expect(body.startsWith("# RacketBrief\n")).toBe(true);
  });

  it("keeps the existing wording and structure", () => {
    for (const line of [
      "# RacketBrief",
      "> An independent UK padel racket finder.",
      "Base URL: https://racketbrief.xyz/",
      "## Find a racket",
      "## Example racket pages",
      "## Brands and guides",
      "## How it works",
      "## Optional",
      "- [Sitemap](https://racketbrief.xyz/sitemap.xml): Full list of indexable pages.",
    ]) {
      expect(text).toContain(line);
    }
  });
});

describe("/llms.txt omits figures the data does not have", () => {
  it("leaves out missing values rather than guessing", () => {
    const text = buildLlmsTxt(
      { refreshedAt: null, rackets: 10, brands: null, listings: null, ukInStock: null, balls: null, ballBrands: null },
      "https://racketbrief.xyz"
    );
    expect(text).toContain("The current racket catalogue covers 10 rackets.");
    expect(text).not.toContain("balls catalogue");
    expect(text).toContain("Index of the brands in the catalogue.");
  });

  it("drops the summary sentence when no figures exist", () => {
    const text = buildLlmsTxt(
      { refreshedAt: null, rackets: null, brands: null, listings: null, ukInStock: null, balls: null, ballBrands: null },
      "https://racketbrief.xyz"
    );
    expect(text).not.toContain("current racket catalogue");
    expect(text).not.toMatch(/\b0 (rackets|brands|listings)/);
  });

  it("reads no figures from a missing data directory", () => {
    const tmp = mkdtempSync(path.join(os.tmpdir(), "llms-"));
    mkdirSync(path.join(tmp, "app"));
    process.chdir(path.join(tmp, "app"));
    try {
      expect(readLlmsFigures()).toEqual({
        refreshedAt: null,
        rackets: null,
        brands: null,
        listings: null,
        ukInStock: null,
        balls: null,
        ballBrands: null,
      });
    } finally {
      process.chdir(path.join(repoRoot, "app"));
      rmSync(tmp, { recursive: true, force: true });
    }
  });
});
