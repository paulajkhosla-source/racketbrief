import React from "react";
import Link from "next/link";
import type { Metadata } from "next";
import { Mail, MessageSquare, PencilLine, Camera } from "lucide-react";
import { pageMetadata, PUBLIC_EMAIL, PUBLIC_MAILTO } from "@/lib/site";

export const metadata: Metadata = pageMetadata({
  title: "Contact",
  description:
    "Contact RacketBrief for general questions, catalogue corrections or photo takedown requests.",
  path: "/contact",
});

export default function ContactPage() {
  return (
    <div className="court-mesh min-h-[calc(100dvh-4rem)]">
      <div className="mx-auto max-w-4xl px-4 py-10 sm:px-6 sm:py-14 space-y-10">
        <header className="space-y-4">
          <p className="text-xs font-semibold uppercase tracking-[0.14em] text-[var(--accent)]">
            Contact
          </p>
          <h1 className="font-display text-4xl font-extrabold text-[var(--ink)] sm:text-5xl">
            Get in touch.
          </h1>
          <p className="text-base leading-relaxed text-[var(--ink-muted)] sm:text-lg">
            For general questions, catalogue corrections or photo takedown requests, email{" "}
            <a href={PUBLIC_MAILTO} className="font-semibold text-[var(--accent)] hover:underline">
              {PUBLIC_EMAIL}
            </a>
            . We read every message.
          </p>
        </header>

        <section className="rounded-3xl rb-card p-6 sm:p-8 space-y-3">
          <span className="inline-flex h-10 w-10 items-center justify-center rounded-2xl bg-[var(--volt)] text-[var(--volt-ink)]">
            <Mail className="h-5 w-5" aria-hidden="true" />
          </span>
          <h2 className="font-display text-xl font-bold text-[var(--ink)]">Email</h2>
          <p className="text-sm leading-relaxed text-[var(--ink-muted)]">
            Write to{" "}
            <a href={PUBLIC_MAILTO} className="font-semibold text-[var(--accent)] hover:underline">
              {PUBLIC_EMAIL}
            </a>
            . There is no contact form and no account to create.
          </p>
        </section>

        <div className="grid gap-5 sm:grid-cols-3">
          <section className="rounded-3xl rb-card p-6 space-y-3">
            <span className="inline-flex h-10 w-10 items-center justify-center rounded-2xl bg-[var(--accent-soft)] text-[var(--accent)]">
              <MessageSquare className="h-5 w-5" aria-hidden="true" />
            </span>
            <h2 className="font-display text-lg font-bold text-[var(--ink)]">General questions</h2>
            <p className="text-sm leading-relaxed text-[var(--ink-muted)]">
              Questions about how the finder works, what we cover, or how we rank rackets and
              balls. For the rules themselves, start at{" "}
              <Link href="/how-we-rank" className="font-semibold text-[var(--accent)] hover:underline">
                How we rank
              </Link>
              .
            </p>
          </section>

          <section className="rounded-3xl rb-card p-6 space-y-3">
            <span className="inline-flex h-10 w-10 items-center justify-center rounded-2xl bg-[var(--amber-soft)] text-[var(--amber)]">
              <PencilLine className="h-5 w-5" aria-hidden="true" />
            </span>
            <h2 className="font-display text-lg font-bold text-[var(--ink)]">Corrections</h2>
            <p className="text-sm leading-relaxed text-[var(--ink-muted)]">
              If a spec, price, shop link or pack size looks wrong, tell us the page, what is
              wrong, and preferably the public source we should check. We do not guess missing
              numbers; we only update a field when a public source supports it.
            </p>
          </section>

          <section className="rounded-3xl rb-card p-6 space-y-3">
            <span className="inline-flex h-10 w-10 items-center justify-center rounded-2xl bg-[var(--emerald-soft)] text-[var(--emerald)]">
              <Camera className="h-5 w-5" aria-hidden="true" />
            </span>
            <h2 className="font-display text-lg font-bold text-[var(--ink)]">Photo takedowns</h2>
            <p className="text-sm leading-relaxed text-[var(--ink-muted)]">
              Product photos belong to the brands and shops named. To request removal or a
              change, email us with the page and enough detail to identify the image. We remove
              images within 48 hours. Credits are listed on{" "}
              <Link href="/image-credits" className="font-semibold text-[var(--accent)] hover:underline">
                Image credits
              </Link>
              .
            </p>
          </section>
        </div>

        <p className="text-sm text-[var(--ink-muted)]">
          For how we handle messages and visit data, see the{" "}
          <Link href="/privacy" className="font-semibold text-[var(--accent)] hover:underline">
            privacy policy
          </Link>
          .
        </p>
      </div>
    </div>
  );
}
