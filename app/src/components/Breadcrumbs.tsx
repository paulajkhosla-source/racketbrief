import React from "react";
import Link from "next/link";
import { ChevronRight } from "lucide-react";
import { JsonLd } from "./JsonLd";
import { buildBreadcrumbJsonLd } from "@/lib/jsonld";
import { absUrl } from "@/lib/site";

export interface Crumb {
  name: string;
  path: string;
}

/** Visible breadcrumb trail plus BreadcrumbList JSON-LD. The last crumb is the current page. */
export function Breadcrumbs({ crumbs }: { crumbs: Crumb[] }) {
  return (
    <>
      <nav aria-label="Breadcrumb" className="no-print">
        <ol className="flex flex-wrap items-center gap-1.5 text-xs font-medium text-[var(--ink-muted)]">
          {crumbs.map((c, i) => {
            const last = i === crumbs.length - 1;
            return (
              <li key={c.path} className="inline-flex items-center gap-1.5">
                {last ? (
                  <span aria-current="page" className="text-[var(--ink)]">
                    {c.name}
                  </span>
                ) : (
                  <Link href={c.path} prefetch={false} className="hover:text-[var(--ink)] hover:underline">
                    {c.name}
                  </Link>
                )}
                {!last && <ChevronRight className="h-3 w-3 text-[var(--ink-faint)]" aria-hidden="true" />}
              </li>
            );
          })}
        </ol>
      </nav>
      <JsonLd data={buildBreadcrumbJsonLd(crumbs, absUrl)} />
    </>
  );
}
