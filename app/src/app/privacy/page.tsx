import React from "react";
import Link from "next/link";
import type { Metadata } from "next";
import { Cookie, Database, Lock, Scale, ShieldCheck } from "lucide-react";
import { OPERATOR_NAME, PUBLIC_EMAIL, PUBLIC_MAILTO, pageMetadata } from "@/lib/site";

export const metadata: Metadata = pageMetadata({
  title: "Privacy policy",
  description:
    "UK GDPR privacy policy for RacketBrief: who is the controller, what is processed, lawful basis, retention, and your rights.",
  path: "/privacy",
});

export default function PrivacyPage() {
  return (
    <div className="court-mesh min-h-[calc(100dvh-4rem)]">
      <div className="mx-auto max-w-4xl px-4 py-10 sm:px-6 sm:py-14 space-y-8">
        <header className="space-y-3">
          <p className="text-xs font-semibold uppercase tracking-[0.14em] text-[var(--accent)]">
            Privacy
          </p>
          <h1 className="font-display text-4xl font-extrabold text-[var(--ink)] sm:text-5xl">
            Privacy policy
          </h1>
          <p className="text-base leading-relaxed text-[var(--ink-muted)] sm:text-lg">
            This policy explains what personal data, if any, is processed when you use
            RacketBrief, why, how long it is kept, and your rights under UK GDPR.
          </p>
        </header>

        <section className="rounded-3xl rb-card p-6 sm:p-8 space-y-3">
          <span className="inline-flex h-10 w-10 items-center justify-center rounded-2xl bg-[var(--volt)] text-[var(--volt-ink)]">
            <ShieldCheck className="h-5 w-5" aria-hidden="true" />
          </span>
          <h2 className="font-display text-xl font-bold text-[var(--ink)]">Who is responsible</h2>
          <p className="text-sm leading-relaxed text-[var(--ink-muted)]">
            The data controller is {OPERATOR_NAME}. Contact:{" "}
            <a href={PUBLIC_MAILTO} className="font-semibold text-[var(--accent)] hover:underline">
              {PUBLIC_EMAIL}
            </a>
            .
          </p>
        </section>

        <section className="rounded-3xl rb-card p-6 sm:p-8 space-y-3">
          <span className="inline-flex h-10 w-10 items-center justify-center rounded-2xl bg-[var(--accent-soft)] text-[var(--accent)]">
            <Database className="h-5 w-5" aria-hidden="true" />
          </span>
          <h2 className="font-display text-xl font-bold text-[var(--ink)]">What is processed</h2>
          <p className="text-sm leading-relaxed text-[var(--ink-muted)]">
            RacketBrief does not run accounts, and we do not collect personal data from you to
            create a profile, mailing list or login. We do not use advertising pixels on this site. Some retailer links are affiliate links; if
            you click one, the retailer's affiliate network may set its own cookie on its own
            pages. See the Affiliate disclosure.
          </p>
          <ul className="space-y-2 text-sm leading-relaxed text-[var(--ink-muted)] list-disc pl-5">
            <li>
              <strong className="text-[var(--ink)]">Hosting logs.</strong> The site is hosted
              by Vercel. Like most hosts, Vercel keeps short-lived runtime logs of requests,
              which can include technical details such as IP address, user agent and the page
              requested, so the site can be operated and secured.
            </li>
            <li>
              <strong className="text-[var(--ink)]">Vercel Web Analytics.</strong> We use
              Vercel&apos;s cookieless Web Analytics to count visits, pages and referrers in
              aggregate. Vercel says this uses a daily hash rather than a cookie, is not tied
              to an individual or IP address in the dashboard, and cannot be used to identify
              you or to reconstruct a browsing session across sites. See{" "}
              <a
                href="https://vercel.com/docs/analytics/privacy-policy"
                target="_blank"
                rel="noopener noreferrer"
                className="font-semibold text-[var(--accent)] hover:underline"
              >
                Vercel&apos;s Web Analytics privacy documentation
              </a>
              .
            </li>
            <li>
              <strong className="text-[var(--ink)]">Vercel Speed Insights.</strong> We use
              Vercel&apos;s cookieless Speed Insights to measure how quickly pages load. This
              is performance data, not a marketing profile.
            </li>
            <li>
              <strong className="text-[var(--ink)]">Email you send us.</strong> If you write to{" "}
              {PUBLIC_EMAIL}, we use the message and your address only to reply and to deal
              with the request (for example a correction or a photo takedown).
            </li>
          </ul>
          <p className="text-sm leading-relaxed text-[var(--ink-muted)]">
            Theme preference is stored in your browser&apos;s local storage only. The temporary
            compare tray uses session storage, which clears when you close the tab. Quiz
            answers are encoded in the page address and are not saved in a database.
          </p>
        </section>

        <section className="rounded-3xl rb-card p-6 sm:p-8 space-y-3">
          <span className="inline-flex h-10 w-10 items-center justify-center rounded-2xl bg-[var(--emerald-soft)] text-[var(--emerald)]">
            <Scale className="h-5 w-5" aria-hidden="true" />
          </span>
          <h2 className="font-display text-xl font-bold text-[var(--ink)]">Lawful basis</h2>
          <p className="text-sm leading-relaxed text-[var(--ink-muted)]">
            We process the hosting, analytics and performance data described above on the
            basis of legitimate interests (UK GDPR Article 6(1)(f)): to run a public website,
            keep it secure, and understand, in aggregate, which pages are used. We do not use
            that data to identify you, and we consider the limited, cookieless nature of
            Vercel&apos;s tools to be proportionate to that interest. If you email us, we
            process the message so we can respond to your request (legitimate interests, and
            where relevant so we can meet a legal obligation, such as a takedown).
          </p>
        </section>

        <section className="rounded-3xl rb-card p-6 sm:p-8 space-y-3">
          <h2 className="font-display text-xl font-bold text-[var(--ink)]">Retention</h2>
          <p className="text-sm leading-relaxed text-[var(--ink-muted)]">
            We do not keep a separate user database. Data is retained only for as long as
            Vercel keeps it for the relevant service, or, for email, only for as long as
            needed to deal with your message.
          </p>
          <ul className="space-y-2 text-sm leading-relaxed text-[var(--ink-muted)] list-disc pl-5">
            <li>
              <strong className="text-[var(--ink)]">Runtime logs.</strong> Vercel documents
              retention of 1 hour on the Hobby plan (the plan this site uses today) and 1 day
              on the Pro plan. Source:{" "}
              <a
                href="https://vercel.com/docs/logs/runtime"
                target="_blank"
                rel="noopener noreferrer"
                className="font-semibold text-[var(--accent)] hover:underline"
              >
                Vercel Runtime Logs
              </a>
              .
            </li>
            <li>
              <strong className="text-[var(--ink)]">Web Analytics.</strong> Vercel documents a
              guaranteed reporting window of 1 month on Hobby and 12 months on Pro, and says
              it may store data for longer than that window. It also documents that the
              visitor-session hash is discarded after 24 hours. Sources:{" "}
              <a
                href="https://vercel.com/docs/analytics/limits-and-pricing"
                target="_blank"
                rel="noopener noreferrer"
                className="font-semibold text-[var(--accent)] hover:underline"
              >
                Web Analytics limits
              </a>{" "}
              and the{" "}
              <a
                href="https://vercel.com/docs/analytics/privacy-policy"
                target="_blank"
                rel="noopener noreferrer"
                className="font-semibold text-[var(--accent)] hover:underline"
              >
                Web Analytics privacy page
              </a>
              .
            </li>
            <li>
              <strong className="text-[var(--ink)]">Speed Insights.</strong> Vercel documents
              dashboard date ranges of 24 hours and 7 days on the current free tier, and a
              30-day event-count window. It does not publish a longer deletion period, so we
              describe this only as data retained for as long as Vercel keeps it for that
              service. Source:{" "}
              <a
                href="https://vercel.com/docs/speed-insights/limits-and-pricing"
                target="_blank"
                rel="noopener noreferrer"
                className="font-semibold text-[var(--accent)] hover:underline"
              >
                Speed Insights limits
              </a>
              .
            </li>
            <li>
              <strong className="text-[var(--ink)]">Email.</strong> We keep correspondence only
              for as long as is needed to handle the request and any follow-up, then delete it.
            </li>
          </ul>
        </section>

        <section className="rounded-3xl rb-card p-6 sm:p-8 space-y-3">
          <span className="inline-flex h-10 w-10 items-center justify-center rounded-2xl bg-[var(--bg-subtle)] text-[var(--ink)]">
            <Lock className="h-5 w-5" aria-hidden="true" />
          </span>
          <h2 className="font-display text-xl font-bold text-[var(--ink)]">Your rights</h2>
          <p className="text-sm leading-relaxed text-[var(--ink-muted)]">
            Under UK GDPR you can ask us for access to personal data we hold about you, to
            have it corrected or erased, to restrict or object to processing, and, where
            applicable, to data portability. Because we do not run accounts and do not keep
            an identifiable analytics profile, there will often be little or no personal data
            to provide unless you have emailed us. Write to{" "}
            <a href={PUBLIC_MAILTO} className="font-semibold text-[var(--accent)] hover:underline">
              {PUBLIC_EMAIL}
            </a>
            .
          </p>
          <p className="text-sm leading-relaxed text-[var(--ink-muted)]">
            You also have the right to complain to the Information Commissioner&apos;s Office
            (ICO), the UK supervisory authority, at{" "}
            <a
              href="https://ico.org.uk"
              target="_blank"
              rel="noopener noreferrer"
              className="font-semibold text-[var(--accent)] hover:underline"
            >
              ico.org.uk
            </a>
            .
          </p>
        </section>

        <section className="rounded-3xl rb-card p-6 sm:p-8 space-y-3">
          <span className="inline-flex h-10 w-10 items-center justify-center rounded-2xl bg-[var(--emerald-soft)] text-[var(--emerald)]">
            <Cookie className="h-4 w-4" aria-hidden="true" />
          </span>
          <h2 className="font-display text-xl font-bold text-[var(--ink)]">Cookies</h2>
          <p className="text-sm leading-relaxed text-[var(--ink-muted)]">
            RacketBrief itself sets no cookies; shops you click through to may set their own.
            We do not place network or advertising pixels on this site. Theme and
            compare choices stay in your browser, as described above.
          </p>
        </section>

        <p className="text-sm text-[var(--ink-muted)]">
          Commercial disclosure, including the position on affiliate links, is on the{" "}
          <Link href="/disclosure" className="font-semibold text-[var(--accent)] hover:underline">
            disclosure page
          </Link>
          . To get in touch, see{" "}
          <Link href="/contact" className="font-semibold text-[var(--accent)] hover:underline">
            Contact
          </Link>
          .
        </p>
      </div>
    </div>
  );
}
