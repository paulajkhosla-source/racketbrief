import React from "react";
import Link from "next/link";
import { notFound } from "next/navigation";
import type { Metadata } from "next";
import { absUrl, pageMetadata } from "@/lib/site";
import { JsonLd } from "@/components/JsonLd";
import { buildBreadcrumbJsonLd, buildProductJsonLd, racketName } from "@/lib/jsonld";
import { brandPageFor, comparePairsFor, upgradePairsFrom, upgradePairsTo } from "@/lib/seo";
import {
  ArrowLeft,
  ExternalLink,
  HeartHandshake,
  Info,
} from "lucide-react";
import type { PriceSnapshot, Racket, Sourced } from "@engine/types";
import { FEEL_WORDS, feel, feelWord, type FeelWord } from "@engine/feel";
import { bestPrice, recommend } from "@engine/engine";
import { RetailerLink, PriceDisclosure } from "@/components/RetailerLink";
import { isAffiliateOffer, hasAffiliateLink, sortPricesForDisplay, preferredBuyOffer } from "@/lib/affiliate";
import { getCatalogue, getRacketById } from "@/lib/catalogue";
import { getImageManifest } from "@/lib/images";
import { formatImageCredit } from "@/lib/photo";
import { getFeelBreakdown } from "@/lib/feelBreakdown";
import {
  AUDIENCE_LABEL,
  AXIS_LABEL,
  CONFIDENCE_LABEL,
  formatDateUk,
  formatPriceGbp,
  formatRawPrice,
  formatSpecValue,
  formatTouch,
  formatWeight,
  getRacketConflictEntries,
  getSpecConflictEntry,
  SPEC_LABELS,
} from "@/lib/format";
import { RacketPhoto } from "@/components/RacketPhoto";
import { FeelBars } from "@/components/FeelBars";
import { FitDots } from "@/components/FitDots";
import { RoleBadge, ShipsFromBadge } from "@/components/Badges";
import { ConfidencePopover } from "@/components/ConfidencePopover";
import { ConflictPopover } from "@/components/ConflictPopover";
import { CompareButton } from "@/components/CompareButton";
import { FeelWordTooltip } from "@/components/FeelWordTooltip";

const SPEC_ORDER: (keyof Racket["specs"])[] = [
  "shape",
  "balance",
  "weightMin",
  "weightMax",
  "face",
  "carbonK",
  "core",
  "surface",
  "level",
  "thicknessMm",
  "statedFeel",
  "adjustableWeight",
];

const FEEL_WORD_KEYS: FeelWord[] = ["connection", "bite", "plush", "easy_power"];

export async function generateStaticParams() {
  const { rackets } = getCatalogue();
  return rackets.map((r) => ({ id: r.id }));
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ id: string }>;
}): Promise<Metadata> {
  const { id } = await params;
  const racket = getRacketById(id);
  if (!racket) return { title: "Racket not found" };
  const bp = bestPrice(racket);
  const price = bp?.priceGbp != null ? ` Best UK in-stock price ${formatPriceGbp(bp.priceGbp)}.` : "";
  return pageMetadata({
    title: `${racket.brand} ${racket.model}${racket.year ? ` (${racket.year})` : ""}: Specs and UK Price`,
    description: `Full specs with provenance, feel breakdown and dated UK prices for the ${racketName(racket)} padel racket.${price} Unknown specs are marked, never guessed.`,
    path: `/rackets/${racket.id}`,
  });
}


function OfferPrice({ p }: { p: PriceSnapshot }) {
  const isEurBrandList = p.priceGbp == null && p.currency.toUpperCase() === "EUR";
  if (p.priceGbp != null) {
    return <span className="font-mono-num font-bold text-[var(--ink)]">{formatPriceGbp(p.priceGbp)}</span>;
  }
  if (isEurBrandList) {
    return (
      <span className="text-xs text-[var(--ink-muted)]">
        <strong className="font-mono-num text-sm text-[var(--ink)]">
          {formatRawPrice(p.priceRaw, p.currency)}
        </strong>{" "}
        brand list price (EU store, not a UK price)
      </span>
    );
  }
  return (
    <span className="font-mono-num font-bold text-[var(--ink)]">
      {formatRawPrice(p.priceRaw, p.currency)}
    </span>
  );
}

function StockLabel({ inStock }: { inStock: boolean }) {
  return (
    <span className={inStock ? "font-semibold text-[var(--emerald)]" : "text-[var(--ink-faint)]"}>
      {inStock ? "In stock" : "Out of stock"}
    </span>
  );
}

export default async function RacketDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const catalogue = getCatalogue();
  const racket = catalogue.rackets.find((r) => r.id === id);
  if (!racket) notFound();

  const imageManifest = getImageManifest();
  const photo = imageManifest.byId.get(racket.id) ?? null;

  const f = feel(racket);
  const bp = bestPrice(racket);
  const buy = preferredBuyOffer(racket.prices) ?? bp;
  const listedPrices = sortPricesForDisplay(racket.prices);
  const breakdown = getFeelBreakdown(racket);
  const conflictEntries = getRacketConflictEntries(racket);

  // Similar rackets via engine recommend({ path: "like", likedId: this id, keep: [] })
  let similar = recommend(catalogue.rackets, {
    path: "like",
    likedId: racket.id,
    keep: [],
  });
  let similarIncludedAllStock = false;
  if (similar.picks.length === 0) {
    similar = recommend(catalogue.rackets, {
      path: "like",
      likedId: racket.id,
      keep: [],
      ukStockOnly: false,
    });
    similarIncludedAllStock = true;
  }

  const s = racket.specs;
  const publishedSpecCount = SPEC_ORDER.filter((key) => (s[key] as Sourced<unknown>).value != null).length;
  const brandPage = brandPageFor(racket.brand);
  const headToHeads = comparePairsFor(racket.id);
  const upgradesFrom = upgradePairsFrom(racket.id);
  const upgradesTo = upgradePairsTo(racket.id);
  const breadcrumbs = [
    { name: "Home", path: "/" },
    { name: "Rackets", path: "/rackets" },
    ...(brandPage ? [{ name: `${racket.brand} rackets`, path: brandPage.path }] : []),
    { name: racketName(racket), path: `/rackets/${racket.id}` },
  ];

  return (
    <div className="court-mesh min-h-[calc(100dvh-4rem)] overflow-x-clip">
      <JsonLd
        data={[
          buildProductJsonLd(racket, absUrl, photo?.src800 ?? null),
          buildBreadcrumbJsonLd(breadcrumbs, absUrl),
        ]}
      />
      <div className="mx-auto max-w-6xl px-4 py-8 sm:px-6 sm:py-12 space-y-10">
        {/* Breadcrumb */}
        <div className="no-print flex flex-wrap items-center justify-between gap-3">
          <Link
            href="/rackets"
            className="inline-flex items-center gap-1.5 text-sm font-medium text-[var(--ink-muted)] hover:text-[var(--ink)]"
          >
            <ArrowLeft className="h-4 w-4" aria-hidden="true" />
            All rackets
          </Link>
          <span className="font-mono-num text-xs text-[var(--ink-faint)]">
            Catalogue snapshot {formatDateUk(catalogue.generatedAt)}
          </span>
        </div>

        {/* Hero Card */}
        <section className="rounded-3xl rb-card p-6 sm:p-10 lg:p-14">
          <div className="grid min-w-0 gap-10 lg:grid-cols-12 lg:items-center lg:gap-14">
            <div className="min-w-0 lg:col-span-6 flex flex-col items-center justify-center">
              <div className="flex w-full items-center justify-center">
                <RacketPhoto
                  brand={racket.brand}
                  model={racket.model}
                  year={racket.year}
                  photo={photo}
                  variant="detail"
                  priority
                  className="w-full max-w-[380px] sm:max-w-[460px] lg:max-w-none"
                />
              </div>
              {photo ? (
                <p className="mt-4 text-center text-xs text-[var(--ink-faint)]">
                  {photo.page ? (
                    <a
                      href={photo.page}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-1 transition hover:text-[var(--ink)] hover:underline"
                    >
                      {formatImageCredit(photo.credit)}
                      <ExternalLink className="h-3 w-3" aria-hidden="true" />
                    </a>
                  ) : (
                    formatImageCredit(photo.credit)
                  )}
                </p>
              ) : (
                <p className="mt-4 text-center text-xs text-[var(--ink-faint)]">
                  Photo not available
                </p>
              )}
            </div>

            <div className="min-w-0 lg:col-span-6 space-y-8">
              <div className="space-y-4">
                <div className="flex flex-wrap items-center gap-2 text-xs font-bold uppercase tracking-[0.16em] text-[var(--ink-muted)]">
                  <span>{racket.brand}</span>
                  {racket.year && (
                    <>
                      <span>·</span>
                      <span className="font-mono-num">{racket.year}</span>
                    </>
                  )}
                  <span>·</span>
                  <span>{AUDIENCE_LABEL[racket.audience]}</span>
                </div>

                <h1 className="font-display text-4xl font-extrabold leading-[1.0] tracking-[-0.035em] text-[var(--ink)] sm:text-5xl lg:text-6xl">
                  {racket.model}
                </h1>

                <div className="flex flex-wrap items-center gap-2 pt-1">
                  <ConfidencePopover racket={racket} confidence={f.confidence} />
                  <span
                    className={
                      s.shape.value
                        ? "rounded-full bg-[var(--bg-subtle)] px-3 py-1 text-xs font-semibold text-[var(--ink)]"
                        : "rounded-full border border-dashed border-[var(--border-strong)] px-3 py-1 text-xs font-medium text-[var(--ink-muted)]"
                    }
                  >
                    {s.shape.value
                      ? formatSpecValue("shape", s.shape.value)
                      : "Shape: not published"}
                  </span>
                  <span
                    className={
                      s.balance.value
                        ? "rounded-full bg-[var(--bg-subtle)] px-3 py-1 text-xs font-semibold text-[var(--ink)]"
                        : "rounded-full border border-dashed border-[var(--border-strong)] px-3 py-1 text-xs font-medium text-[var(--ink-muted)]"
                    }
                  >
                    {s.balance.value
                      ? formatSpecValue("balance", s.balance.value)
                      : "Balance: not published"}
                  </span>
                  <span
                    className={
                      f.touch
                        ? "rounded-full bg-[var(--bg-subtle)] px-3 py-1 text-xs font-semibold text-[var(--ink)]"
                        : "rounded-full border border-dashed border-[var(--border-strong)] px-3 py-1 text-xs font-medium text-[var(--ink-muted)]"
                    }
                  >
                    {f.touch ? formatTouch(f.touch) : "Touch: not published"}
                  </span>
                  <span
                    className={
                      s.weightMin.value != null || s.weightMax.value != null
                        ? "rounded-full bg-[var(--bg-subtle)] px-3 py-1 font-mono-num text-xs font-semibold text-[var(--ink)]"
                        : "rounded-full border border-dashed border-[var(--border-strong)] px-3 py-1 text-xs font-medium text-[var(--ink-muted)]"
                    }
                  >
                    {s.weightMin.value != null || s.weightMax.value != null
                      ? formatWeight(s.weightMin.value, s.weightMax.value)
                      : "Weight: not published"}
                  </span>
                  {conflictEntries.length > 0 && (
                    <ConflictPopover entries={conflictEntries} />
                  )}
                </div>
              </div>

              <PriceDisclosure prices={listedPrices} />
              {/* Best UK Price Callout */}
              <div className="flex flex-wrap items-center justify-between gap-5 rounded-2xl border border-[var(--border-strong)] bg-[var(--bg)] p-6 sm:p-7">
                {bp ? (
                  <>
                    <div className="space-y-1.5">
                      <div className="text-[11px] font-bold uppercase tracking-[0.14em] text-[var(--ink-faint)]">
                        Best UK in-stock price
                      </div>
                      <div className="flex flex-wrap items-baseline gap-2.5">
                        <span className="font-mono-num text-4xl font-extrabold tracking-tight text-[var(--ink)]">
                          {formatPriceGbp(bp.priceGbp)}
                        </span>
                        <ShipsFromBadge shipsFrom={bp.shipsFrom} />
                      </div>
                      <div className="text-xs text-[var(--ink-muted)]">
                        At {buy !== bp ? (
                          <RetailerLink offer={bp} className="font-semibold text-[var(--accent)] underline">
                            {bp.retailer}
                          </RetailerLink>
                        ) : bp.retailer} · checked {formatDateUk(bp.checked)}
                        {!isAffiliateOffer(buy) && " · plain link, no affiliate tag"}
                      </div>
                    </div>
                    <RetailerLink
                      offer={buy}
                      className="inline-flex flex-wrap items-center gap-2 rounded-2xl bg-[var(--volt)] px-6 py-3.5 text-sm font-extrabold text-[var(--volt-ink)] transition hover:bg-[var(--volt-hover)]"
                    >
                      Visit {buy.retailer}{buy !== bp && ` · ${formatPriceGbp(buy.priceGbp)}`}
                      <ExternalLink className="h-4 w-4" aria-hidden="true" />
                    </RetailerLink>
                  </>
                ) : (
                  <div className="space-y-1">
                    <div className="font-display text-lg font-extrabold text-[var(--ink)]">
                      No UK in-stock price recorded
                    </div>
                    <div className="text-xs text-[var(--ink-muted)]">
                      Check the retailer table below for out-of-stock or EU listings.
                    </div>
                  </div>
                )}
              </div>

              {/* Action buttons */}
              <div className="no-print flex flex-wrap items-center gap-3">
                <CompareButton
                  size="md"
                  entry={{
                    id: racket.id,
                    brand: racket.brand,
                    model: racket.model,
                    year: racket.year,
                    photo,
                  }}
                />
                <Link
                  href={`/find/like?likedId=${encodeURIComponent(racket.id)}`}
                  className="inline-flex items-center gap-2 rounded-xl border border-[var(--border-strong)] bg-[var(--bg-elevated)] px-4 py-2.5 text-sm font-semibold text-[var(--ink)] transition hover:border-[var(--ink)]/40"
                >
                  <HeartHandshake className="h-4 w-4" aria-hidden="true" />
                  Tweak from this racket
                </Link>
              </div>
            </div>
          </div>
        </section>

        {/* Price Table */}
        <section aria-labelledby="prices-heading" className="rounded-3xl rb-card overflow-hidden">
          <div className="border-b border-[var(--border)] p-6 sm:px-8">
            <h2 id="prices-heading" className="font-display text-2xl font-extrabold tracking-[-0.03em] text-[var(--ink)] sm:text-3xl">
              Retailer prices
            </h2>
            <p className="mt-1 text-xs text-[var(--ink-muted)]">
              Dated snapshots from public retailer pages.{" "}
              {!hasAffiliateLink(listedPrices) && "No affiliate tags or referral tracking."}
            </p>
          </div>

          {racket.prices.length === 0 ? (
            <div className="p-6 text-sm text-[var(--ink-muted)]">
              No retailer prices are currently recorded for this model.
            </div>
          ) : (
            <>
            <ul
              data-testid="retailer-prices-list"
              className="divide-y divide-[var(--border)] sm:hidden"
            >
              {listedPrices.map((p, idx) => (
                <li key={`${p.retailerId}-${idx}`} className="flex flex-col gap-3 px-5 py-4">
                  <div className="flex items-start justify-between gap-3">
                    <div className="min-w-0">
                      <p className="font-semibold text-[var(--ink)]">{p.retailer}</p>
                      <p className="mt-1">
                        <OfferPrice p={p} />
                      </p>
                    </div>
                    <RetailerLink
                      offer={p}
                      className="inline-flex flex-wrap items-center justify-center gap-1 rounded-xl border border-[var(--border-strong)] bg-[var(--bg)] px-3 py-1.5 text-xs font-semibold text-[var(--ink)] hover:border-[var(--ink)]/40"
                    >
                      Open<span className="sr-only"> {p.retailer}</span>
                      <ExternalLink className="h-3 w-3" aria-hidden="true" />
                    </RetailerLink>
                  </div>
                  <dl className="flex flex-wrap gap-x-4 gap-y-2 text-xs">
                    <div>
                      <dt className="text-[var(--ink-faint)]">Stock</dt>
                      <dd className="mt-0.5">
                        <StockLabel inStock={p.inStock} />
                      </dd>
                    </div>
                    <div className="min-w-0">
                      <dt className="text-[var(--ink-faint)]">Ships from</dt>
                      <dd className="mt-0.5">
                        <ShipsFromBadge shipsFrom={p.shipsFrom} />
                      </dd>
                    </div>
                    <div>
                      <dt className="text-[var(--ink-faint)]">Checked</dt>
                      <dd className="mt-0.5 font-mono-num text-[var(--ink-muted)]">
                        {formatDateUk(p.checked)}
                      </dd>
                    </div>
                  </dl>
                </li>
              ))}
            </ul>
            <div className="hidden overflow-x-auto sm:block">
              <table className="w-full border-collapse text-left text-sm">
                <thead>
                  <tr className="border-b border-[var(--border)] bg-[var(--bg-subtle)]/55 text-xs uppercase tracking-[0.1em] text-[var(--ink-faint)]">
                    <th className="px-6 py-3 font-semibold">Retailer</th>
                    <th className="px-6 py-3 font-semibold">Price</th>
                    <th className="px-6 py-3 font-semibold">Stock</th>
                    <th className="px-6 py-3 font-semibold">Ships from</th>
                    <th className="px-6 py-3 font-semibold">Checked</th>
                    <th className="px-6 py-3 font-semibold text-right">Link</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[var(--border)]">
                  {listedPrices.map((p, idx) => (
                    <tr key={`${p.retailerId}-${idx}`}>
                      <td className="px-6 py-3.5 font-semibold text-[var(--ink)]">{p.retailer}</td>
                      <td className="px-6 py-3.5">
                        <OfferPrice p={p} />
                      </td>
                      <td className="px-6 py-3.5 text-xs">
                        <StockLabel inStock={p.inStock} />
                      </td>
                      <td className="px-6 py-3.5">
                        <ShipsFromBadge shipsFrom={p.shipsFrom} />
                      </td>
                      <td className="px-6 py-3.5 font-mono-num text-xs text-[var(--ink-muted)]">
                        {formatDateUk(p.checked)}
                      </td>
                      <td className="px-6 py-3.5 text-right">
                        <RetailerLink
                          offer={p}
                          className="inline-flex items-center gap-1 rounded-xl border border-[var(--border-strong)] bg-[var(--bg)] px-3 py-1.5 text-xs font-semibold text-[var(--ink)] hover:border-[var(--ink)]/40"
                        >
                          Open<span className="sr-only"> {p.retailer}</span>
                          <ExternalLink className="h-3 w-3" aria-hidden="true" />
                        </RetailerLink>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            </>
          )}
        </section>

        {/* Feel profile: bars up front, the rule-by-rule working in an expander */}
        <section aria-labelledby="feel-breakdown-heading" className="min-w-0 rounded-3xl rb-card p-6 sm:p-8 space-y-6">
          <div className="flex flex-wrap items-end justify-between gap-3">
            <div>
              <h2
                id="feel-breakdown-heading"
                className="font-display text-2xl font-extrabold tracking-[-0.03em] text-[var(--ink)] sm:text-3xl"
              >
                Feel profile
              </h2>
              <p className="mt-1 text-sm text-[var(--ink-muted)]">From published specs, not lab tests.</p>
            </div>
            <Link href="/how-we-rank" className="rb-link text-sm font-semibold text-[var(--ink)]">
              How we score
            </Link>
          </div>

          <div className="grid min-w-0 gap-6 lg:grid-cols-2 lg:gap-10">
            <div className="min-w-0">
            <FeelBars
              scores={{
                power: f.power,
                control: f.control,
                manoeuvrability: f.manoeuvrability,
                comfort: f.comfort,
                grip: f.grip,
              }}
            />
            </div>
            <div className="min-w-0 space-y-4">
              <div className="rounded-2xl bg-[var(--bg-subtle)]/65 p-4 text-sm space-y-1.5">
                <div className="font-semibold text-[var(--ink)]">
                  Touch: {formatTouch(f.touch)}
                </div>
                <p className="text-xs text-[var(--ink-muted)] leading-relaxed">{breakdown.touchReason}</p>
              </div>
            {f.notes.length > 0 && (
              <div className="rounded-2xl border border-[var(--amber)]/35 bg-[var(--amber-soft)]/60 p-4 space-y-1.5 text-xs">
                <div className="flex items-center gap-1.5 font-semibold text-[var(--amber)]">
                  <Info className="h-3.5 w-3.5" aria-hidden="true" />
                  Caveats for this racket
                </div>
                <ul className="list-disc pl-4 space-y-1 text-[var(--ink)]">
                  {f.notes.map((n, i) => (
                    <li key={i}>{n}</li>
                  ))}
                </ul>
              </div>
            )}
            </div>
          </div>

          <details className="rb-details border-t border-[var(--border)] pt-5">
            <summary className="cursor-pointer font-display text-base font-bold text-[var(--ink)]">
              Which rules produced each score, plus feel words
            </summary>
            <div className="mt-4 space-y-5">
              <p className="text-xs text-[var(--ink-muted)]">
                Every score is clamped to 1–5 in 0.5 steps. Carbon K-count is never used in feel
                scoring.
              </p>
            <div className="space-y-3">
              {breakdown.axes.map((item) => (
                <div
                  key={item.axis}
                  className="rounded-2xl border border-[var(--border)] bg-[var(--bg)] p-4"
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-display text-base font-bold text-[var(--ink)]">
                      {AXIS_LABEL[item.axis]}
                    </span>
                    <div className="flex items-center gap-2 font-mono-num text-xs">
                      <span className="text-[var(--ink-faint)]">raw {item.rawTotal}</span>
                      <span className="rounded-lg bg-[var(--bg-subtle)] px-2 py-0.5 font-bold text-[var(--ink)]">
                        {item.finalScore}/5
                      </span>
                    </div>
                  </div>
                  <div className="mt-2.5 flex flex-wrap gap-1.5">
                    {item.contributions.map((c, idx) => (
                      <span
                        key={idx}
                        className="inline-flex items-center gap-1.5 rounded-lg border border-[var(--border)] bg-[var(--bg-elevated)] px-2.5 py-1 text-xs text-[var(--ink-muted)]"
                      >
                        <span>{c.label}</span>
                        <span
                          className={`font-mono-num font-bold ${
                            c.delta > 0
                              ? "text-[var(--emerald)]"
                              : c.delta < 0
                                ? "text-[var(--rose)]"
                                : "text-[var(--ink-faint)]"
                          }`}
                        >
                          {idx === 0 && c.delta > 0
                            ? c.delta
                            : c.delta > 0
                              ? `+${c.delta}`
                              : c.delta}
                        </span>
                      </span>
                    ))}
                  </div>
                </div>
              ))}
            </div>
            {/* Feel words */}
            <div className="space-y-2.5 border-t border-[var(--border)] pt-4">
              <h3 className="text-xs font-bold uppercase tracking-[0.12em] text-[var(--ink-faint)]">
                Feel words
              </h3>
              <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-3 lg:grid-cols-5">
                {FEEL_WORD_KEYS.map((w) => {
                  const score = feelWord(racket, w);
                  return (
                    <div
                      key={w}
                      className="min-w-0 rounded-2xl border border-[var(--border)] bg-[var(--bg)] p-3"
                    >
                      <div className="text-xs font-semibold text-[var(--ink)]">
                        <FeelWordTooltip word={w} inlineLabel={FEEL_WORDS[w].label} />
                      </div>
                      <div className="mt-1 font-mono-num text-lg font-extrabold text-[var(--ink)]">
                        {score == null ? (
                          <span className="font-sans text-xs font-normal italic text-[var(--ink-faint)]">
                            Not published
                          </span>
                        ) : (
                          `${Math.round(score * 100)}%`
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>

            </div>
          </details>
        </section>

        {/* Full Spec Table with Provenance */}
        <section aria-labelledby="spec-table-heading" className="rounded-3xl rb-card overflow-hidden">
          <div className="p-6 sm:px-8">
            <h2
              id="spec-table-heading"
              className="font-display text-xl font-extrabold tracking-[-0.02em] text-[var(--ink)] sm:text-2xl"
            >
              Published specifications &amp; provenance
            </h2>
            <p className="mt-1 text-xs text-[var(--ink-muted)]">
              {publishedSpecCount} of {SPEC_ORDER.length} specs published. Each links to its source; unknowns are marked.
            </p>
          </div>
          <details className="rb-details rb-details-block border-t border-[var(--border)]">
          <summary className="cursor-pointer px-6 py-4 text-sm font-semibold text-[var(--ink)] sm:px-8">
            Show every spec, source and date
          </summary>

          <div className="overflow-x-auto">
            <table className="w-full min-w-[600px] border-collapse text-left text-sm">
              <thead>
                <tr className="border-b border-[var(--border)] bg-[var(--bg-subtle)]/55 text-xs uppercase tracking-[0.1em] text-[var(--ink-faint)]">
                  <th className="px-6 py-3 font-semibold">Spec</th>
                  <th className="px-6 py-3 font-semibold">Value</th>
                  <th className="px-6 py-3 font-semibold">Source</th>
                  <th className="px-6 py-3 font-semibold">Checked</th>
                  <th className="px-6 py-3 font-semibold">Confidence</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[var(--border)]">
                {SPEC_ORDER.map((key) => {
                  const spec = s[key] as Sourced<unknown>;
                  const conflictEntry = getSpecConflictEntry(key, s[key]);
                  const hasConflict = Boolean(conflictEntry);
                  return (
                    <tr
                      key={key}
                      className={hasConflict ? "bg-[var(--amber-soft)]/45" : undefined}
                    >
                      <th scope="row" className="px-6 py-3.5 font-semibold text-[var(--ink)]">
                        {SPEC_LABELS[key]}
                      </th>
                      <td className="px-6 py-3.5">
                        <div className="flex flex-wrap items-center gap-2">
                          <span
                            className={
                              spec.value == null
                                ? "italic text-[var(--ink-faint)]"
                                : "font-medium text-[var(--ink)]"
                            }
                          >
                            {formatSpecValue(key, spec.value)}
                          </span>
                          {conflictEntry && (
                            <ConflictPopover entries={[conflictEntry]} compact />
                          )}
                        </div>
                        {spec.raw && (
                          <span className="mt-0.5 block text-[11px] text-[var(--ink-faint)]">
                            Source text: &ldquo;{spec.raw}&rdquo;
                          </span>
                        )}
                      </td>
                      <td className="px-6 py-3.5 text-xs">
                        {spec.url ? (
                          <a
                            href={spec.url}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="inline-flex items-center gap-1 font-medium text-[var(--accent)] hover:underline"
                          >
                            {spec.source ?? "View source"}
                            <ExternalLink className="h-3 w-3" aria-hidden="true" />
                          </a>
                        ) : (
                          <span className="text-[var(--ink-faint)]">{spec.source ?? "—"}</span>
                        )}
                      </td>
                      <td className="px-6 py-3.5 font-mono-num text-xs text-[var(--ink-muted)]">
                        {spec.checked ? formatDateUk(spec.checked) : "—"}
                      </td>
                      <td className="px-6 py-3.5 text-xs text-[var(--ink-muted)]">
                        {spec.confidence ? CONFIDENCE_LABEL[spec.confidence] : "—"}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
          </details>
        </section>

        {/* Similar Rackets (directly from recommend() in exact order) */}
        <section aria-labelledby="similar-heading" className="space-y-6">
          <div className="flex flex-wrap items-end justify-between gap-4">
            <div className="space-y-1">
              <h2
                id="similar-heading"
                className="font-display text-3xl font-extrabold tracking-tight text-[var(--ink)] sm:text-4xl"
              >
                Similar rackets
              </h2>
              <p className="text-sm text-[var(--ink-muted)]">
                Closest by shape, materials and feel
                {similarIncludedAllStock ? " · includes non-UK stock" : " · UK in stock"}.
              </p>
            </div>
            <Link
              href={`/find/like?likedId=${encodeURIComponent(racket.id)}`}
              className="text-xs font-bold uppercase tracking-[0.12em] text-[var(--ink)] underline-offset-4 transition hover:underline"
            >
              Tweak criteria →
            </Link>
          </div>

          {similar.picks.length > 0 ? (
            <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
              {similar.picks.map((pick) => {
                const simPhoto = imageManifest.byId.get(pick.racket.id) ?? null;
                return (
                  <article
                    key={pick.racket.id}
                    className="min-w-0 flex flex-col justify-between gap-6 rounded-3xl rb-card p-6"
                  >
                    <div className="space-y-5">
                      <div className="flex items-center justify-between gap-2">
                        <RoleBadge role={pick.role} />
                        <FitDots fit={pick.fit} label={false} />
                      </div>

                      <div className="flex items-center justify-center rounded-2xl bg-[var(--bg-subtle)]/50 p-5">
                        <RacketPhoto
                          brand={pick.racket.brand}
                          model={pick.racket.model}
                          year={pick.racket.year}
                          photo={simPhoto}
                          variant="card"
                          className="w-full max-w-[11rem]"
                        />
                      </div>

                      <div className="min-w-0">
                        <div className="text-[11px] font-bold uppercase tracking-[0.14em] text-[var(--ink-faint)]">
                          {pick.racket.brand}
                          {pick.racket.year ? ` · ${pick.racket.year}` : ""}
                        </div>
                        <Link
                          href={`/rackets/${pick.racket.id}`}
                          className="mt-1 block truncate font-display text-xl font-extrabold tracking-tight text-[var(--ink)] underline-offset-4 hover:underline"
                        >
                          {pick.racket.model}
                        </Link>
                        <div className="mt-2 font-mono-num text-lg font-extrabold text-[var(--ink)]">
                          {formatPriceGbp(pick.bestPrice?.priceGbp)}
                        </div>
                      </div>
                    </div>

                    <div className="flex items-center justify-between gap-2 border-t border-[var(--border)] pt-4">
                      <CompareButton
                        entry={{
                          id: pick.racket.id,
                          brand: pick.racket.brand,
                          model: pick.racket.model,
                          year: pick.racket.year,
                          photo: simPhoto,
                        }}
                      />
                      <Link
                        href={`/compare?ids=${encodeURIComponent(`${racket.id},${pick.racket.id}`)}`}
                        className="text-xs font-bold text-[var(--ink)] underline-offset-4 transition hover:underline"
                      >
                        Compare both →
                      </Link>
                    </div>
                  </article>
                );
              })}
            </div>
          ) : (
            <div className="rounded-3xl rb-card p-8 text-sm text-[var(--ink-muted)]">
              Not enough comparable rackets in the current catalogue snapshot.
            </div>
          )}
        </section>

        <section aria-labelledby="switch-heading" className="space-y-3 rounded-3xl rb-card p-5 sm:p-6" data-testid="switch-section">
          <h2 id="switch-heading" className="font-display text-xl font-extrabold tracking-[-0.02em] text-[var(--ink)]">Thinking of switching from this?</h2>
          <p className="text-sm text-[var(--ink-muted)]">
            Compare specs, feel and UK price side by side.
          </p>
          <div className="flex flex-wrap gap-2">
            <Link
              href={`/upgrade?y=${encodeURIComponent(racket.id)}`}
              className="inline-flex rounded-xl bg-[var(--volt)] px-4 py-2 text-sm font-bold text-[var(--volt-ink)] hover:bg-[var(--volt-hover)]"
            >
              I have this: what should I check against?
            </Link>
            <Link
              href={`/upgrade?x=${encodeURIComponent(racket.id)}`}
              className="inline-flex rounded-xl border border-[var(--border-strong)] bg-[var(--bg-elevated)] px-4 py-2 text-sm font-semibold text-[var(--ink)]"
            >
              I&apos;m thinking of buying this: compare with my racket
            </Link>
          </div>
          {(upgradesFrom.length > 0 || upgradesTo.length > 0) && (
            <ul className="flex flex-wrap gap-2 pt-1">
              {upgradesFrom.map((u) => (
                <li key={u.slug}>
                  <Link href={`/upgrade/${u.slug}`} className="inline-block rounded-full border border-[var(--border-strong)] bg-[var(--bg-elevated)] px-3.5 py-1.5 text-xs font-semibold text-[var(--ink-muted)] hover:text-[var(--ink)]">
                    Switch to {u.x.brand} {u.x.model} {u.x.year ?? ""}
                  </Link>
                </li>
              ))}
              {upgradesTo.map((u) => (
                <li key={u.slug}>
                  <Link href={`/upgrade/${u.slug}`} className="inline-block rounded-full border border-[var(--border-strong)] bg-[var(--bg-elevated)] px-3.5 py-1.5 text-xs font-semibold text-[var(--ink-muted)] hover:text-[var(--ink)]">
                    Coming from {u.y.brand} {u.y.model} {u.y.year ?? ""}
                  </Link>
                </li>
              ))}
            </ul>
          )}
        </section>

        {(brandPage || headToHeads.length > 0) && (
          <section aria-labelledby="related-guides-heading" className="space-y-3">
            <h2 id="related-guides-heading" className="font-display text-lg font-bold text-[var(--ink)]">
              Related UK guides
            </h2>
            <ul className="flex flex-wrap gap-2">
              {brandPage && (
                <li>
                  <Link
                    href={brandPage.path}
                    className="inline-block rounded-full border border-[var(--border-strong)] bg-[var(--bg-elevated)] px-3.5 py-1.5 text-xs font-semibold text-[var(--ink)] hover:border-[var(--ink)]/40"
                  >
                    All {racket.brand} rackets in the UK
                  </Link>
                </li>
              )}
              {headToHeads.map((h) => {
                const other = h.a.id === racket.id ? h.b : h.a;
                return (
                  <li key={h.slug}>
                    <Link
                      href={`/compare/${h.slug}`}
                      className="inline-block rounded-full border border-[var(--border-strong)] bg-[var(--bg-elevated)] px-3.5 py-1.5 text-xs font-semibold text-[var(--ink-muted)] hover:text-[var(--ink)]"
                    >
                      vs {other.brand} {other.model}
                    </Link>
                  </li>
                );
              })}
              <li>
                <Link href="/best" className="inline-block px-3.5 py-1.5 text-xs font-semibold text-[var(--accent)] hover:underline">
                  All buying guides
                </Link>
              </li>
            </ul>
          </section>
        )}
      </div>
    </div>
  );
}
