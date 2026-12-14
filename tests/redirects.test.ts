import { describe, it, expect } from "vitest";
import { oxdogUpgradeRedirects } from "../app/src/lib/oxdogUpgrade";
import nextConfig from "../app/next.config";

const source = "/upgrade/oxdog-ultimate-pro-light-2026-vs-oxdog-ultimate-pro-light-2027";

describe("vercel.app host redirect", () => {
  it("permanently redirects only racketbrief.vercel.app to racketbrief.xyz, skipping _vercel and Google verification files", async () => {
    const rules = (await nextConfig.redirects!()).filter((rule) => rule.source !== source);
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
    expect(oxdogUpgradeRedirects({ rackets })).toEqual([{ source, destination, statusCode: 301 }]);
  });

  it("does not infer removal from a sample catalogue", () => {
    expect(oxdogUpgradeRedirects({ rackets: [other], sample: true })).toEqual([]);
  });
});
