import React from "react";
import Link from "next/link";
import { notFound } from "next/navigation";
import type { Metadata } from "next";
import { absUrl, pageMetadata } from "@/lib/site";
import { JsonLd } from "@/components/JsonLd";
import { buildBreadcrumbJsonLd, buildProductJsonLd, racketName } from "@/lib/jsonld";
import { brandPageFor, comparePairsFor, upgradePairsFrom, upgradePairsTo } from "@/lib/seo";
import { ArrowDown, ArrowUpRight, ExternalLink } from "lucide-react";
import { ProductStage } from "./ProductStage";
import { FeelProfile, SpecStrip, supportedAxes } from "./RacketProfile";
import styles from "./detail.module.css";
import type { PriceSnapshot, Racket, Sourced } from "@engine/types";
import { FEEL_WORDS, feel, feelWord, type FeelWord } from "@engine/feel";
import { bestPrice, recommend } from "@engine/engine";
import { RetailerLink, PriceDisclosure } from "@/components/RetailerLink";
import { isAffiliateOffer, hasAffiliateLink, sortPricesForDisplay, preferredBuyOffer } from "@/lib/affiliate";
import { getCatalogue, getRacketById } from "@/lib/catalogue";
import { getImageManifest } from "@/lib/images";
import { toCompareEntry } from "@/lib/compareEntry";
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
  getRacketConflictEntries,
  getSpecConflictEntry,
  SPEC_LABELS,
} from "@/lib/format";
import { SimilarRacketPhoto } from "@/components/SimilarRacketPhoto";
import { FitDots } from "@/components/FitDots";
import { RoleBadge, ShipsFromBadge } from "@/components/Badges";
import { ConfidencePopover } from "@/components/ConfidencePopover";
import { ConflictPopover } from "@/components/ConflictPopover";
import { CompareButton } from "@/components/CompareButton";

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

function confidenceSpec<T>({ value, source, url, confidence }: Sourced<T>) {
  return { value, source, url, confidence };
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
  const entry = toCompareEntry({ ...racket, photo });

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
  const confidenceSpecs = {
    shape: confidenceSpec(s.shape),
    balance: confidenceSpec(s.balance),
    weightMin: confidenceSpec(s.weightMin),
    weightMax: confidenceSpec(s.weightMax),
    face: confidenceSpec(s.face),
    core: confidenceSpec(s.core),
    surface: confidenceSpec(s.surface),
  };
  const publishedSpecCount = SPEC_ORDER.filter((key) => (s[key] as Sourced<unknown>).value != null).length;
  const axes = supportedAxes(breakdown.axes, s);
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
    <div className={styles.page}>
      <JsonLd
        data={[
          buildProductJsonLd(racket, absUrl, photo?.src800 ?? null),
          buildBreadcrumbJsonLd(breadcrumbs, absUrl),
        ]}
      />
      <div className={styles.wrap}>
        <div className={styles.intro}>
          <ProductStage entry={entry} credit={photo?.credit} source={photo?.page} />
          <div className={styles.summary}>
            <div>
              <div className="flex flex-wrap items-center gap-3 text-xs font-bold tracking-[.13em] text-[var(--ink-muted)] uppercase">
                {brandPage ? <Link href={brandPage.path} prefetch={false} className="text-[var(--accent)] hover:underline">{racket.brand}</Link> : racket.brand}
                {racket.year && <span>{racket.year}</span>}
                <span>{AUDIENCE_LABEL[racket.audience]}</span>
              </div>
              <h1>{racket.model}</h1>
            </div>
            <SpecStrip specs={s} />
            <div className={styles.sources}>
              <ConfidencePopover compact racket={{ specs: confidenceSpecs }} confidence={f.confidence} />
              {conflictEntries.length > 0 && <ConflictPopover openOnHover={false} entries={conflictEntries} />}
            </div>
            <PriceDisclosure prices={listedPrices} />
            {bp && buy ? (
              <div className="space-y-1.5">
                <div className="text-xs font-bold text-[var(--ink-muted)]">Best UK in-stock price</div>
                <div className="flex flex-wrap items-center gap-3">
                  <span className="font-display text-4xl font-extrabold tracking-tight">{formatPriceGbp(bp.priceGbp)}</span>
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
            ) : (
              <a href="#prices-heading" className="inline-flex min-h-8 w-fit items-center gap-2 text-sm font-semibold text-[var(--ink-muted)] hover:underline">
                No UK stock listed <ArrowDown size={16} aria-hidden />
              </a>
            )}
            <div className={`no-print ${styles.actions}`}>
              {bp && buy && (
                <RetailerLink offer={buy} className={styles.primary}>
                  Visit {buy.retailer}{buy !== bp && ` · ${formatPriceGbp(buy.priceGbp)}`}
                  <ExternalLink size={16} aria-hidden />
                </RetailerLink>
              )}
              <Link href={`/find/like?likedId=${encodeURIComponent(racket.id)}`} prefetch={false} className={bp ? styles.more : styles.primary}>
                Find similar <ArrowUpRight size={16} aria-hidden />
              </Link>
              <CompareButton size="md" entry={entry} />
            </div>
          </div>
        </div>

        <section aria-labelledby="feel-breakdown-heading">
          <div className={styles.profile}>
            <div>
              <h2 id="feel-breakdown-heading">Feel profile</h2>
              <p className="mt-2 text-sm text-slate-200">Estimated from specs · <Link className="font-semibold text-[var(--volt)] underline" href="/how-we-rank">How we score</Link></p>
              {f.touch && <p className="mt-4 inline-block rounded-full bg-white/15 px-3 py-1 text-sm font-semibold">{formatTouch(f.touch)}</p>}
            </div>
            <FeelProfile axes={axes} />
          </div>
          <details className="rb-details rb-details-block border-b border-[var(--border-strong)]">
            <summary className="cursor-pointer py-5 text-sm font-bold">
              Which rules produced each score?
            </summary>
            <div className="mb-6 space-y-5">
              <p className="text-sm text-[var(--ink-muted)]">
                Scores run from 1 to 5 in half points. Carbon K-count does not affect them. {breakdown.touchReason}
              </p>
              {f.notes.length > 0 && (
                <ul className="list-disc space-y-1 pl-4 text-sm">
                  {f.notes.map((note) => (
                    <li key={note}>{note.startsWith("Surface finish not published") ? "No published finish, so spin grip is blank." : note}</li>
                  ))}
                </ul>
              )}
              <div className="space-y-3">
                {axes.map((item) => (
                  <div
                    key={item.axis}
                    className="rounded-2xl border border-[var(--border)] bg-[var(--bg)] p-4"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="font-display text-base font-extrabold text-[var(--ink)]">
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
                        <details className="text-xs">
                          <summary className="min-h-6 cursor-pointer font-semibold">{FEEL_WORDS[w].label}</summary>
                          <p className="py-1 text-[var(--ink-muted)]">{FEEL_WORDS[w].plain}</p>
                          <p className="text-[var(--ink-muted)]">{FEEL_WORDS[w].caveat}</p>
                        </details>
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

        <section aria-labelledby="spec-table-heading">
          <details className="rb-details rb-details-block border-b border-[var(--border-strong)]">
            <summary className="cursor-pointer pb-5 text-sm font-bold">
              <h2 id="spec-table-heading">Published specifications &amp; provenance</h2>
              <span className="ml-auto font-normal text-[var(--ink-muted)]">{publishedSpecCount}/{SPEC_ORDER.length}</span>
            </summary>
            <div className={styles.provenance}>
              <table className="w-full border-collapse text-left text-sm">
                <thead className="max-md:sr-only">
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
                              <ConflictPopover openOnHover={false} entries={[conflictEntry]} compact />
                            )}
                          </div>
                          {spec.raw && (
                            <span className="mt-0.5 block text-[11px] text-[var(--ink-faint)]">
                              &ldquo;{spec.raw}&rdquo;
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
                          <span className="md:hidden">Confidence </span>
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

        {/* Price Table */}
        <section aria-labelledby="prices-heading" className="overflow-hidden rounded-2xl border border-[var(--border-strong)]">
          <div className="border-b border-[var(--border)] p-4 sm:px-6">
            <h2 id="prices-heading" className="scroll-mt-24 font-display text-2xl font-extrabold tracking-[-0.03em] text-[var(--ink)] sm:text-3xl">
              Retailer prices
            </h2>
            <p className="mt-1 text-xs text-[var(--ink-muted)]">
              Snapshot {formatDateUk(catalogue.generatedAt)}.{" "}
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
                <li key={`${p.retailerId}-${idx}`} className="flex flex-col gap-2 p-4">
                  <div className="flex items-start justify-between gap-3">
                    <div className="min-w-0">
                      <p className="font-semibold text-[var(--ink)]">{p.retailer}</p>
                      <p className="mt-1">
                        <OfferPrice p={p} />
                      </p>
                    </div>
                    <RetailerLink
                      offer={p}
                      className="inline-flex min-h-10 max-w-[45%] shrink-0 flex-wrap items-center justify-center gap-1 rounded-xl border border-[var(--border-strong)] bg-[var(--bg)] px-3 py-1.5 text-xs font-semibold text-[var(--ink)] hover:border-[var(--ink)]/40"
                    >
                      Open<span className="sr-only"> {p.retailer}</span>
                      <ExternalLink className="h-3 w-3" aria-hidden="true" />
                    </RetailerLink>
                  </div>
                  <dl className="flex flex-wrap items-center gap-x-3 gap-y-1 text-xs">
                    <div>
                      <dt className="sr-only">Stock</dt>
                      <dd className="mt-0.5">
                        <StockLabel inStock={p.inStock} />
                      </dd>
                    </div>
                    <div className="min-w-0">
                      <dt className="sr-only">Ships from</dt>
                      <dd className="mt-0.5">
                        <ShipsFromBadge shipsFrom={p.shipsFrom} />
                      </dd>
                    </div>
                    <div>
                      <dt className="sr-only">Checked</dt>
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

        <section aria-labelledby="similar-heading" className="space-y-5">
          <div className="flex flex-wrap items-baseline justify-between gap-3">
            <h2 id="similar-heading" className="font-display text-3xl font-extrabold tracking-tight sm:text-4xl">
              Similar rackets
            </h2>
            {similarIncludedAllStock && <p className="text-sm text-[var(--ink-muted)]">Includes non-UK stock</p>}
          </div>
          {similar.picks.length > 0 ? (
            <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
              {similar.picks.map((pick) => {
                const similarEntry = toCompareEntry({
                  ...pick.racket,
                  photo: imageManifest.byId.get(pick.racket.id) ?? null,
                });
                return (
                  <article key={pick.racket.id} className="grid min-w-0 grid-cols-[34%_1fr] items-center gap-4 sm:flex sm:flex-col sm:items-stretch">
                    <Link href={`/rackets/${pick.racket.id}`} prefetch={false} aria-label={`View ${pick.racket.brand} ${pick.racket.model}`}
                      className="grid place-items-center overflow-hidden rounded-2xl bg-[#e5f1ff]">
                      <SimilarRacketPhoto entry={similarEntry} />
                    </Link>
                    <div className="flex flex-1 flex-col items-start gap-2">
                      <div className="flex w-full flex-wrap items-center justify-between gap-2">
                        <RoleBadge role={pick.role} />
                        <FitDots fit={pick.fit} label={false} />
                      </div>
                      <h3 className="font-display text-lg leading-tight font-extrabold sm:text-2xl">
                        <Link href={`/rackets/${pick.racket.id}`} prefetch={false} className="hover:underline">
                          {pick.racket.brand} {pick.racket.model} {pick.racket.year}
                        </Link>
                      </h3>
                      <div className="font-bold">{formatPriceGbp(pick.bestPrice?.priceGbp)}</div>
                      <div className="mt-auto flex w-full items-center justify-between gap-2">
                        <Link href={`/compare?ids=${encodeURIComponent(`${racket.id},${pick.racket.id}`)}`} prefetch={false}
                          className="text-xs font-bold text-[var(--accent)] hover:underline">
                          Compare both →
                        </Link>
                        <CompareButton iconOnly entry={similarEntry} />
                      </div>
                    </div>
                  </article>
                );
              })}
            </div>
          ) : (
            <p className="text-sm text-[var(--ink-muted)]">Too few comparable rackets.</p>
          )}
        </section>

        <section aria-labelledby="switch-heading" className="space-y-4 rounded-2xl bg-[#091932] p-5 sm:p-8" data-testid="switch-section">
          <h2 id="switch-heading" className="font-display text-2xl font-extrabold text-white sm:text-3xl">Thinking of switching from this?</h2>
          <div className="flex flex-wrap gap-2">
            <Link
              href={`/upgrade?y=${encodeURIComponent(racket.id)}`}
              className="inline-flex rounded-xl bg-[var(--volt)] px-4 py-2 text-sm font-bold text-[var(--volt-ink)] hover:bg-[var(--volt-hover)]"
            >
              I have this →
            </Link>
            <Link
              href={`/upgrade?x=${encodeURIComponent(racket.id)}`}
              className="inline-flex rounded-xl border border-[var(--border-strong)] bg-[var(--bg-elevated)] px-4 py-2 text-sm font-semibold text-[var(--ink)]"
            >
              Thinking of buying this →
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
            <h2 id="related-guides-heading" className="font-display text-lg font-extrabold text-[var(--ink)]">
              Related UK guides
            </h2>
            <ul className="flex flex-wrap gap-2">
              {brandPage && (
                <li>
                  <Link
                    href={brandPage.path}
                    className="inline-block rounded-full border border-[var(--border-strong)] bg-[var(--bg-elevated)] px-3.5 py-1.5 text-xs font-semibold text-[var(--ink)] hover:border-[var(--ink)]/40"
                  >
                    All {racket.brand} rackets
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
