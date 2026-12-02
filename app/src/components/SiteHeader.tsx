"use client";

import React, { useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { AnimatePresence, motion } from "motion/react";
import { Menu, Moon, Scale, Sun, X } from "lucide-react";
import { useTheme } from "./ThemeProvider";
import { useCompare } from "./CompareProvider";

export function BrandMark({ className = "h-8 w-8" }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 40 40"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className={className}
      aria-hidden="true"
    >
      <rect width="40" height="40" rx="11" className="fill-[#0A1628] dark:fill-[#14213B]" />
      <rect
        x="0.75"
        y="0.75"
        width="38.5"
        height="38.5"
        rx="10.25"
        stroke="currentColor"
        strokeOpacity="0.14"
        strokeWidth="1.5"
      />
      {/* Court baseline */}
      <path d="M8 29.5H32" stroke="#FFFFFF" strokeOpacity="0.24" strokeWidth="1.5" strokeLinecap="round" />
      {/* Sculpted teardrop padel racket head */}
      <path
        d="M19.5 8C13.8 8 10 12.1 10 17.4C10 21.6 12.6 24.8 16.4 26.2L17.2 31.8H21.8L22.6 26.2C26.4 24.8 29 21.6 29 17.4C29 12.1 25.2 8 19.5 8Z"
        stroke="#F4F7FB"
        strokeWidth="2.1"
        strokeLinejoin="round"
      />
      {/* Precision drilled holes */}
      <circle cx="16.5" cy="14.5" r="1.15" fill="#F4F7FB" fillOpacity="0.85" />
      <circle cx="22.5" cy="14.5" r="1.15" fill="#F4F7FB" fillOpacity="0.85" />
      <circle cx="19.5" cy="17.8" r="1.15" fill="#F4F7FB" fillOpacity="0.85" />
      <circle cx="16.5" cy="20.6" r="1.15" fill="#F4F7FB" fillOpacity="0.85" />
      <circle cx="22.5" cy="20.6" r="1.15" fill="#F4F7FB" fillOpacity="0.85" />
      {/* Signature volt padel ball accent */}
      <circle cx="29.5" cy="11.5" r="4.2" fill="#CCFF33" />
    </svg>
  );
}

const NAV_LINKS = [
  { href: "/find/upgrade", matchPrefix: "/find", label: "Finder" },
  { href: "/rackets", matchPrefix: "/rackets", label: "Browse" },
  { href: "/balls", matchPrefix: "/balls", label: "Balls" },
  { href: "/best", matchPrefix: "/best", label: "Guides" },
  { href: "/compare", matchPrefix: "/compare", label: "Compare" },
  { href: "/upgrade", matchPrefix: "/upgrade", label: "Upgrade check" },
  { href: "/how-we-rank", matchPrefix: "/how-we-rank", label: "How we rank" },
  { href: "/about", matchPrefix: "/about", label: "About" },
];

export function SiteHeader() {
  const pathname = usePathname();
  const { resolved, toggle } = useTheme();
  const { items } = useCompare();
  const [mobileOpen, setMobileOpen] = useState(false);

  const compareHref =
    items.length > 0
      ? `/compare?ids=${encodeURIComponent(items.map((i) => i.id).join(","))}`
      : "/compare";

  return (
    <header className="no-print sticky top-0 z-40 border-b border-[var(--border)] bg-[var(--bg-glass)] backdrop-blur-xl">
      <div className="mx-auto flex h-16 max-w-6xl items-center justify-between gap-4 px-4 sm:px-6">
        <Link
          href="/"
          className="group inline-flex items-center gap-2.5 rounded-xl focus-visible:outline-offset-4"
          onClick={() => setMobileOpen(false)}
        >
          <BrandMark className="h-9 w-9 transition-transform duration-200 group-hover:scale-105" />
          <div className="flex flex-col leading-none">
            <span className="font-display text-lg font-bold tracking-tight text-[var(--ink)]">
              RacketBrief
            </span>
            <span className="text-[10px] font-medium uppercase tracking-[0.14em] text-[var(--ink-muted)]">
              UK Padel Guide
            </span>
          </div>
        </Link>

        <nav aria-label="Primary" className="hidden md:flex items-center gap-1">
          {NAV_LINKS.map((item) => {
            const href = item.href === "/compare" ? compareHref : item.href;
            const active =
              pathname === item.href ||
              (item.matchPrefix && pathname.startsWith(item.matchPrefix));
            return (
              <Link
                key={item.href}
                href={href}
                className={`relative rounded-xl px-3.5 py-2 text-sm font-medium transition-colors ${
                  active
                    ? "text-[var(--ink)]"
                    : "text-[var(--ink-muted)] hover:text-[var(--ink)]"
                }`}
              >
                {active && (
                  <motion.span
                    layoutId="nav-active-pill"
                    transition={{ type: "spring", stiffness: 420, damping: 34 }}
                    className="absolute inset-0 -z-10 rounded-xl bg-[var(--bg-subtle)] border border-[var(--border)]"
                  />
                )}
                <span className="inline-flex items-center gap-1.5">
                  {item.label}
                  {item.href === "/compare" && items.length > 0 && (
                    <span className="inline-flex h-5 min-w-5 items-center justify-center rounded-full bg-[var(--volt)] px-1.5 font-mono-num text-[11px] font-bold text-[var(--volt-ink)]">
                      {items.length}
                    </span>
                  )}
                </span>
              </Link>
            );
          })}
        </nav>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={toggle}
            aria-label={resolved === "dark" ? "Switch to light theme" : "Switch to dark theme"}
            className="inline-flex h-10 w-10 items-center justify-center rounded-xl border border-[var(--border)] bg-[var(--bg-elevated)] text-[var(--ink)] transition hover:border-[var(--border-strong)] cursor-pointer"
          >
            {resolved === "dark" ? (
              <Sun className="h-4 w-4 text-[var(--volt)]" aria-hidden="true" />
            ) : (
              <Moon className="h-4 w-4 text-[var(--ink)]" aria-hidden="true" />
            )}
          </button>

          <Link
            href="/find/first"
            className="hidden sm:inline-flex items-center gap-1.5 rounded-xl bg-[var(--volt)] px-4 py-2 text-sm font-semibold text-[var(--volt-ink)] transition hover:bg-[var(--volt-hover)]"
          >
            Start quiz
          </Link>

          <button
            type="button"
            onClick={() => setMobileOpen((o) => !o)}
            aria-label={mobileOpen ? "Close menu" : "Open menu"}
            aria-expanded={mobileOpen}
            className="inline-flex md:hidden h-10 w-10 items-center justify-center rounded-xl border border-[var(--border)] bg-[var(--bg-elevated)] text-[var(--ink)] cursor-pointer"
          >
            {mobileOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
          </button>
        </div>
      </div>

      <AnimatePresence>
        {mobileOpen && (
          <motion.div
            initial={{ height: 0, opacity: 0 }}
            animate={{ height: "auto", opacity: 1 }}
            exit={{ height: 0, opacity: 0 }}
            transition={{ duration: 0.2 }}
            className="overflow-hidden border-t border-[var(--border)] bg-[var(--bg-elevated)] md:hidden"
          >
            <nav aria-label="Mobile navigation" className="flex flex-col gap-1 p-4">
              {NAV_LINKS.map((item) => {
                const href = item.href === "/compare" ? compareHref : item.href;
                const active =
                  pathname === item.href ||
                  (item.matchPrefix && pathname.startsWith(item.matchPrefix));
                return (
                  <Link
                    key={item.href}
                    href={href}
                    onClick={() => setMobileOpen(false)}
                    className={`flex items-center justify-between rounded-xl px-4 py-3 text-base font-medium ${
                      active
                        ? "bg-[var(--bg-subtle)] text-[var(--ink)]"
                        : "text-[var(--ink-muted)] hover:bg-[var(--bg-subtle)] hover:text-[var(--ink)]"
                    }`}
                  >
                    <span className="inline-flex items-center gap-2">
                      {item.href === "/compare" && <Scale className="h-4 w-4" aria-hidden="true" />}
                      {item.label}
                    </span>
                    {item.href === "/compare" && items.length > 0 && (
                      <span className="inline-flex h-6 min-w-6 items-center justify-center rounded-full bg-[var(--volt)] px-2 font-mono-num text-xs font-bold text-[var(--volt-ink)]">
                        {items.length}
                      </span>
                    )}
                  </Link>
                );
              })}
              <Link
                href="/disclosure"
                onClick={() => setMobileOpen(false)}
                className="rounded-xl px-4 py-3 text-base font-medium text-[var(--ink-muted)] hover:bg-[var(--bg-subtle)] hover:text-[var(--ink)]"
              >
                Disclosure &amp; privacy
              </Link>
            </nav>
          </motion.div>
        )}
      </AnimatePresence>
    </header>
  );
}
