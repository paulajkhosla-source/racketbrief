import Link from "next/link";
import { ChevronDown, ExternalLink, X } from "lucide-react";
import type { Racket } from "@engine/types";
import { AXES, bestPrice } from "@engine/engine";
import { FEEL_WORDS, feel, feelWord, type FeelWord } from "@engine/feel";
import { sortPricesForDisplay } from "@/lib/affiliate";
import type { PickerRacket } from "@/lib/slim";
import {
  AUDIENCE_LABEL,
  AXIS_LABEL,
  formatDateUk,
  formatPriceGbp,
  formatTouch,
  SPEC_LABELS,
} from "@/lib/format";
import { getImageManifest } from "@/lib/images";
import { formatImageCredit } from "@/lib/photo";
import { supportsAxis } from "@/lib/supportedAxes";
import { toCompareEntry } from "@/lib/compareEntry";
import { RacketPhoto } from "./RacketPhoto";
import { ComparePicker } from "./ComparePicker";
import { PublishedValue, ScaleValue } from "./ComparisonCells";
import { ShipsFromBadge } from "./Badges";
import { RetailerLink, PriceDisclosure } from "./RetailerLink";
import styles from "./Comparison.module.css";

const SPEC_ORDER: (keyof Racket["specs"])[] = [
  "shape", "balance", "weightMin", "weightMax", "face", "carbonK", "core", "surface",
  "level", "thicknessMm", "statedFeel", "adjustableWeight",
];

function differs(values: unknown[]) {
  return new Set(values.filter((v) => v != null)).size > 1;
}

export function CompareView({ rackets, slimItems, checked }: {
  rackets: Racket[];
  slimItems: PickerRacket[];
  checked: string;
}) {
  const manifest = getImageManifest();
  const ids = rackets.map((r) => r.id);
  const scores = rackets.map(feel);
  const prices = rackets.map((r) => sortPricesForDisplay(r.prices.filter((p) => p.priceGbp != null)));

  return (
    <div className={styles.page}>
      <div className={styles.browser}>
        <div className={styles.title}>
          <h1>Compare padel rackets</h1>
          <span>UK stock · {checked}</span>
        </div>
        <PriceDisclosure prices={prices.flat()} className="mb-4 text-sm text-[var(--ink-muted)]" />
        <ComparePicker key={ids.join(",")} ids={ids} items={slimItems} />
        {ids.length === 0 ? (
          <Link href="/rackets" className="rb-link inline-block font-semibold">Browse the full catalogue</Link>
        ) : (
          <>
            <div className={styles.scroll} role="region" tabIndex={0} aria-label="Side-by-side racket comparison">
              <table className={styles.table} style={{ minWidth: `${6 + ids.length * 7.25}rem` }}>
                <caption className="sr-only">UK rackets, estimated feel, published specifications and prices</caption>
                <thead>
                  <tr>
                    <th scope="col">Racket</th>
                    {rackets.map((r) => {
                      const remaining = ids.filter((id) => id !== r.id);
                      const offer = bestPrice(r);
                      return (
                        <th key={r.id} scope="col">
                          <Link
                            className={styles.remove}
                            href={remaining.length ? `/compare?ids=${encodeURIComponent(remaining.join(","))}` : "/compare"}
                            prefetch={false}
                            aria-label={`Remove ${r.brand} ${r.model} ${r.year ?? ""}`}
                          >
                            <X size={16} aria-hidden />
                          </Link>
                          <Link className={styles.model} href={`/rackets/${r.id}`} prefetch={false}>
                            <span>{r.brand} {r.year}</span>{r.model}
                          </Link>
                          <span className="block font-bold text-[var(--emerald)]">
                            {offer ? formatPriceGbp(offer.priceGbp) : "No UK stock"}
                          </span>
                        </th>
                      );
                    })}
                  </tr>
                </thead>
                <tbody>
                  <tr>
                    <th scope="row">Frame</th>
                    {rackets.map((r, i) => {
                      const photo = manifest.byId.get(r.id) ?? null;
                      const entry = toCompareEntry({ ...r, photo });
                      return (
                        <td key={r.id}>
                          <Link href={`/rackets/${r.id}`} prefetch={false} className={styles.photo}>
                            <RacketPhoto {...entry} bare variant="compare" priority={i === 0} />
                          </Link>
                          {photo && (
                            <div className="mt-2 text-[11px] text-[var(--ink-muted)]">
                              {photo.page ? (
                                <a href={photo.page} target="_blank" rel="noopener noreferrer" className="underline">
                                  {formatImageCredit(photo.credit)}
                                </a>
                              ) : formatImageCredit(photo.credit)}
                            </div>
                          )}
                        </td>
                      );
                    })}
                  </tr>
                  <tr>
                    <th scope="row">Feel profile <span className="block text-xs font-normal">Estimate</span></th>
                    {rackets.map((r, i) => {
                      const f = scores[i];
                      return (
                        <td key={r.id}>
                          <details className={styles.source}>
                            <summary>
                              <span className="capitalize">{f.confidence}</span> confidence<ChevronDown size={14} aria-hidden />
                            </summary>
                            <div>
                              {6 - f.missing.length} of 6 key specs published.
                              {" "}Core hardness also affects confidence.{" "}
                              <Link href="/how-we-rank">Scoring rules</Link>
                            </div>
                          </details>
                        </td>
                      );
                    })}
                  </tr>
                  {AXES.map((axis) => {
                    const values = rackets.map((r, i) => supportsAxis(axis, r.specs) ? scores[i][axis] : null);
                    return (
                      <tr key={axis} data-different={differs(values)}>
                        <th scope="row" title={AXIS_LABEL[axis]}>{axis === "manoeuvrability" ? "Handling" : AXIS_LABEL[axis]}</th>
                        {rackets.map((r, i) => <td key={r.id}><ScaleValue score={values[i]} /></td>)}
                      </tr>
                    );
                  })}
                  <tr data-different={differs(scores.map((f) => f.touch))}>
                    <th scope="row">Touch</th>
                    {rackets.map((r, i) => <td key={r.id}>{formatTouch(scores[i].touch)}</td>)}
                  </tr>
                  {(Object.keys(FEEL_WORDS) as FeelWord[]).map((word) => {
                    const values = rackets.map((r) => feelWord(r, word));
                    const meta = FEEL_WORDS[word];
                    return (
                      <tr key={word} data-different={differs(values)}>
                        <th scope="row">
                          <details className={styles.source}>
                            <summary>{meta.label}<ChevronDown size={14} aria-hidden /></summary>
                            <div className="font-normal">{meta.plain} {meta.caveat}</div>
                          </details>
                        </th>
                        {rackets.map((r, i) => (
                          <td key={r.id}>{values[i] == null ? "—" : `${Math.round(values[i] * 100)}%`}</td>
                        ))}
                      </tr>
                    );
                  })}
                  <tr data-different={differs(rackets.map((r) => r.audience))}>
                    <th scope="row">Audience</th>
                    {rackets.map((r) => <td key={r.id}>{AUDIENCE_LABEL[r.audience]}</td>)}
                  </tr>
                  {SPEC_ORDER.map((spec) => (
                    <tr key={spec} data-different={differs(rackets.map((r) => r.specs[spec].value))}>
                      <th scope="row">{SPEC_LABELS[spec]}</th>
                      {rackets.map((r) => <td key={r.id}><PublishedValue spec={spec} specs={r.specs} /></td>)}
                    </tr>
                  ))}
                  <tr>
                    <th scope="row">UK prices</th>
                    {rackets.map((r, i) => (
                      <td key={r.id} className="align-top">
                        {prices[i].length ? (
                          <ul className={styles.offers}>
                            {prices[i].map((p, n) => (
                              <li key={n}>
                                <RetailerLink offer={p}>
                                  {p.retailer} <ExternalLink size={12} aria-hidden />
                                </RetailerLink>
                                <strong className="block">{formatPriceGbp(p.priceGbp)}</strong>
                                <div className="my-1 text-xs text-[var(--ink-muted)]">
                                  {p.inStock ? "In stock" : "Out of stock"} · {formatDateUk(p.checked)}
                                </div>
                                <ShipsFromBadge shipsFrom={p.shipsFrom} />
                              </li>
                            ))}
                          </ul>
                        ) : "No UK GBP price"}
                      </td>
                    ))}
                  </tr>
                </tbody>
              </table>
            </div>
            <p className={styles.note}>≠ marks a difference. Open a spec to see its sources. A dash means the evidence is missing.</p>
          </>
        )}
      </div>
    </div>
  );
}
