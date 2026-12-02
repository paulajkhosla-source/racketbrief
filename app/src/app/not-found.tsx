import React from "react";
import Link from "next/link";

export default function NotFound() {
  return (
    <div className="court-mesh flex min-h-[calc(100dvh-16rem)] items-center justify-center px-4 py-16">
      <div className="max-w-md rounded-3xl rb-card p-8 text-center space-y-4">
        <p className="font-mono-num text-xs font-bold uppercase tracking-[0.16em] text-[var(--accent)]">
          404 · Out of court
        </p>
        <h1 className="font-display text-3xl font-extrabold text-[var(--ink)]">
          We couldn&apos;t find that page
        </h1>
        <p className="text-sm text-[var(--ink-muted)]">
          That racket may have moved out of the current snapshot, or the link might have a typo.
        </p>
        <div className="flex flex-wrap items-center justify-center gap-3 pt-2">
          <Link
            href="/"
            className="rounded-xl bg-[var(--volt)] px-5 py-2.5 text-sm font-bold text-[var(--volt-ink)] hover:bg-[var(--volt-hover)]"
          >
            Back to home
          </Link>
          <Link
            href="/rackets"
            className="rounded-xl border border-[var(--border-strong)] bg-[var(--bg-elevated)] px-5 py-2.5 text-sm font-semibold text-[var(--ink)]"
          >
            Browse rackets
          </Link>
        </div>
      </div>
    </div>
  );
}
