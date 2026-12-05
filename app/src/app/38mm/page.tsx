import React from "react";
import Link from "next/link";
import type { Metadata } from "next";
import { Archivo, Familjen_Grotesk } from "next/font/google";
import type { Racket, Shape } from "@engine/types";
import { bestPrice } from "@engine/engine";
import { getCatalogue, getCatalogueReport } from "@/lib/catalogue";
import { getImageManifest } from "@/lib/images";
import { formatImageCredit, type RacketPhotoData } from "@/lib/photo";
import { formatDateUk, formatPriceGbp, SHAPE_LABEL } from "@/lib/format";
import { CONFIDENCE_LABEL, getGbDisplay, getGbTop10, racketLabel, rankTag, type GbDisplayPlayer } from "@/lib/gbTop10";
import styles from "./38mm.module.css";
import { Intro38 } from "./_components/Intro38";
import { RacketPoster } from "./_components/RacketPoster";
import { RacketStage } from "./_components/RacketStage";
import { ShapeScroller, type ShapeStep } from "./_components/ShapeScroller";
import { specCells } from "./_lib/specs";
import { SHAPE_ORDER } from "./_lib/shapes";

const display = Archivo({ subsets: ["latin"], axes: ["wdth"], variable: "--r38-display", display: "swap" });
const body = Familjen_Grotesk({ subsets: ["latin"], weight: ["400", "500", "700"], variable: "--r38-body", display: "swap" });

// Test build of the 38MM direction: kept out of search, the sitemap and the nav.
export const metadata: Metadata = {
  title: "38MM preview",
  description: "Design preview of RacketBrief's 38MM direction. Not indexed.",
  robots: { index: false, follow: false, googleBot: { index: false, follow: false } },
};

const SHAPE_TAGLINE: Record<Shape, string> = {
  round: "Biggest sweet spot, easiest control",
  teardrop: "All-round balance for most club players",
  hybrid: "Blended power with forgiving control",
  diamond: "High sweet spot for big smashers",
};

const WAYS = [
  { href: "/find/first", n: "01", title: "Buying my first racket", sub: "No jargon. Budget, comfort, done.", meta: "Beginners · 4 taps" },
  { href: "/find/upgrade", n: "02", title: "Ready to upgrade", sub: "Tell us what your racket gets wrong.", meta: "Improvers · 6 taps" },
  { href: "/find/like", n: "03", title: "Like my racket", sub: "Start from a racket you love, then tweak it.", meta: "Club players · search" },
  { href: "/upgrade", n: "04", title: "Thinking of another racket?", sub: "Compare specs, feel and UK price side by side.", meta: "Upgrade check" },
] as const;

interface GbRow {
  p: GbDisplayPlayer;
  tag: string;
  photo: RacketPhotoData | null;
}

function GbList({ title, rows }: { title: string; rows: GbRow[] }) {
  return (
    <div>
      <h3 className={styles.gbHead}>{title}</h3>
      <ol className={styles.gbList}>
        {rows.map(({ p, tag, photo }) => {
          const label = racketLabel(p);
          const conf = CONFIDENCE_LABEL[p.confidence];
          return (
            <li key={tag} className={styles.gbRow} data-testid="r38-gb-row">
              <span className={styles.gbRank}>{tag}</span>
              <div className={styles.gbWho}>
                <span className={styles.gbName}>{p.player}</span>
                <span className={styles.gbRacket}>
                  {p.catalogueId ? (
                    <Link href={`/rackets/${p.catalogueId}`} className={styles.textLinkDark}>
                      {label.text}
                    </Link>
                  ) : (
                    label.text
                  )}
                  {conf ? <span className={styles.gbConf}>{conf}</span> : null}
                </span>
              </div>
              {photo ? (
                <figure className={styles.gbPhoto}>
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img src={photo.src400} alt={label.text} width={400} height={500} loading="lazy" decoding="async" />
                  <figcaption>{formatImageCredit(photo.credit)}</figcaption>
                </figure>
              ) : null}
            </li>
          );
        })}
      </ol>
    </div>
  );
}

export default function Page38mm() {
  const report = getCatalogueReport();
  const checked = formatDateUk(report.lastRunDate);
  const cat = getCatalogue();
  const manifest = getImageManifest();
  const byId = new Map<string, Racket>(cat.rackets.map((r) => [r.id, r]));

  const gb = getGbTop10();
  const shown = getGbDisplay();
  const withPhoto = (list: GbDisplayPlayer[], cat_: "men" | "women"): GbRow[] =>
    list.map((p) => ({ p, tag: rankTag(cat_, p.rank), photo: p.catalogueId ? manifest.byId.get(p.catalogueId) ?? null : null }));
  const men = withPhoto(shown.men, "men");
  const women = withPhoto(shown.women, "women");

  // Featured: the highest-ranked GB player whose racket is in the catalogue with a photo.
  const featuredRow = [...men, ...women].find((r) => r.photo && r.p.catalogueId && byId.has(r.p.catalogueId)) ?? null;
  const featured = featuredRow?.p.catalogueId ? byId.get(featuredRow.p.catalogueId) ?? null : null;
  const featuredPrice = featured ? bestPrice(featured) : null;

  const steps: ShapeStep[] = SHAPE_ORDER.map((s) => ({
    shape: s,
    label: SHAPE_LABEL[s],
    tagline: SHAPE_TAGLINE[s],
    count: cat.rackets.filter((r) => r.specs.shape.value === s).length,
  }));

  const photosUsed = [...men, ...women].filter((r) => r.photo);

  return (
    <div className={`${styles.root} ${display.variable} ${body.variable}`} data-testid="r38-root">
      <Intro38 racketCount={report.rackets} />

      {/* Hero */}
      <section className={styles.hero} aria-labelledby="r38-h1">
        <div className={styles.heroCopy}>
          <p className={styles.eyebrow}>Independent UK finder · No brand pays</p>
          <h1 id="r38-h1" tabIndex={-1} className={styles.h1}>
            Find the right padel racket in <em>plain English.</em>
          </h1>
          <p className={styles.sub}>What to buy in the UK, why it fits, and what you give up.</p>
          <div className={styles.ctas}>
            <a href="#r38-ways" className={styles.cta}>
              Find my racket
            </a>
            <Link href="/rackets" className={styles.ghost}>
              Browse {report.rackets} rackets →
            </Link>
          </div>
        </div>
        <div className={styles.heroObject}>
          <RacketStage>
            <RacketPoster className={styles.posterSvg} />
          </RacketStage>
          <ul className={styles.callouts} aria-label="What the model shows">
            <li className={styles.c1}>
              <b>01</b> Profile · 38mm max (FIP rules)
            </li>
            <li className={styles.c2}>
              <b>02</b> Balance · where the weight sits
            </li>
            <li className={styles.c3}>
              <b>03</b> Sweet spot · moves with shape
            </li>
          </ul>
          <p className={styles.modelNote}>Unbranded shape model · not a real product</p>
        </div>
      </section>

      {/* Facts */}
      <dl className={styles.facts} aria-label="Catalogue facts">
        <div>
          <dt>Rackets</dt>
          <dd>{report.rackets}</dd>
        </div>
        <div>
          <dt>Brands</dt>
          <dd>{report.brands}</dd>
        </div>
        <div>
          <dt>UK prices checked</dt>
          <dd>{checked}</dd>
        </div>
        <div>
          <dt>Editorial policy</dt>
          <dd className={styles.factWords}>No brand pays to be listed</dd>
        </div>
      </dl>

      {/* Four ways */}
      <section id="r38-ways" className={styles.ways} aria-labelledby="r38-ways-h">
        <p className={styles.kicker}>01 / Start here</p>
        <h2 id="r38-ways-h" className={styles.h2}>
          Four ways to a shortlist
        </h2>
        <ul className={styles.wayList}>
          {WAYS.map((w) => (
            <li key={w.href}>
              <Link href={w.href} className={styles.way} data-testid="r38-way">
                <span className={styles.wayN}>{w.n}</span>
                <span className={styles.wayText}>
                  <span className={styles.wayTitle}>{w.title}</span>
                  <span className={styles.waySub}>{w.sub}</span>
                  <span className={styles.wayMeta}>{w.meta}</span>
                </span>
                <span className={styles.wayArrow} aria-hidden="true">
                  →
                </span>
              </Link>
            </li>
          ))}
        </ul>
      </section>

      {/* Shapes */}
      <section className={styles.shapeSection} aria-labelledby="r38-shapes-h">
        <p className={styles.kicker}>02 / Four shapes</p>
        <h2 id="r38-shapes-h" className={styles.h2}>
          Round. Teardrop. Hybrid. Diamond.
        </h2>
        <ShapeScroller steps={steps} />
      </section>

      {/* Featured real racket */}
      {featured && featuredRow?.photo ? (
        <section className={styles.featured} aria-labelledby="r38-feat-h">
          <p className={styles.kicker}>03 / On court</p>
          <h2 id="r38-feat-h" className={styles.h2}>
            {featured.brand} {featured.model}
          </h2>
          <p className={styles.featNote}>
            Used by {featuredRow.p.player}, GB rank {featuredRow.tag}. Real photo, real published specs. Blank means not published.
          </p>
          <div className={styles.featGrid}>
            <figure className={styles.featPhoto}>
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={featuredRow.photo.src800} alt={`${featured.brand} ${featured.model}`} width={800} height={1000} loading="lazy" decoding="async" />
              <figcaption>{formatImageCredit(featuredRow.photo.credit)}</figcaption>
            </figure>
            <dl className={styles.specGrid} data-testid="r38-specs">
              {specCells(featured).map((c) => (
                <div key={c.key} data-unknown={c.value == null ? "true" : "false"}>
                  <dt>{c.label}</dt>
                  <dd>{c.value ?? <span className={styles.srOnly}>Not published</span>}</dd>
                </div>
              ))}
              <div className={styles.specWide}>
                <dt>Best UK price we found</dt>
                <dd>
                  {featuredPrice ? (
                    <>
                      {formatPriceGbp(featuredPrice.priceGbp)} <span className={styles.specSmall}>at {featuredPrice.retailer}, checked {formatDateUk(featuredPrice.checked)}</span>
                    </>
                  ) : (
                    <span className={styles.srOnly}>No in-stock UK price</span>
                  )}
                </dd>
              </div>
            </dl>
          </div>
          <Link href={`/rackets/${featured.id}`} className={styles.textLink}>
            Full specs, sources and prices →
          </Link>
        </section>
      ) : null}

      {/* GB top players */}
      <section className={styles.paper} aria-labelledby="r38-gb-h" data-testid="r38-gb">
        <p className={styles.kickerDark}>04 / Ranked British players</p>
        <h2 id="r38-gb-h" className={styles.h2Dark}>
          What GB&apos;s top players use
        </h2>
        <div className={styles.gbCols}>
          <GbList title="Men" rows={men} />
          <GbList title="Women" rows={women} />
        </div>
        <p className={styles.paperNote}>
          Showing players whose racket we&apos;ve confirmed; more as we confirm them. &quot;Likely&quot; and &quot;Unsure&quot; are less
          certain. Rankings: GB ranking (FIP), as of {formatDateUk(gb.ranking.rankingDate)}.{" "}
          <a href={gb.ranking.sourceUrl} rel="noopener noreferrer" className={styles.textLinkDark}>
            Ranking source
          </a>
        </p>
        <details className={styles.paperNote}>
          <summary>Sources and how we confirm</summary>
          <p>
            Numbers are GB ranks, so gaps are players we haven&apos;t confirmed yet. Racket links go to RacketBrief pages. Only rackets
            named by the brand or player are listed.
          </p>
          <ul>
            {[...men, ...women].map(({ p, tag }) => (
              <li key={tag}>
                {tag} {p.player}:{" "}
                <a href={p.sourceUrl} rel="noopener noreferrer" className={styles.textLinkDark}>
                  source
                </a>{" "}
                ({p.sourceDate ? formatDateUk(p.sourceDate) : "undated"}, checked {formatDateUk(p.checked)})
              </li>
            ))}
          </ul>
        </details>
      </section>

      {/* Honesty */}
      <section className={styles.honest} aria-labelledby="r38-honest-h" data-testid="r38-disclosure">
        <h2 id="r38-honest-h" className={styles.h3}>
          How we stay honest
        </h2>
        <blockquote className={styles.quote}>
          &ldquo;Some links to retailers may be affiliate links. If you buy through one, we may earn a commission at no extra cost to you.
          It never changes specs or our rankings, and the cheapest price is always shown.&rdquo;
        </blockquote>
        <p>
          Prices are a dated snapshot from public retailer pages. Specs come from brand and retailer pages; unknowns are marked, never
          guessed. Independent UK padel guide: rules choose, nothing is paid placement.
        </p>
        <p className={styles.honestLinks}>
          <Link href="/affiliate-disclosure">Affiliate disclosure</Link>
          <Link href="/disclosure">Disclosure</Link>
          <Link href="/how-we-rank">How we rank</Link>
          <Link href="/image-credits">Image credits</Link>
        </p>
        {photosUsed.length ? (
          <div className={styles.credits} data-testid="r38-credits">
            <h3>Photos on this page</h3>
            <ul>
              {photosUsed.map(({ p, photo }) => (
                <li key={p.catalogueId}>
                  {racketLabel(p).text}: {formatImageCredit(photo!.credit)}
                  {photo!.page ? (
                    <>
                      {" "}
                      (
                      <a href={photo!.page} rel="noopener noreferrer nofollow">
                        source page
                      </a>
                      )
                    </>
                  ) : null}
                </li>
              ))}
            </ul>
          </div>
        ) : null}
      </section>
    </div>
  );
}
