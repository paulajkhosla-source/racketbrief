import type { Metadata, Viewport } from "next";
import Script from "next/script";
import localFont from "next/font/local";
import "../(site)/globals.css";
import { Analytics } from "@vercel/analytics/next";
import { SpeedInsights } from "@vercel/speed-insights/next";
import { ThemeProvider } from "@/components/ThemeProvider";
import { CompareProvider } from "@/components/CompareProvider";
import { SiteHeader } from "@/components/SiteHeader";
import { PartnerPrefix, PartnerScope } from "@/components/PartnerScope";
import { FooterPartnership, HeaderPartnerLockup } from "@/components/Partnership";
import { SiteFooter } from "@/components/SiteFooter";
import { OG_IMAGE, SITE_NAME, SITE_URL } from "@/lib/site";

const displayFont = localFont({
  src: "../(site)/fonts/bricolage-grotesque-latin.woff2",
  weight: "800",
  variable: "--font-bricolage",
  preload: false,
  display: "optional",
});

// Only routes using bold headings need the second weight.
const boldFont = localFont({
  src: "../(site)/fonts/bricolage-grotesque-latin-bold.woff2",
  weight: "700",
  variable: "--font-bricolage-bold",
  preload: false,
  display: "swap",
});

const DESCRIPTION =
  "Tell us the padel racket you love, or how you play, and we'll tell you in plain English what to buy in the UK today, why, and what you give up.";

// Search Console / Bing Webmaster HTML-tag verification: set these env vars in Vercel, no code change needed.
const googleVerification = process.env.GOOGLE_SITE_VERIFICATION?.trim();
const bingVerification = process.env.BING_SITE_VERIFICATION?.trim();
// A standalone next start server has neither of the Vercel script endpoints.
const vercelInsights = process.env.VERCEL === "1" || !!process.env.NEXT_PUBLIC_VERCEL_OBSERVABILITY_CLIENT_CONFIG;

export const metadata: Metadata = {
  metadataBase: new URL(SITE_URL),
  // Every /7op page is a partnership preview: keep it out of search indexes.
  robots: { index: false, follow: true },
  title: {
    default: "RacketBrief — Plain-English UK Padel Racket Finder",
    template: "%s · RacketBrief",
  },
  description: DESCRIPTION,
  applicationName: SITE_NAME,
  openGraph: {
    title: "RacketBrief — Plain-English UK Padel Racket Finder",
    description: DESCRIPTION,
    siteName: SITE_NAME,
    locale: "en_GB",
    type: "website",
    images: [OG_IMAGE],
  },
  twitter: { card: "summary_large_image", images: [OG_IMAGE.url] },
  ...(googleVerification || bingVerification
    ? {
        verification: {
          ...(googleVerification ? { google: googleVerification } : {}),
          ...(bingVerification ? { other: { "msvalidate.01": bingVerification } } : {}),
        },
      }
    : {}),
};

export const viewport: Viewport = {
  themeColor: [
    { media: "(prefers-color-scheme: light)", color: "#f6f5f0" },
    { media: "(prefers-color-scheme: dark)", color: "#060e1a" },
  ],
};

// Apply the theme before hydration, even when storage is unavailable.
const THEME_INIT_SCRIPT = `(function(){
  var theme;
  try { theme = localStorage.getItem("rb-theme"); } catch {}
  var dark = theme === "dark" || (theme !== "light" && matchMedia("(prefers-color-scheme: dark)").matches);
  document.documentElement.classList.toggle("dark", dark);
})();`;

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html
      lang="en-GB"
      data-scroll-behavior="smooth"
      suppressHydrationWarning
      className={`${displayFont.variable} ${boldFont.variable}`}
    >
      <head>
        <PartnerPrefix />
        {/* Impact looks for value=, which is not in React's MetaHTMLAttributes, so the prop is asserted. */}
        <meta
          name="impact-site-verification"
          {...({ value: "f4524a29-27df-4ee2-9bfb-92015967267c" } as React.MetaHTMLAttributes<HTMLMetaElement>)}
        />
      </head>
      <body className="flex min-h-dvh flex-col antialiased selection:bg-[var(--volt)] selection:text-[var(--volt-ink)]">
        <Script id="rb-theme-init" strategy="beforeInteractive">
          {THEME_INIT_SCRIPT}
        </Script>
        <ThemeProvider>
          <CompareProvider>
            <a
              href="#main-content"
              className="sr-only focus:not-sr-only focus:fixed focus:left-4 focus:top-2 focus:z-50 focus:rounded-lg focus:bg-[var(--volt)] focus:px-4 focus:py-3 focus:font-semibold focus:text-[var(--volt-ink)]"
            >
              Skip to main content
            </a>
            <SiteHeader partnership lockup={<HeaderPartnerLockup />} />
            <main id="main-content" tabIndex={-1} className="flex-1 scroll-mt-16">
              {children}
            </main>
            <SiteFooter partnership={<FooterPartnership />} />
            <PartnerScope />
            {vercelInsights && (
              <>
                <Analytics />
                <SpeedInsights />
              </>
            )}
          </CompareProvider>
        </ThemeProvider>
      </body>
    </html>
  );
}
