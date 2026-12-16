import React from "react";
import type { Metadata } from "next";
import { pageMetadata } from "@/lib/site";
import { formatDateUk } from "@/lib/format";
import { getCatalogue, getSlimCatalogue } from "@/lib/catalogue";
import { toPickerRacket } from "@/lib/slim";
import { CompareView } from "@/components/CompareView";

export const metadata: Metadata = pageMetadata({
  title: "Compare Padel Rackets",
  description:
    "Compare up to 4 UK padel rackets side by side with full spec provenance, conflicts, feel scores and dated prices.",
  path: "/compare",
});

export default async function ComparePage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const sp = await searchParams;
  const rawIds = typeof sp.ids === "string" ? sp.ids : Array.isArray(sp.ids) ? sp.ids.join(",") : "";
  const catalogue = getCatalogue();
  const byId = new Map(catalogue.rackets.map((r) => [r.id, r]));
  const ids = [...new Set(rawIds.split(",").map((id) => id.trim()))]
    .filter((id) => byId.has(id))
    .slice(0, 4);

  // Only the interactive picker needs catalogue data. Full records stay on the server.
  const candidates = ids.length < 4
    ? getSlimCatalogue().items.filter((r) => !ids.includes(r.id)).map(toPickerRacket)
    : [];

  return (
    <CompareView
      rackets={ids.map((id) => byId.get(id)!)}
      slimItems={candidates}
      checked={formatDateUk(catalogue.generatedAt)}
    />
  );
}
