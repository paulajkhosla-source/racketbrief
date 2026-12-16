import Link from "next/link";
import { ArrowUpRight } from "lucide-react";
import type { LandingPage } from "@/lib/landing";
import { getGuidePages } from "@/lib/seo";
import { buildItemListJsonLd, racketName } from "@/lib/jsonld";
import { absUrl } from "@/lib/site";
import { formatDateUk, formatPriceGbp } from "@/lib/format";
import { RankedGrid } from "@/app/(site)/brands/[slug]/RankedGrid";
import type { Crumb } from "./Breadcrumbs";
import { GuideBand } from "./GuideBand";
import { GuideIllustration } from "./GuideIllustration";
import { JsonLd } from "./JsonLd";
import { LandingRacketRow, rankedSelection } from "./LandingRacketRow";
import { PriceDisclosure } from "./RetailerLink";

export function LandingView({ page, crumbs, generatedAt }: { page: LandingPage; crumbs: Crumb[]; generatedAt: string }) {
  const { featured, offers, more } = rankedSelection(page);
  const checked = formatDateUk(generatedAt);
  const related = getGuidePages()
    .filter((p) => p.slug !== page.slug && (p.group === page.group || p.kind === "budget"))
    .slice(0, 8);

  return (
    <div className="bg-[var(--bg-elevated)] pb-12">
      <PriceDisclosure prices={offers} className="mx-auto max-w-[77.5rem] px-5 py-3 text-sm" />
      <GuideBand crumbs={crumbs} checked={checked} art={<GuideIllustration page={page} />}
        title={<>{page.h1.replace(/ \(UK\)$/, "")}{page.h1.endsWith("(UK)") && <span className="sr-only"> (UK)</span>}</>}>
        <span>{page.total} in UK stock</span>
        <strong className="text-[var(--volt)]">{formatPriceGbp(page.priceFrom)} – {formatPriceGbp(page.priceTo)}</strong>
      </GuideBand>
      <div className="mx-auto max-w-[77.5rem] px-5">
        <RankedGrid
          basis={
            <div className="max-w-2xl space-y-3 pb-3 text-sm leading-relaxed text-[var(--ink-muted)]">
              {page.intro.map((p) => <p key={p}>{p}</p>)}
              <p>{page.basis}</p>
              <p>
                <Link className="rb-link" href="/how-we-rank">Scoring rules</Link>{" · "}
                <Link className="rb-link" href="/disclosure">Disclosure</Link>
              </p>
            </div>
          }
          cards={featured.map((item, index) => ({
            id: item.racket.id,
            price: item.price,
            content: <LandingRacketRow item={item} index={index} checked={checked} guide />,
          }))}
        />
        {more.length > 0 && (
          <details className="rb-details rb-details-block mt-8 border-y border-[var(--border-strong)]">
            <summary className="cursor-pointer py-5 font-display text-xl font-extrabold">Next {more.length} in the ranking</summary>
            <ul className="grid gap-x-8 pb-4 sm:grid-cols-2">
              {more.map(({ racket, price }, i) => (
                <li key={racket.id}>
                  <Link href={`/rackets/${racket.id}`} prefetch={false} className="flex items-baseline gap-3 py-3 text-sm hover:underline">
                    <span className="text-[var(--ink-muted)]">#{featured.length + i + 1}</span>
                    {racketName(racket)}
                    <strong className="ml-auto">{formatPriceGbp(price)}</strong>
                  </Link>
                </li>
              ))}
            </ul>
            {page.total > featured.length + more.length && (
              <p className="pb-4 text-sm text-[var(--ink-muted)]">
                {page.total - featured.length - more.length} more in the full catalogue.
              </p>
            )}
          </details>
        )}
        <div className="mt-8 flex flex-wrap items-center gap-x-6 gap-y-3 text-sm font-bold">
          <Link href={page.seeAllHref} className="inline-flex items-center gap-2 rounded-full bg-[var(--volt)] px-5 py-3 text-[var(--volt-ink)] hover:bg-[var(--volt-hover)]">
            Browse catalogue <ArrowUpRight size={18} aria-hidden="true" />
          </Link>
          <Link href={page.kind === "level" && featured[0]?.racket.specs.level.value === "beginner" ? "/find/first" : "/find/upgrade"}
            className="rb-link py-3">Get a personal shortlist</Link>
        </div>
        <details className="rb-details mt-4">
          <summary className="cursor-pointer py-3 text-sm font-semibold">More UK guides</summary>
          <ul className="flex flex-wrap gap-x-5 gap-y-1 text-sm">
            {related.map((p) => (
              <li key={p.path}><Link href={p.path} prefetch={false} className="rb-link inline-block py-3">{p.navLabel}</Link></li>
            ))}
            <li><Link href="/best" className="rb-link inline-block py-3">All guides</Link></li>
          </ul>
        </details>
        <JsonLd data={buildItemListJsonLd(
          page.h1,
          featured.map(({ racket }) => ({ name: racketName(racket), path: `/rackets/${racket.id}` })),
          absUrl,
        )} />
      </div>
    </div>
  );
}
