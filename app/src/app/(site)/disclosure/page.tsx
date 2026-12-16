import { Information, More, NextLinks, Topic } from "@/components/Information";
import styles from "@/components/Information.module.css";
import Link from "next/link";
import type { Metadata } from "next";
import { pageMetadata } from "@/lib/site";
import { Cookie, Link2, ShieldCheck, Tag } from "lucide-react";
import { getCatalogueReport } from "@/lib/catalogue";
import { formatDateUk } from "@/lib/format";

export const metadata: Metadata = pageMetadata({
  title: "Disclosure & Privacy",
  description:
    "Commercial disclosure and ASA/CAP commitment for RacketBrief. The privacy policy is at /privacy.",
  path: "/disclosure",
});

export default function DisclosurePage() {
  const report = getCatalogueReport();
  const checkedDate = formatDateUk(report.lastRunDate);

  return (
    <Information title={<>Disclosure <strong>&amp; privacy</strong></>} name="Disclosure"
      path="/disclosure" icon={ShieldCheck}
      lead={<span>ASA / CAP commercial disclosure</span>}>
      <blockquote>&ldquo;Some links to retailers may be affiliate links. If you buy through one, we may
            earn a commission at no extra cost to you. It never changes specs or our rankings, and
            the cheapest price is always shown.&rdquo;</blockquote>
      <div className={styles.grid}>
        <Topic title="Retailers" icon={Link2}>
          <p>Some retailer links may be affiliate links. Where one is used, the price list says so
                just above it. Other retailer links are plain URLs with no commission or tracking
                tags. See{" "}
                <Link href="/affiliate-disclosure" className="font-semibold underline">
                  Affiliate disclosure
                </Link>
                .</p>
        </Topic>
        <Topic title="Prices" icon={Tag}>
          <p>Wherever an affiliate link appears, a short disclosure line sits above the prices,
                and the link is marked as sponsored. Affiliate links never alter ranking order.</p>
        </Topic>
        <Topic title="Cookies" icon={Cookie}>
          <p>RacketBrief itself sets no cookies; shops you click through to may set their own.
              Theme preference uses local browser storage only, and your temporary compare tray
              uses session storage that clears when you close the tab.</p>
        </Topic>
      </div>
      <div>
        <More title={`Prices and specs · ${checkedDate}`}>
          <p>Prices are a dated snapshot from public retailer pages. Stock status and prices can
            change after our check date — always confirm the live price, shipping origin and return
            policy on the retailer&apos;s website before buying. Specs come from brand and retailer
            pages; unknowns are marked, never guessed. Some UK shops are not included because their
            terms don&apos;t allow automated collection.</p>
        </More>
        <section id="balls" data-testid="balls-sources" className="scroll-mt-20">
          <More title="Padel balls and lab results">
            <p>Ball listings come from the same terms-checked public sources as the rackets: PDHSports, Everything Padel, Padel Market,
            Corta Padel and Wilson for UK prices, plus the NOX, Siux and Bullpadel brand stores for brand specs. Bullpadel&apos;s own
            ball pages supply its speed, control and durability ratings. Price per ball is the listing price divided by the pack size the
            listing states; listings that don&apos;t state a pack size are shown but left out of the per-ball sums.
          </p>
          <p className="leading-relaxed">
            Independent durability and speed results are quoted from one published lab test:{" "}
            <a href="https://www.testfakta.com/en/sports-leisure/article/lab-test-reveals-best-padel-balls?language_content_entity=en" target="_blank" rel="noopener noreferrer" className="font-semibold text-[var(--accent)] hover:underline">
              Testfakta, &ldquo;Lab test reveals the best padel balls&rdquo; (Aug 2023)
            </a>
            , tested by the FIP-accredited IBV laboratory in Valencia. We attach a result only where the tested model name matches the ball sold
            today, and we show the test date on each ball&apos;s page. Newer versions of the same ball may differ; the result applies to the version tested.
            Template shop speed labels (for example Everything Padel&apos;s Fast / Medium / Slow) are shown as a low-confidence shop label but are not used
            for the speed score. Marketing claims such as &ldquo;long-lasting&rdquo; are quoted but never scored.
          </p>
          </More>
        </section>
        <More title="Analytics and quiz answers">
          <p>Vercel Web Analytics and Speed Insights count visits and measure load times without cookies.
            We host fonts locally and use no advertising pixels.</p>
          <p>Your answers stay in the results URL. Anyone you share it with can read them.
            We don’t save them in a database.</p>
        </More>
      </div>
      <NextLinks links={[[ "/privacy", "Privacy policy" ], ["/contact", "Contact us"],
        ["/how-we-rank", "How we rank"], ["/image-credits", "Image credits and removal"]]} />
    </Information>
  );
}
