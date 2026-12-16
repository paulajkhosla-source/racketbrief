import Link from "next/link";
import { ChevronDown } from "lucide-react";
import { bestPrice } from "@engine/engine";
import { feel } from "@engine/feel";
import { summaryOffers } from "@/lib/affiliate";
import { toCompareEntry } from "@/lib/compareEntry";
import { formatDateUk, formatSpecValue, formatTouch, formatWeight, SHAPE_LABEL } from "@/lib/format";
import { getImageManifest } from "@/lib/images";
import { racketName } from "@/lib/jsonld";
import type { LandingPage } from "@/lib/landing";
import styles from "@/app/(site)/brands/[slug]/brand.module.css";
import { ConfidenceBadge } from "./Badges";
import { CompareButton } from "./CompareButton";
import { RacketPhoto } from "./RacketPhoto";
import { RacketPriceLinks } from "./RetailerLink";
import { SimilarRacketPhoto } from "./SimilarRacketPhoto";

const FEATURED = 15;
const MORE_MAX = 45;

/** Both landings use the same ranked data for cards, disclosure and ItemList. */
export function rankedSelection(page: LandingPage) {
  const manifest = getImageManifest();
  const featured = page.ranked.slice(0, FEATURED).map(({ racket, price }) => ({
    racket,
    price,
    entry: toCompareEntry({ ...racket, photo: manifest.byId.get(racket.id) ?? null }),
    offers: summaryOffers(bestPrice(racket), racket.prices),
  }));
  return {
    featured,
    offers: featured.flatMap((x) => x.offers),
    more: page.ranked.slice(FEATURED, FEATURED + MORE_MAX),
  };
}

type Pick = ReturnType<typeof rankedSelection>["featured"][number];

export function LandingRacketRow({ item, index, checked, guide = false }: {
  item: Pick;
  index: number;
  checked: string;
  guide?: boolean;
}) {
  const { racket, entry, offers } = item;
  const s = racket.specs;
  const f = feel(racket);
  const min = s.weightMin.value;
  const max = s.weightMax.value;
  const weight = min != null && max == null ? `From ${min}g`
    : max != null && min == null ? `Up to ${max}g` : formatWeight(min, max);
  const path = `/rackets/${racket.id}`;
  const name = racketName(racket);
  return (
    <>
      <div className={styles.product}>
        <div className={styles.photo}>
          {index === 0 ? <RacketPhoto {...entry} variant="card" bare priority={guide} /> : (
            <SimilarRacketPhoto entry={entry} className="absolute inset-0" />
          )}
          <span className={styles.rank} data-leader={index === 0}>#{index + 1}</span>
          <CompareButton entry={entry} iconOnly />
        </div>
        <div className={styles.meta}>
          {racket.year && <span>{racket.year}</span>}
          {s.shape.value && <span>{SHAPE_LABEL[s.shape.value]}</span>}
        </div>
        <h3>
          <Link href={path} prefetch={false} aria-label={guide ? `${name} – Full specs` : name}>
            {guide && `${racket.brand} `}{racket.model}
          </Link>
        </h3>
      </div>
      <div className={styles.offers}>
        <RacketPriceLinks offers={offers} showDate={offers.some((p) => formatDateUk(p.checked) !== checked)} />
      </div>
      <details className={styles.specs}>
        <summary>Specs<span className="sr-only"> for {name}</span> <ChevronDown size={14} aria-hidden="true" /></summary>
        <ConfidenceBadge confidence={f.confidence} />
        <dl>
          <div><dt>Weight</dt><dd>{weight}</dd></div>
          {(["balance", "face", "core", "statedFeel"] as const).map((key) => (
            <div key={key}>
              <dt>{key === "statedFeel" ? "Stated touch" : key}</dt>
              <dd>{formatSpecValue(key, s[key].value)}</dd>
            </div>
          ))}
          {guide && f.touch && <div><dt>Estimated touch</dt><dd>{formatTouch(f.touch)}</dd></div>}
        </dl>
        <Link href={path} className="rb-link" prefetch={false}>Full specs</Link>
      </details>
    </>
  );
}
