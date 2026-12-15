import type { Metadata } from "next";
import { pageMetadata } from "@/lib/site";
import { feel, rankAll, recommend, type Pick as EnginePick } from "@engine/engine";
import type { Racket, Sourced } from "@engine/types";
import { getCatalogue } from "@/lib/catalogue";
import { getPhotoForRacket } from "@/lib/images";
import { photoSources } from "@/lib/photo";
import { summaryOffers, sortPricesForDisplay } from "@/lib/affiliate";
import { getRacketConflictEntries } from "@/lib/format";
import { evidencedNotes, evidencedScores, finderProfile } from "@/lib/resultEvidence";
import { ResultsView, type ShortlistPick } from "@/components/ResultsView";

export const metadata: Metadata = pageMetadata({
  title: "Your Racket Recommendations",
  description:
    "Plain-English UK padel racket picks ranked transparently from published specs and dated retailer prices.",
  path: "/results", noindex: true,
});

function evidence<T>({ value, source, url, confidence }: Sourced<T>) {
  return { value, source, url, confidence };
}

// Send only the fields the shortlist displays. The ranking, offer selection
// and any neutral values used for scoring stay on the server.
function presentPick(pick: EnginePick, liked?: Racket): ShortlistPick {
  const { racket, bestPrice, feel, fit, role } = pick;
  const { id, brand, model, year, specs, prices } = racket;
  const offers = summaryOffers(bestPrice, prices);
  return {
    entry: { id, brand, model, year, photo: photoSources(getPhotoForRacket(id)) },
    fit, role, ...evidencedNotes(pick, liked),
    scores: evidencedScores(racket, feel),
    confidence: feel.confidence,
    touch: feel.touch,
    specs: {
      shape: evidence(specs.shape),
      balance: evidence(specs.balance),
      weightMin: evidence(specs.weightMin),
      weightMax: evidence(specs.weightMax),
      face: evidence(specs.face),
      core: evidence(specs.core),
      surface: evidence(specs.surface),
    },
    carbonK: specs.carbonK.value,
    conflicts: getRacketConflictEntries(racket),
    offers,
    otherPrices: sortPricesForDisplay(prices.filter((p) => p.priceGbp != null && !offers.includes(p))),
  };
}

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

  const profile = finderProfile(qs);
  const { rackets, generatedAt } = getCatalogue();
  const { picks, ...result } = recommend(rackets, profile);
  const liked = profile.likedId ? rackets.find((r) => r.id === profile.likedId) : undefined;

  const baseline = profile.path === "like" ? liked : undefined;
  const target = baseline ? evidencedScores(baseline, result.target) : result.target;
  return (
    <ResultsView
      profile={profile}
      result={{ ...result, target, picks: picks.map((pick) => presentPick(pick, baseline)) }}
      rankedCount={rankAll(rackets, profile).length}
      liked={liked ? {
        id: liked.id, label: `${liked.brand} ${liked.model}${liked.year ? ` (${liked.year})` : ""}`, scores: evidencedScores(liked, feel(liked)),
      } : null}
      generatedAt={generatedAt}
    />
  );
}
