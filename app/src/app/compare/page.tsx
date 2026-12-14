import React from "react";
import type { Metadata } from "next";
import { pageMetadata } from "@/lib/site";
import { feel, feelWord, type FeelWord } from "@engine/feel";
import { getCatalogue, getSlimCatalogue } from "@/lib/catalogue";
import { toPickerRacket } from "@/lib/slim";
import { getImageManifest } from "@/lib/images";
import { CompareView, type CompareRacketBundle } from "@/components/CompareView";

export const metadata: Metadata = pageMetadata({
  title: "Compare Padel Rackets",
  description:
    "Compare up to 4 UK padel rackets side by side with full spec provenance, conflicts, feel scores and dated prices.",
  path: "/compare",
});

const FEEL_WORD_KEYS: FeelWord[] = ["connection", "bite", "plush", "easy_power"];

export default async function ComparePage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const sp = await searchParams;
  const rawIds = typeof sp.ids === "string" ? sp.ids : Array.isArray(sp.ids) ? sp.ids.join(",") : "";
  const ids = rawIds
    .split(",")
    .map((s) => s.trim())
    .filter(Boolean)
    .slice(0, 4);

  const catalogue = getCatalogue();
  const imageManifest = getImageManifest();

  const bundles: CompareRacketBundle[] = [];
  for (const id of ids) {
    const r = catalogue.rackets.find((item) => item.id === id);
    if (!r) continue;
    const f = feel(r);
    const words = {} as Record<FeelWord, number | null>;
    for (const w of FEEL_WORD_KEYS) words[w] = feelWord(r, w);
    bundles.push({
      racket: r,
      feel: f,
      feelWords: words,
      photo: imageManifest.byId.get(r.id) ?? null,
    });
  }

  // Removing a racket navigates back here, so a full comparison needs no picker data.
  const candidates = bundles.length < 4
    ? getSlimCatalogue().items.filter((r) => !ids.includes(r.id)).map(toPickerRacket)
    : [];

  return (
    <div className="court-mesh min-h-[calc(100dvh-4rem)]">
      <CompareView bundles={bundles} slimItems={candidates} />
    </div>
  );
}
