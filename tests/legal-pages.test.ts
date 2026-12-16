import { describe, it, expect } from "vitest";
import { readFileSync } from "fs";
import { OPERATOR_NAME, PUBLIC_EMAIL, PUBLIC_MAILTO } from "../app/src/lib/site";

const read = (rel: string) => readFileSync(rel, "utf8");

describe("legal pages and public contact details", () => {
  it("exports the operator name and public email", () => {
    expect(OPERATOR_NAME).toBe("Paul Khosla");
    expect(PUBLIC_EMAIL).toBe("hello@racketbrief.xyz");
    expect(PUBLIC_MAILTO).toBe("mailto:hello@racketbrief.xyz");
  });

  it("puts the public email on contact, privacy, about and the footer", () => {
    for (const file of [
      "app/src/app/(site)/contact/page.tsx",
      "app/src/app/(site)/privacy/page.tsx",
      "app/src/app/(site)/about/page.tsx",
    ]) {
      const src = read(file);
      expect(src, file).toContain("PUBLIC_EMAIL");
      expect(src, file).toContain("PUBLIC_MAILTO");
    }
    // Footer links to the contact page, which carries the address.
    expect(read("app/src/components/SiteFooter.tsx")).toContain('href="/contact"');
  });

  it("lists /contact and /privacy in the footer and sitemap", () => {
    const footer = read("app/src/components/SiteFooter.tsx");
    expect(footer).toContain('href="/contact"');
    expect(footer).toContain('href="/privacy"');
    expect(footer).toContain('href="/affiliate-disclosure"');
    const sitemap = read("app/src/app/(site)/sitemap.ts");
    expect(sitemap).toContain('entry("/contact"');
    expect(sitemap).toContain('entry("/privacy"');
    expect(sitemap).toContain('entry("/affiliate-disclosure"');
  });

  it("names Paul Khosla as operator and data controller", () => {
    expect(read("app/src/app/(site)/about/page.tsx")).toContain("OPERATOR_NAME");
    const privacy = read("app/src/app/(site)/privacy/page.tsx");
    expect(privacy).toContain("OPERATOR_NAME");
    expect(privacy).toMatch(/data controller/i);
    expect(privacy).toMatch(/legitimate interests/i);
    expect(privacy).toContain("https://ico.org.uk");
    expect(privacy).toMatch(/does not run accounts/i);
  });

  it("uses cookie copy that stays true if shop click-throughs set cookies later", () => {
    const line = "RacketBrief itself sets no cookies; shops you click through to may set their own.";
    expect(read("app/src/app/(site)/privacy/page.tsx")).toContain(line);
    expect(read("app/src/app/(site)/disclosure/page.tsx")).toContain(line);
    expect(read("app/src/components/SiteFooter.tsx")).toContain(line);
    expect(read("app/src/app/(site)/disclosure/page.tsx")).not.toMatch(/We set zero cookies/);
    expect(read("app/src/components/SiteFooter.tsx")).not.toMatch(/and\s+no cookies\./);
  });

  it("says some links may be affiliate links and points to the affiliate disclosure", () => {
    const disclosure = read("app/src/app/(site)/disclosure/page.tsx");
    expect(disclosure).toContain("Some links to retailers may be affiliate links");
    expect(disclosure).toContain("Some retailer links may be affiliate links");
    expect(disclosure).toContain("/affiliate-disclosure");
    const contact = read("app/src/app/(site)/contact/page.tsx");
    const privacy = read("app/src/app/(site)/privacy/page.tsx");
    for (const src of [contact, privacy, disclosure]) {
      expect(src).not.toMatch(/rel=["']sponsored/);
    }
  });

  it("puts Impact's site-verification tag in the root layout with a value attribute", () => {
    const layout = read("app/src/app/(site)/layout.tsx");
    expect(layout).toContain('name="impact-site-verification"');
    expect(layout).toContain('value: "f4524a29-27df-4ee2-9bfb-92015967267c"');
    expect(layout).not.toMatch(/name=["']impact-site-verification["'][^>]*content=/);
  });
});
