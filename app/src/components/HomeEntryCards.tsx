import React from "react";
import Link from "next/link";
import { ArrowRight, Compass, HeartHandshake, Sparkles } from "lucide-react";

const ENTRY_PATHS = [
  {
    href: "/find/first",
    meta: "Beginners · 4 taps",
    title: "Buying my first racket",
    subhead: "No jargon. Budget, comfort, done.",
    icon: Sparkles,
  },
  {
    href: "/find/upgrade",
    meta: "Improvers · 6 taps",
    title: "Ready to upgrade",
    subhead: "Tell us what your racket gets wrong.",
    icon: Compass,
  },
  {
    href: "/find/like",
    meta: "Club players · search",
    title: "Like my racket",
    subhead: "Start from a racket you love, then tweak it.",
    icon: HeartHandshake,
  },
] as const;

/** Server-rendered; the staggered fade-up is pure CSS and switches off under reduced motion. */
export function HomeEntryCards() {
  return (
    <div className="grid gap-4 md:grid-cols-3 sm:gap-5">
      {ENTRY_PATHS.map((card, idx) => {
        const Icon = card.icon;
        return (
          <div key={card.href} className={`rb-reveal rb-reveal-${idx + 1} h-full`}>
            <Link
              href={card.href}
              prefetch={false}
              className="group relative flex h-full min-h-[9rem] flex-col justify-between overflow-hidden rounded-3xl rb-card rb-card-glow p-4 hover:-translate-y-1 active:scale-[0.99] sm:min-h-[13rem] sm:p-5 lg:p-7"
            >
              <span
                aria-hidden="true"
                className="pointer-events-none absolute -right-10 -top-10 h-36 w-36 rounded-full bg-[var(--volt)]/0 blur-2xl transition-colors duration-300 group-hover:bg-[var(--volt)]/25"
              />
              <div className="relative flex items-center justify-between gap-3">
                <span className="inline-flex size-9 sm:size-11 items-center justify-center rounded-2xl bg-[var(--bg-subtle)] text-[var(--ink)] transition-colors duration-200 group-hover:bg-[var(--volt)] group-hover:text-[var(--volt-ink)]">
                  <Icon className="h-5 w-5" aria-hidden="true" />
                </span>
                <span className="text-[11px] font-bold uppercase tracking-[0.14em] text-[var(--ink-faint)]">
                  {card.meta}
                </span>
              </div>

              <div className="relative mt-3 sm:mt-7">
                <h3 className="font-display text-xl font-extrabold leading-tight tracking-[-0.03em] text-[var(--ink)] sm:text-2xl lg:text-[1.75rem]">
                  {card.title}
                </h3>
                <div className="mt-1 flex items-center justify-between gap-4">
                  <p className="text-sm leading-relaxed text-[var(--ink-muted)]">{card.subhead}</p>
                  <span className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-full border border-[var(--border-strong)] text-[var(--ink)] transition duration-200 group-hover:translate-x-0.5 group-hover:border-transparent group-hover:bg-[var(--ink)] group-hover:text-[var(--bg)]">
                    <ArrowRight className="h-4 w-4" aria-hidden="true" />
                  </span>
                </div>
              </div>
            </Link>
          </div>
        );
      })}
    </div>
  );
}
