"use client";

import React from "react";
import Link from "next/link";
import { motion } from "motion/react";
import { ArrowRight, Compass, HeartHandshake, Sparkles } from "lucide-react";
import { TiltCard } from "./TiltCard";

const ENTRY_PATHS = [
  {
    href: "/find/first",
    eyebrow: "Beginners · 4 quick taps",
    title: "Buying my first racket",
    description:
      "Plain English, zero jargon. Tell us your budget, arm comfort, weight preference and how often you play.",
    cta: "Start beginner finder",
    icon: Sparkles,
    badge: "No jargon",
    accent: "from-[#C4F82A]/25 to-transparent dark:from-[#CCFF33]/18",
  },
  {
    href: "/find/upgrade",
    eyebrow: "Improvers · 6 quick taps",
    title: "Ready to upgrade",
    description:
      "Match your court side, level and what frustrates you now — whether balls fly long, feel heavy or lack punch.",
    cta: "Start upgrade finder",
    icon: Compass,
    badge: "Most popular",
    accent: "from-[#2563EB]/20 to-transparent dark:from-[#38BDF8]/18",
  },
  {
    href: "/find/like",
    eyebrow: "Club players · Search your frame",
    title: "Like my racket",
    description:
      "Pick the racket you already love, choose 1–2 traits to keep and what to tweak — softer, lighter, cheaper or more bite.",
    cta: "Find similar rackets",
    icon: HeartHandshake,
    badge: "Fuzzy search",
    accent: "from-[#10B981]/20 to-transparent dark:from-[#34D399]/18",
  },
];

export function HomeEntryCards() {
  return (
    <div className="grid gap-5 md:grid-cols-3">
      {ENTRY_PATHS.map((card, idx) => {
        const Icon = card.icon;
        return (
          <motion.div
            key={card.href}
            initial={{ opacity: 0, y: 18 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.45, delay: 0.08 + idx * 0.08, ease: [0.22, 1, 0.36, 1] }}
            className="h-full"
          >
            <TiltCard className="h-full">
              <Link
                href={card.href}
                className="group relative flex h-full flex-col justify-between overflow-hidden rounded-3xl rb-card rb-card-glow p-6 sm:p-7 active:scale-[0.99]"
              >
                {/* Top ambient tint */}
                <div
                  className={`pointer-events-none absolute inset-x-0 top-0 h-32 bg-gradient-to-b ${card.accent}`}
                  aria-hidden="true"
                />

                <div className="relative space-y-4">
                  <div className="flex items-center justify-between gap-3">
                    <span className="inline-flex h-11 w-11 items-center justify-center rounded-2xl border border-[var(--border-strong)] bg-[var(--bg-elevated)] text-[var(--ink)] shadow-sm transition-transform duration-200 group-hover:scale-105">
                      <Icon className="h-5 w-5" aria-hidden="true" />
                    </span>
                    <span className="rounded-full border border-[var(--border)] bg-[var(--bg-subtle)] px-2.5 py-1 text-[11px] font-semibold text-[var(--ink-muted)]">
                      {card.badge}
                    </span>
                  </div>

                  <div>
                    <p className="text-xs font-semibold uppercase tracking-[0.12em] text-[var(--accent)]">
                      {card.eyebrow}
                    </p>
                    <h2 className="mt-1.5 font-display text-2xl font-bold text-[var(--ink)]">
                      {card.title}
                    </h2>
                    <p className="mt-2.5 text-sm leading-relaxed text-[var(--ink-muted)]">
                      {card.description}
                    </p>
                  </div>
                </div>

                <div className="relative mt-7 flex items-center justify-between border-t border-[var(--border)] pt-4">
                  <span className="text-sm font-semibold text-[var(--ink)]">{card.cta}</span>
                  <span className="inline-flex h-9 w-9 items-center justify-center rounded-xl bg-[var(--volt)] text-[var(--volt-ink)] transition-transform duration-200 group-hover:translate-x-1">
                    <ArrowRight className="h-4 w-4" aria-hidden="true" />
                  </span>
                </div>
              </Link>
            </TiltCard>
          </motion.div>
        );
      })}
    </div>
  );
}
