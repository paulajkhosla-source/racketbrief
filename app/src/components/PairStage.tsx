import { Fragment } from "react";
import Link from "next/link";
import { ArrowRight, ArrowUpRight, CalendarDays } from "lucide-react";
import type { Racket } from "@engine/types";
import { bestPrice } from "@engine/engine";
import { formatDateUk, formatPriceGbp } from "@/lib/format";
import { getImageManifest } from "@/lib/images";
import { toCompareEntry } from "@/lib/compareEntry";
import { Breadcrumbs, type Crumb } from "./Breadcrumbs";
import { RacketPhoto } from "./RacketPhoto";
import styles from "./Comparison.module.css";

// Preserve the full ordered names in the heading and structured breadcrumbs.
// Only the two links and their photo sources cross the client boundary.
export function PairStage({ pair, checked, crumbs, upgrade = false }: {
  pair: [Racket, Racket];
  checked: string;
  crumbs: Crumb[];
  upgrade?: boolean;
}) {
  const manifest = getImageManifest();
  return (
    <div className={styles.stage}>
      <div className={styles.wrap}>
        <div className={styles.timeline}>
          <Breadcrumbs crumbs={crumbs} />
          <span className="inline-flex items-center gap-1.5">
            <CalendarDays size={14} aria-hidden /> UK stock · {checked}
          </span>
        </div>
        <section aria-label="The two rackets">
          <h1 className={styles.lineup}>
            {pair.map((racket, i) => {
              const entry = toCompareEntry({ ...racket, photo: manifest.byId.get(racket.id) ?? null });
              return (
                <Fragment key={racket.id}>
                  {i === 1 && <span className={styles.vs}>{upgrade ? <> <ArrowRight aria-hidden /> </> : " vs "}</span>}
                  <Link href={`/rackets/${entry.id}`} prefetch={false}>
                    <span aria-hidden className={styles.frame}>
                      <RacketPhoto {...entry} bare variant="compare" priority={i === 0} />
                    </span>
                    {upgrade && <span className={styles.tag}>{i === 0 ? "Have the " : "Thinking of the "}</span>}
                    <span className={styles.brand}>{entry.brand} </span>
                    {entry.model}{entry.year && <> <span className={styles.year}>{entry.year}</span></>}{upgrade && "?"}
                    <ArrowUpRight aria-hidden className={styles.arrow} />
                  </Link>
                </Fragment>
              );
            })}
          </h1>
          <div className={styles.prices}>
            {pair.map((racket) => {
              const offer = bestPrice(racket);
              const date = formatDateUk(offer?.checked);
              return (
                <div key={racket.id}>
                  {offer ? (
                    <>
                      <strong>{formatPriceGbp(offer.priceGbp)}</strong>
                      <span>{offer.retailer}{date !== checked && ` · ${date}`}</span>
                    </>
                  ) : <span>No UK stock listed</span>}
                </div>
              );
            })}
          </div>
        </section>
      </div>
    </div>
  );
}
