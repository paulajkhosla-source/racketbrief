import { describe, it, expect } from "vitest";
import nextConfig from "../app/next.config";

describe("vercel.app host redirect", () => {
  it("permanently redirects only racketbrief.vercel.app to racketbrief.xyz, skipping _vercel and Google verification files", async () => {
    const rules = await nextConfig.redirects!();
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
