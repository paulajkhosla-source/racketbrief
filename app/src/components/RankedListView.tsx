"use client";

import { useState, useTransition } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { usePartnerHref } from "./partnerHref";
import {
  ArrowLeft,
  Check,
  ChevronLeft,
  ChevronRight,
  HelpCircle,
  Search,
  X,
} from "lucide-react";
import type { BalanceBand, FeelScores, PriceSnapshot, Shape } from "@engine/types";
import { encodeProfile, type Pick, type Profile } from "@engine/engine";
import {
  BALANCE_SHORT,
  formatDateUk,
  formatTouch,
  formatWeight,
  weightLabel,
  SHAPE_LABEL,
} from "@/lib/format";
import type { RacketPhotoSources } from "@/lib/photo";
import { RacketPhoto } from "./RacketPhoto";
import { SimilarRacketPhoto } from "./SimilarRacketPhoto";
import { FinderAudience } from "./FinderAudience";
import styles from "./RankedListView.module.css";
import { FitDots } from "./FitDots";
import { ConfidenceBadge, RoleBadge } from "./Badges";
import { ConflictPopover, type ConflictEntry } from "./ConflictPopover";
import { CompareButton } from "./CompareButton";
import { RacketPriceLinks, PriceDisclosure } from "./RetailerLink";

export interface RankedRow {
  rank: number;
  id: string;
  brand: string;
  model: string;
  year: number | null;
  shape: Shape | null;
  balance: BalanceBand | null;
  weightMin: number | null;
  weightMax: number | null;
  touch: FeelScores["touch"];
  confidence: FeelScores["confidence"];
  photo: RacketPhotoSources | null;
  score: number;
  fit: number;
  shortlistRole: Pick["role"] | null;
  sameFamilyAsLiked: boolean;
  changeChecks: { label: string; status: boolean | null }[];
  conflicts: ConflictEntry[];
  offers: PriceSnapshot[];
}

export function RankedListView({ profile, rows, query, page, totalPages, count, likedLabel, generatedAt }: {
  profile: Profile;
  rows: RankedRow[];
  query: string;
  page: number;
  totalPages: number;
  count: number;
  likedLabel: string | null;
  generatedAt: string;
}) {
  const router = useRouter();
  const partnerHref = usePartnerHref();
  const [pending, start] = useTransition();
  const [search, setSearch] = useState(query);
  const sharedDate = rows.every(({ offers }) => offers.every((o) => o.checked === generatedAt));

  function update(answers: Profile, text: string, nextPage = 1) {
    const params = new URLSearchParams(encodeProfile(answers));
    if (text) params.set("q", text);
    if (nextPage > 1) params.set("page", String(nextPage));
    start(() => router.replace(partnerHref(`/results/all?${params}`), { scroll: false }));
  }

  function filter(value: string) {
    setSearch(value);
    update(profile, value);
  }

  function paginate(n: number) {
    update(profile, search, n);
    const title = document.getElementById("ranked-heading");
    title?.focus({ preventScroll: true });
    title?.scrollIntoView({ block: "start", behavior: "instant" });
  }

  return (
    <div className={styles.wrap}>
      <div className={styles.nav}>
        <Link href={`/results?${encodeProfile(profile)}`} prefetch={false}>
          <ArrowLeft size={18} aria-hidden /> Shortlist
        </Link>
        <span>{sharedDate ? "Prices checked" : "Catalogue"} {formatDateUk(generatedAt)}</span>
      </div>
      <h1 id="ranked-heading" tabIndex={-1} aria-live="polite">{count} matching UK rackets</h1>
      {likedLabel && <p>Like <strong>{likedLabel}</strong></p>}
      <PriceDisclosure prices={rows.flatMap(({ offers }) => offers)} />

      <div className={styles.toolbar}>
        <label>
          <Search size={18} aria-hidden />
          <input type="search" value={search} onChange={(e) => filter(e.target.value)}
            placeholder="Brand, model or year" aria-label="Filter ranked rackets by brand or model" />
        </label>
        <FinderAudience profile={profile} onChange={(answers) => update(answers, search)} />
        <details className="rb-details">
          <summary>How we rank</summary>
          <p>Highest score first. The full list can include several models from one brand or family.
            Filtering keeps each model’s original rank. <Link href="/how-we-rank" className="underline">Ranking rules</Link>
          </p>
        </details>
      </div>

      <div className={styles.grid} aria-busy={pending}>
        {rows.map((row, i) => (
          <article key={row.id} className={styles.card}>
            <div className={styles.product}>
              <div className={styles.stage}>
                {i === 0 ? (
                  <div className={styles.photo}>
                    <RacketPhoto {...row} variant="compare" bare priority />
                  </div>
                ) : <SimilarRacketPhoto entry={row} variant="compare" className={styles.photo} />}
                <span data-pick={!!row.shortlistRole}>#{row.rank}</span>
                <CompareButton entry={{ id: row.id, brand: row.brand, model: row.model, year: row.year, photo: row.photo }} iconOnly />
              </div>
              <p>{row.brand}{row.year && ` · ${row.year}`}</p>
              <h2><Link href={`/rackets/${row.id}`} prefetch={false}>{row.model}</Link></h2>
            </div>

            <div className={styles.info}>
              <FitDots fit={row.fit} />
              <div className={styles.offers}><RacketPriceLinks offers={row.offers} showDate={!sharedDate} /></div>
              {row.shortlistRole && <RoleBadge role={row.shortlistRole} />}
              {row.sameFamilyAsLiked && <span>Same model family</span>}
              <ConflictPopover entries={row.conflicts} compact openOnHover={false} />
              {row.changeChecks.map(({ label, status }) => {
                const Icon = status === null ? HelpCircle : status ? Check : X;
                return (
                  <span key={label} data-met={status}>
                    <Icon size={16} aria-hidden />
                    <span className="sr-only">{status === null ? "Unknown" : status ? "Meets" : "Misses"}</span>
                    {label}
                  </span>
                );
              })}
            </div>

            <details className="rb-details rb-details-block">
              <summary>Score &amp; specs</summary>
              <ConfidenceBadge confidence={row.confidence} />
              <dl>
                <div><dt>Score</dt><dd>{row.score.toFixed(1)}</dd></div>
                {row.shape && <div><dt>Shape</dt><dd>{SHAPE_LABEL[row.shape]}</dd></div>}
                {row.balance && <div><dt>Balance</dt><dd>{BALANCE_SHORT[row.balance]}</dd></div>}
                {(row.weightMin != null || row.weightMax != null) && (
                  <div><dt>{weightLabel(row.weightMin, row.weightMax)}</dt><dd>{formatWeight(row.weightMin, row.weightMax)}</dd></div>
                )}
                {row.touch && <div><dt>Touch estimate</dt><dd>{formatTouch(row.touch)}</dd></div>}
              </dl>
            </details>
          </article>
        ))}
      </div>
      {!rows.length && <p className="py-4">No matching rackets found.</p>}

      {totalPages > 1 && (
        <nav aria-label="Ranked list pagination" className={styles.nav}>
          <button type="button" disabled={pending || page <= 1} onClick={() => paginate(page - 1)}>
            <ChevronLeft size={16} aria-hidden /> Previous
          </button>
          <span>Page {page} of {totalPages}</span>
          <button type="button" disabled={pending || page >= totalPages} onClick={() => paginate(page + 1)}>
            Next <ChevronRight size={16} aria-hidden />
          </button>
        </nav>
      )}
    </div>
  );
}
