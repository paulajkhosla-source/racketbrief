import { describe, it, expect } from "vitest";
import { OXDOG_2026_SUCCESSORS, oxdogRacketRedirects, oxdogUpgradeRedirects } from "../app/src/lib/oxdogUpgrade";
import nextConfig from "../app/next.config";

const source = "/upgrade/oxdog-ultimate-pro-light-2026-vs-oxdog-ultimate-pro-light-2027";

describe("vercel.app host redirect", () => {
  it("permanently redirects only racketbrief.vercel.app to racketbrief.xyz, skipping _vercel and Google verification files", async () => {
    const rules = (await nextConfig.redirects!()).filter((rule) => rule.source !== source && !rule.source.startsWith("/upgrade/oxdog-ultimate-pro-light-2027-vs-") && !/^\/rackets\/oxdog-/.test(rule.source));
    expect(rules).toHaveLength(1);
    const r = rules[0];
    expect(r.has).toEqual([{ type: "host", value: "racketbrief.vercel.app" }]);
    expect(r.destination).toBe("https://racketbrief.xyz/:path");
    expect(r.permanent).toBe(true);
    expect("statusCode" in r).toBe(false);
    expect(r.source).toMatch(/_vercel/);
    expect(r.source).toMatch(/google/);
  });
});

describe("Oxdog upgrade redirect after a catalogue refresh", () => {
  const older = { id: "oxdog-ultimate-pro-light-2026" };
  const newer = { id: "oxdog-ultimate-pro-light-2027" };
  const other = { id: "oxdog-ultimate-pro-light-2025" };

  it("leaves the page alone when both IDs exist, even without prices or specs", () => {
    expect(oxdogUpgradeRedirects({ rackets: [newer, other, older] })).toEqual([]);
  });

  it.each([
    { rackets: [other, older], destination: `/rackets/${older.id}` },
    { rackets: [other, newer], destination: `/rackets/${newer.id}` },
    { rackets: [other], destination: "/upgrade" },
  ])("redirects only the ordered URL to $destination", ({ rackets, destination }) => {
    expect(oxdogUpgradeRedirects({ rackets })).toEqual([{ source, destination, statusCode: 301 }, { source: `/upgrade/${newer.id}-vs-${older.id}`, destination, statusCode: 301 }]);
  });

  it("does not infer removal from a sample catalogue", () => {
    expect(oxdogUpgradeRedirects({ rackets: [other], sample: true })).toEqual([]);
  });
});

describe("Oxdog 2026 racket pages after the 2027 relabel", () => {
  const ids = Object.entries(OXDOG_2026_SUCCESSORS);

  it("redirects each retired 2026 racket page to its 2027 successor with a 301", () => {
    const rackets = ids.map(([, to]) => ({ id: to }));
    const rules = oxdogRacketRedirects({ rackets });
    expect(rules).toHaveLength(ids.length);
    for (const [from, to] of ids) {
      expect(rules).toContainEqual({ source: `/rackets/${from}`, destination: `/rackets/${to}`, statusCode: 301 });
    }
  });

  it("leaves a page alone while its old ID still exists, or when the successor is missing", () => {
    const [[from, to]] = ids;
    expect(oxdogRacketRedirects({ rackets: [{ id: from }, { id: to }] })).toEqual([]);
    expect(oxdogRacketRedirects({ rackets: [] })).toEqual([]);
    expect(oxdogRacketRedirects({ rackets: [{ id: to }], sample: true })).toEqual([]);
  });

  it("never points a redirect at another old 2026 ID", () => {
    for (const to of Object.values(OXDOG_2026_SUCCESSORS)) expect(OXDOG_2026_SUCCESSORS[to]).toBeUndefined();
  });
});
