import React, { Suspense } from "react";
import type { Metadata } from "next";
import { pageMetadata } from "@/lib/site";
import { getSlimCatalogue } from "@/lib/catalogue";
import { toCatalogueRacket } from "@/lib/slim";
import { CatalogueBrowser } from "@/components/CatalogueBrowser";

export const metadata: Metadata = pageMetadata({
  title: "Browse All UK Padel Rackets",
  description:
    "Search, filter and sort UK padel rackets by shape, balance, weight, face, core, touch and dated UK price.",
  path: "/rackets",
});

export default function RacketsPage() {
  const slim = getSlimCatalogue();

  return (
    <div className="court-mesh min-h-[calc(100dvh-4rem)]">
      <Suspense
        fallback={
          <div className="mx-auto max-w-6xl px-4 py-12 text-sm text-[var(--ink-muted)]">
            Loading catalogue…
          </div>
        }
      >
        <CatalogueBrowser
          items={slim.items.map(toCatalogueRacket)}
          brands={slim.brands}
          years={slim.years}
          generatedAt={slim.generatedAt}
          isSample={slim.isSample}
        />
      </Suspense>
    </div>
  );
}
