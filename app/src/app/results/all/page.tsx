import React from "react";
import type { Metadata } from "next";
import { pageMetadata } from "@/lib/site";
import { summaryOffers } from "@/lib/affiliate";
import {
  AXES,
  bestPrice,
  familyKey,
  rankAll,
  recommend,
  type Profile,
} from "@engine/engine";
import { evidencedChange, finderProfile } from "@/lib/resultEvidence";
import { feel } from "@engine/feel";
import { getCatalogue } from "@/lib/catalogue";
import { getImageManifest } from "@/lib/images";
import { photoSources } from "@/lib/photo";
import { getRacketConflictEntries } from "@/lib/format";
import { RankedListView, type RankedRow } from "@/components/RankedListView";

export const metadata: Metadata = pageMetadata({
  title: "Full Ranked List",
  description:
    "Complete deterministic ranking of every eligible UK padel racket matching your brief.",
  path: "/results/all", noindex: true,
});

const CHANGE_LABEL: Record<NonNullable<Profile["change"]>[number], string> = {
  more_power: "More power",
  more_control: "More control",
  softer: "Softer",
  lighter: "Lighter",
  cheaper: "Cheaper",
  more_grip: "More grip",
};

export default async function FullRankedResultsPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const sp = await searchParams;
  const qs = new URLSearchParams();
  for (const [k, v] of Object.entries(sp)) {
    if (typeof v === "string") qs.set(k, v);
    else if (Array.isArray(v) && v[0]) qs.set(k, v[0]);
  }

  const profile = finderProfile(qs);
  const catalogue = getCatalogue();
  const imageManifest = getImageManifest();
  const result = recommend(catalogue.rackets, profile);
  const allRanked = rankAll(catalogue.rackets, profile);

  const liked = profile.likedId
    ? catalogue.rackets.find((r) => r.id === profile.likedId) ?? null
    : null;
  const likedFeel = liked ? feel(liked) : null;
  const likedFam = liked ? familyKey(liked) : null;

  const shortlistRoleById = new Map(result.picks.map((p) => [p.racket.id, p.role]));

  // Rank before filtering. Project only the current page so a phone does not
  // download every product's image URLs, offers and evidence on every visit.
  const query = qs.get("q") ?? "";
  const words = query.toLowerCase().trim().split(/\s+/).filter(Boolean);
  const filtered = allRanked
    .map((entry, i) => ({ ...entry, rank: i + 1 }))
    .filter(({ racket: r }) => {
      const label = `${r.brand} ${r.model} ${r.year ?? ""}`.toLowerCase();
      return words.every((word) => label.includes(word));
    });
  const pageSize = 30;
  const totalPages = Math.max(1, Math.ceil(filtered.length / pageSize));
  const page = Math.min(totalPages, Math.max(1, Math.floor(Number(qs.get("page"))) || 1));
  const current = filtered.slice((page - 1) * pageSize, page * pageSize);
  const rows: RankedRow[] = current.map(({ racket, score, rank }) => {
    const f = feel(racket);
    const bp = bestPrice(racket);
    const d = AXES.reduce((a, k) => a + Math.abs(result.target[k] - f[k]), 0) / AXES.length;
    const fit = Math.max(
      1,
      (d <= 0.25 ? 5 : d <= 0.5 ? 4 : d <= 0.9 ? 3 : d <= 1.4 ? 2 : 1) -
        (f.confidence === "low" ? 1 : 0)
    );

    const changeChecks =
      liked && likedFeel && profile.change?.length
        ? profile.change.map((c) => ({
            label: CHANGE_LABEL[c],
            status: evidencedChange(c, racket, f, liked, likedFeel),
          }))
        : [];

    return {
      rank,
      id: racket.id,
      brand: racket.brand,
      model: racket.model,
      year: racket.year,
      shape: racket.specs.shape.value,
      balance: racket.specs.balance.value,
      weightMin: racket.specs.weightMin.value,
      weightMax: racket.specs.weightMax.value,
      touch: f.touch,
      confidence: f.confidence,
      photo: photoSources(imageManifest.byId.get(racket.id)),
      score,
      fit,
      shortlistRole: shortlistRoleById.get(racket.id) ?? null,
      sameFamilyAsLiked: Boolean(likedFam && familyKey(racket) === likedFam),
      changeChecks,
      conflicts: getRacketConflictEntries(racket),
      offers: summaryOffers(bp, racket.prices),
    };
  });

  return (
    <div className="court-mesh min-h-[calc(100dvh-4rem)]">
      <RankedListView
        profile={profile}
        rows={rows}
        query={query}
        page={page}
        totalPages={totalPages}
        count={filtered.length}
        likedLabel={
          liked ? `${liked.brand} ${liked.model}${liked.year ? ` (${liked.year})` : ""}` : null
        }
        generatedAt={catalogue.generatedAt}
      />
    </div>
  );
}
