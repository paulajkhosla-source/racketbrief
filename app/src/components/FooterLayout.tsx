"use client";

import type { ReactNode } from "react";
import { usePathname } from "next/navigation";
import { hasWideLayout } from "./SiteHeader";
import styles from "./FooterLayout.module.css";

type Props = {
  identity: ReactNode;
  sources: ReactNode;
  run: ReactNode;
  exclusions: ReactNode;
  privacy: ReactNode;
  children: ReactNode;
};

// Keep the catalogue on the server and limit the compact footer to the three
// routes using the wider layout. All links stay available without scripting.
export function FooterLayout({ identity, sources, run, exclusions, privacy, children }: Props) {
  const compact = hasWideLayout(usePathname());
  return (
    <footer className={compact ? `no-print ${styles.footer}` : "no-print mt-20 border-t border-[var(--border)] bg-[var(--bg-elevated)]"}>
      <div className={compact ? styles.wrap : "mx-auto max-w-6xl px-4 py-12 sm:px-6"}>
        <div className="grid gap-x-6 gap-y-8 sm:grid-cols-2 lg:grid-cols-12">
          <div className="space-y-4 sm:col-span-2 lg:col-span-6">
            {identity}
            {!compact && sources}
            {run}
            <p className="max-w-[65ch] text-sm leading-relaxed text-[var(--ink-muted)]">
              {exclusions} {!compact && privacy}
            </p>
            {compact && (
              <details className="rb-details max-w-md space-y-3 text-sm text-[var(--ink-muted)]">
                <summary className="cursor-pointer py-2 font-semibold text-white">Data and privacy</summary>
                {sources}
                <p>{privacy}</p>
              </details>
            )}
          </div>
          {children}
        </div>
      </div>
    </footer>
  );
}
