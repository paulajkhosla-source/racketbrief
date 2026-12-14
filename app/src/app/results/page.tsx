import React from "react";
import type { Metadata } from "next";
import { pageMetadata } from "@/lib/site";
import { decodeProfile, rankAll, recommend } from "@engine/engine";
import { getCatalogue } from "@/lib/catalogue";
import { getPhotoForRacket } from "@/lib/images";
import { photoSources, type RacketPhotoSources } from "@/lib/photo";
import { ResultsView } from "@/components/ResultsView";

export const metadata: Metadata = pageMetadata({
  title: "Your Racket Recommendations",
  description:
    "Plain-English UK padel racket picks ranked transparently from published specs and dated retailer prices.",
  path: "/results", noindex: true,
});

export default async function ResultsPage({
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

  const profile = decodeProfile(qs);
  const catalogue = getCatalogue();
  const result = recommend(catalogue.rackets, profile);
  const rankedCount = rankAll(catalogue.rackets, profile).length;
  const likedRacket = profile.likedId
    ? catalogue.rackets.find((r) => r.id === profile.likedId) ?? null
    : null;

  const photosById: Record<string, RacketPhotoSources | null> = {};
  for (const p of result.picks) {
    photosById[p.racket.id] = photoSources(getPhotoForRacket(p.racket.id));
  }

  return (
    <div className="court-mesh min-h-[calc(100dvh-4rem)]">
      <ResultsView
        profile={profile}
        result={result}
        rankedCount={rankedCount}
        likedRacket={likedRacket}
        photosById={photosById}
        generatedAt={catalogue.generatedAt}
      />
    </div>
  );
}
