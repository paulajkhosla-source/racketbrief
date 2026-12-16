"use client";

import React, { useRef, useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { Menu, Moon, Sun, X } from "lucide-react";
import { useTheme } from "./ThemeProvider";
import { useCompare } from "./CompareProvider";
import type { ReactNode } from "react";
import { stripPartnerPrefix } from "./partnerHref";

export function BrandMark({ className = "h-8 w-8" }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 40 40"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className={className}
      aria-hidden="true"
    >
      <rect width="40" height="40" rx="8" className="fill-[#0A1628] dark:fill-[var(--bg-subtle)]" />
      <rect
        x="0.75"
        y="0.75"
        width="38.5"
        height="38.5"
        rx="7.25"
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

/** `partnership` is set only by the /7op layout and adds the club lockup. */
export function SiteHeader({ partnership = false, lockup }: { partnership?: boolean; lockup?: ReactNode } = {}) {
  const rawPathname = usePathname();
  const pathname = partnership ? stripPartnerPrefix(rawPathname) : rawPathname;
  const { resolved, toggle } = useTheme();
  const { items } = useCompare();
  const [mobileOpen, setMobileOpen] = useState(false);
  const menuButton = useRef<HTMLButtonElement>(null);

  const compareHref =
    items.length > 0
      ? `/compare?ids=${encodeURIComponent(items.map((i) => i.id).join(","))}`
      : "/compare";

  const links = NAV_LINKS.map((item) => {
    const compare = item.href === "/compare";
    const active = pathname === item.matchPrefix || pathname.startsWith(`${item.matchPrefix}/`);
    return (
      <Link
        key={item.href}
        href={compare ? compareHref : item.href}
        aria-current={active ? (pathname === item.href ? "page" : "location") : undefined}
        onClick={() => setMobileOpen(false)}
        className={`flex min-h-11 items-center justify-between gap-1.5 whitespace-nowrap px-3 py-2 font-medium hover:text-[var(--ink)] xl:px-2.5 xl:text-sm ${
          active
            ? "bg-[var(--bg-subtle)] text-[var(--ink)] xl:bg-transparent xl:underline xl:decoration-2 xl:underline-offset-8"
            : "text-[var(--ink-muted)]"
        }`}
      >
        {item.label}
        {compare && (
          // Reserve the counter space while the comparison tray restores from storage.
          <span className="font-mono-num inline-flex h-5 w-5 items-center justify-center rounded-full bg-[var(--volt)] text-xs font-bold text-[var(--volt-ink)] empty:invisible">
            {items.length || null}
          </span>
        )}
      </Link>
    );
  });

  return (
    <header
      className={`no-print sticky top-0 h-16 border-b border-[var(--border)] bg-[var(--bg-elevated)] ${mobileOpen ? "z-60" : "z-40"}`}
      onKeyDown={(event) => {
        if (mobileOpen && event.key === "Escape") {
          setMobileOpen(false);
          menuButton.current?.focus();
        }
      }}
      onBlur={(event) => {
        if (!event.currentTarget.contains(event.relatedTarget)) setMobileOpen(false);
      }}
    >
      <div className={`mx-auto flex h-full max-w-[77.5rem] items-center justify-between ${partnership ? "gap-2 sm:gap-3" : "gap-3"} px-5`}>
        {partnership ? (
          <div className="flex items-center gap-1.5 sm:gap-2">
            <Link
              href="/"
              prefetch={false}
              className="inline-flex min-h-11 items-center gap-2.5 rounded-lg"
              onClick={() => setMobileOpen(false)}
            >
              <BrandMark className="h-9 w-9" />
              <span className="font-display text-2xl leading-tight font-extrabold text-[var(--ink)]">
                RacketBrief
              </span>
            </Link>
            {lockup}
          </div>
        ) : (
          <Link
            href="/"
            prefetch={false}
            className="inline-flex min-h-11 items-center gap-2.5 rounded-lg"
            onClick={() => setMobileOpen(false)}
          >
            <BrandMark className="h-9 w-9" />
            <span className="font-display text-2xl leading-tight font-extrabold text-[var(--ink)]">
              RacketBrief
            </span>
          </Link>
        )}

        <nav aria-label="Primary" className="hidden xl:flex">
          {links}
        </nav>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={toggle}
            aria-label={resolved === "dark" ? "Switch to light theme" : "Switch to dark theme"}
            className="inline-flex h-11 w-11 cursor-pointer items-center justify-center rounded-lg text-[var(--ink)] hover:bg-[var(--bg-subtle)]"
          >
            {resolved === "dark" ? (
              <Sun className="h-5 w-5 text-[var(--volt)]" aria-hidden="true" />
            ) : (
              <Moon className="h-5 w-5" aria-hidden="true" />
            )}
          </button>

          <Link
            href="/find/first"
            onClick={() => setMobileOpen(false)}
            className="hidden min-h-11 items-center whitespace-nowrap rounded-lg bg-[var(--volt)] px-4 text-sm font-bold text-[var(--volt-ink)] hover:bg-[var(--volt-hover)] sm:inline-flex"
          >
            Start quiz
          </Link>

          <button
            ref={menuButton}
            type="button"
            onClick={() => setMobileOpen((o) => !o)}
            aria-label={mobileOpen ? "Close menu" : "Open menu"}
            aria-expanded={mobileOpen}
            aria-controls="mobile-navigation"
            className="inline-flex h-11 w-11 cursor-pointer items-center justify-center rounded-lg border border-[var(--border-strong)] text-[var(--ink)] xl:hidden"
          >
            {mobileOpen ? <X className="h-5 w-5" aria-hidden="true" /> : <Menu className="h-5 w-5" aria-hidden="true" />}
          </button>
        </div>
      </div>

      <nav
        id="mobile-navigation"
        aria-label="Mobile navigation"
        hidden={!mobileOpen}
        className="absolute inset-x-0 top-full max-h-[calc(100dvh-4rem)] overflow-y-auto overscroll-contain border-y border-[var(--border)] bg-[var(--bg-elevated)] p-4 shadow-[var(--shadow-card)] xl:hidden"
      >
        {links}
        <Link
          href="/disclosure"
          onClick={() => setMobileOpen(false)}
          className="flex min-h-11 items-center px-3 py-2 font-medium text-[var(--ink-muted)] hover:text-[var(--ink)]"
        >
          Disclosure
        </Link>
      </nav>
    </header>
  );
}
