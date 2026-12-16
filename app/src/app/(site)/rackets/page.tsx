import { connection } from "next/server";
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

export default async function RacketsPage() {
  // Render the actual filtered grid in the first response, including shared URLs.
  await connection();
  const slim = getSlimCatalogue();
  return (
    <div className="min-h-[calc(100dvh-4rem)] bg-[var(--bg-elevated)]">
      <CatalogueBrowser
        items={slim.items.map(toCatalogueRacket)}
        brands={slim.brands}
        years={slim.years}
        generatedAt={slim.generatedAt}
        isSample={slim.isSample}
      />
    </div>
  );
}
