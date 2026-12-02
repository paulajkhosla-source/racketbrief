import { describe, it, expect } from "vitest";
import { readFileSync, existsSync } from "fs";
import type { Racket } from "../engine/types";
import { bestPrice } from "../engine/engine";
import { buildLandingPages, buildComparePairs, parsePairSlug, pairSlug, MIN_LANDING_RACKETS, MAX_COMPARE_PAIRS } from "../app/src/lib/landing";
import { buildBreadcrumbJsonLd, buildItemListJsonLd, buildProductJsonLd, serializeJsonLd } from "../app/src/lib/jsonld";
import { compareFacts } from "../app/src/lib/compareFacts";

const file = existsSync("data/catalogue/rackets.json") ? "data/catalogue/rackets.json" : "data/catalogue/rackets.sample.json";
const cat = JSON.parse(readFileSync(file, "utf8")) as { generatedAt: string; rackets: Racket[] };
const all = cat.rackets;
const abs = (p: string) => `https://example.test${p}`;
const pages = buildLandingPages(all, cat.generatedAt);

describe("landing pages", () => {
  it("builds pages, none thin, with unique slugs and paths", () => {
    expect(pages.length).toBeGreaterThan(10);
    expect(new Set(pages.map((p) => p.path)).size).toBe(pages.length);
    for (const p of pages) {
      expect(p.total).toBeGreaterThanOrEqual(MIN_LANDING_RACKETS);
      expect(p.ranked.length).toBe(p.total);
      expect(p.path.startsWith(p.kind === "brand" ? "/brands/" : "/best/")).toBe(true);
      expect(p.description.length).toBeLessThan(200);
      expect(p.intro[0]).toContain(String(p.total));
    }
  });
  it("ranks only UK in-stock rackets with a real GBP price, best score first", () => {
    for (const p of pages) {
      let prev = Infinity;
      for (const x of p.ranked) {
        expect(bestPrice(x.racket)?.priceGbp).toBe(x.price);
        expect(x.price).toBeGreaterThan(0);
        expect(x.score).toBeLessThanOrEqual(prev);
        prev = x.score;
      }
      expect(p.priceFrom).toBe(Math.min(...p.ranked.map((x) => x.price)));
    }
  });
  it("keeps budget bands inside their price range and level/shape pages to published values only", () => {
    const by = (slug: string) => pages.find((p) => p.slug === slug);
    const u100 = by("best-padel-rackets-under-100")!;
    expect(u100.ranked.every((x) => x.price < 100)).toBe(true);
    const mid = by("best-padel-rackets-100-to-200")!;
    expect(mid.ranked.every((x) => x.price >= 100 && x.price < 200)).toBe(true);
    const top = by("best-padel-rackets-over-200")!;
    expect(top.ranked.every((x) => x.price >= 200)).toBe(true);
    expect(by("best-padel-rackets-for-beginners")!.ranked.every((x) => x.racket.specs.level.value === "beginner" && x.racket.specs.shape.value !== "diamond")).toBe(true);
    for (const shape of ["round", "teardrop", "diamond"]) {
      expect(by(`best-${shape}-padel-rackets`)!.ranked.every((x) => x.racket.specs.shape.value === shape)).toBe(true);
    }
    expect(by("2026-padel-rackets-in-stock-uk")!.ranked.every((x) => x.racket.year === 2026)).toBe(true);
    const arm = by("best-padel-rackets-for-sore-arms")!;
    expect(arm.ranked.every((x) => x.racket.specs.balance.value !== "high")).toBe(true);
  });
  it("keeps women's, junior and unisex apart on the guide pages", () => {
    for (const p of pages.filter((x) => x.kind !== "brand")) {
      const want = p.slug === "best-womens-padel-rackets" ? "women" : p.slug === "best-junior-padel-rackets" ? "junior" : "unisex";
      expect(p.ranked.every((x) => x.racket.audience === want)).toBe(true);
    }
    for (const p of pages.filter((x) => x.kind === "brand")) expect(p.ranked.every((x) => x.racket.audience !== "junior" && x.racket.brand === p.navLabel)).toBe(true);
  });
  it("is deterministic", () => {
    expect(buildLandingPages(all, cat.generatedAt).map((p) => [p.slug, p.ranked.map((x) => x.racket.id)])).toEqual(pages.map((p) => [p.slug, p.ranked.map((x) => x.racket.id)]));
  });
});

describe("comparison pairs", () => {
  const pairs = buildComparePairs(all);
  it("stays within the cap, with unique, ordered, parseable slugs", () => {
    expect(pairs.length).toBeGreaterThan(10);
    expect(pairs.length).toBeLessThanOrEqual(MAX_COMPARE_PAIRS);
    expect(new Set(pairs.map((p) => p.slug)).size).toBe(pairs.length);
    for (const p of pairs) {
      expect(p.a.id < p.b.id).toBe(true);
      expect(parsePairSlug(p.slug)).toEqual([p.a.id, p.b.id]);
      expect(pairSlug(p.b.id, p.a.id)).toBe(p.slug);
    }
  });
  it("pairs like with like: different brand, same shape and year, in stock, prices within 25%", () => {
    for (const { a, b } of pairs) {
      expect(a.brand).not.toBe(b.brand);
      expect(a.specs.shape.value).toBe(b.specs.shape.value);
      expect(a.year).toBe(b.year);
      const pa = bestPrice(a)!.priceGbp!, pb = bestPrice(b)!.priceGbp!;
      expect(Math.abs(pa - pb) / Math.max(pa, pb)).toBeLessThanOrEqual(0.25);
    }
  });
  it("rejects malformed slugs", () => {
    expect(parsePairSlug("nothing")).toBeNull();
    expect(parsePairSlug("-vs-x")).toBeNull();
    expect(parsePairSlug("a-vs-b-vs-c")).toBeNull();
  });
  it("only states a difference when both rackets publish the field", () => {
    const [{ a, b }] = pairs;
    const blank = (r: Racket): Racket => ({ ...r, prices: [], specs: { ...r.specs, shape: { ...r.specs.shape, value: null }, balance: { ...r.specs.balance, value: null }, weightMin: { ...r.specs.weightMin, value: null }, weightMax: { ...r.specs.weightMax, value: null } } });
    const facts = compareFacts(blank(a), b).join(" ");
    expect(facts).not.toMatch(/cheaper|shape|balance|lighter|weights/i);
  });
});

describe("JSON-LD", () => {
  const OK_AVAIL = ["https://schema.org/InStock", "https://schema.org/OutOfStock"];
  it("emits valid Product JSON for every racket, with only known fields", () => {
    for (const r of all) {
      const raw = serializeJsonLd(buildProductJsonLd(r, abs, null));
      const d = JSON.parse(raw);
      expect(d["@context"]).toBe("https://schema.org");
      expect(d["@type"]).toBe("Product");
      expect(d.name).toContain(r.model);
      expect(d.url).toBe(abs(`/rackets/${r.id}`));
      expect(d.image).toBeUndefined();
      const names: string[] = (d.additionalProperty ?? []).map((x: { name: string }) => x.name);
      const s = r.specs;
      expect(names.includes("Shape")).toBe(s.shape.value != null);
      expect(names.includes("Balance")).toBe(s.balance.value != null);
      expect(names.includes("Weight (min)")).toBe(s.weightMin.value != null);
      expect(names.includes("Carbon weave (K)")).toBe(s.carbonK.value != null);
      expect(names.includes("Profile thickness")).toBe(s.thicknessMm.value != null);
      for (const pv of d.additionalProperty ?? []) expect(pv.value).not.toBeNull();
      const gbp = r.prices.filter((p) => p.priceGbp != null);
      if (!gbp.length) expect(d.offers).toBeUndefined();
      else {
        expect(d.offers["@type"]).toBe("AggregateOffer");
        expect(d.offers.priceCurrency).toBe("GBP");
        expect(d.offers.offerCount).toBe(d.offers.offers.length);
        expect(d.offers.lowPrice).toBeLessThanOrEqual(d.offers.highPrice);
        const anyLive = gbp.some((p) => p.inStock);
        for (const o of d.offers.offers) {
          expect(o.priceCurrency).toBe("GBP");
          expect(typeof o.price).toBe("number");
          expect(OK_AVAIL).toContain(o.availability);
          expect(o.availability === "https://schema.org/InStock").toBe(anyLive);
          expect(gbp.some((p) => p.url === o.url && Number(p.priceGbp!.toFixed(2)) === o.price)).toBe(true);
          expect(o.price).toBeGreaterThanOrEqual(d.offers.lowPrice);
          expect(o.price).toBeLessThanOrEqual(d.offers.highPrice);
        }
      }
      expect(d.aggregateRating).toBeUndefined();
    }
  });
  it("adds an absolute image only when one is given", () => {
    expect(buildProductJsonLd(all[0], abs, "/racket-images/x.webp").image).toBe("https://example.test/racket-images/x.webp");
  });
  it("escapes < so catalogue text cannot close the script tag", () => {
    expect(serializeJsonLd({ name: "</script><b>" })).not.toContain("</script>");
    expect(JSON.parse(serializeJsonLd({ name: "</script><b>" })).name).toBe("</script><b>");
  });
  it("builds ItemList and BreadcrumbList with sequential positions and absolute URLs", () => {
    const p = pages[0];
    const il = buildItemListJsonLd(p.h1, p.ranked.slice(0, 15).map((x) => ({ name: x.racket.model, path: `/rackets/${x.racket.id}` })), abs) as any;
    expect(il["@type"]).toBe("ItemList");
    expect(il.numberOfItems).toBe(il.itemListElement.length);
    il.itemListElement.forEach((e: any, i: number) => { expect(e.position).toBe(i + 1); expect(e.url).toMatch(/^https:\/\/example\.test\/rackets\//); });
    const bc = buildBreadcrumbJsonLd([{ name: "Home", path: "/" }, { name: "Guides", path: "/best" }], abs) as any;
    expect(bc["@type"]).toBe("BreadcrumbList");
    expect(bc.itemListElement.map((e: any) => e.position)).toEqual([1, 2]);
    expect(bc.itemListElement[1].item).toBe("https://example.test/best");
  });
});
