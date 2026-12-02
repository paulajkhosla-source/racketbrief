import type { Metadata, Viewport } from "next";
import Script from "next/script";
import { Bricolage_Grotesque, JetBrains_Mono, Plus_Jakarta_Sans } from "next/font/google";
import "./globals.css";
import { Analytics } from "@vercel/analytics/next";
import { SpeedInsights } from "@vercel/speed-insights/next";
import { ThemeProvider } from "@/components/ThemeProvider";
import { CompareProvider } from "@/components/CompareProvider";
import { SiteHeader } from "@/components/SiteHeader";
import { SiteFooter } from "@/components/SiteFooter";
import { OG_IMAGE, SITE_NAME, SITE_URL } from "@/lib/site";

const displayFont = Bricolage_Grotesque({
  subsets: ["latin"],
  weight: ["500", "600", "700", "800"],
  variable: "--font-display",
  display: "swap",
});

const sansFont = Plus_Jakarta_Sans({
  subsets: ["latin"],
  weight: ["400", "500", "600", "700"],
  variable: "--font-sans",
  display: "swap",
});

const monoFont = JetBrains_Mono({
  subsets: ["latin"],
  weight: ["400", "500", "600"],
  variable: "--font-mono",
  display: "swap",
});

const DESCRIPTION =
  "Tell us the padel racket you love, or how you play, and we'll tell you in plain English what to buy in the UK today, why, and what you give up.";

// Search Console / Bing Webmaster HTML-tag verification: set these env vars in Vercel, no code change needed.
const googleVerification = process.env.GOOGLE_SITE_VERIFICATION?.trim();
const bingVerification = process.env.BING_SITE_VERIFICATION?.trim();

export const metadata: Metadata = {
  metadataBase: new URL(SITE_URL),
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
    { media: "(prefers-color-scheme: dark)", color: "#070d19" },
  ],
};

const THEME_INIT_SCRIPT = `(function(){try{var s=localStorage.getItem("rb-theme");var m=window.matchMedia("(prefers-color-scheme: dark)").matches;var d=s==="dark"||(s!=="light"&&m);document.documentElement.classList.toggle("dark",d);document.documentElement.style.colorScheme=d?"dark":"light";}catch(e){}})();`;

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html
      lang="en-GB"
      data-scroll-behavior="smooth"
      suppressHydrationWarning
      className={`${displayFont.variable} ${sansFont.variable} ${monoFont.variable}`}
    >
      <head>
        {/* Impact looks for value=, which is not in React's MetaHTMLAttributes, so the prop is asserted. */}
        <meta
          name="impact-site-verification"
          {...({ value: "f4524a29-27df-4ee2-9bfb-92015967267c" } as React.MetaHTMLAttributes<HTMLMetaElement>)}
        />
      </head>
      <body className="grain-overlay flex min-h-dvh flex-col antialiased selection:bg-[var(--volt)] selection:text-[var(--volt-ink)]">
        <Script id="rb-theme-init" strategy="beforeInteractive">
          {THEME_INIT_SCRIPT}
        </Script>
        <ThemeProvider>
          <CompareProvider>
            <a
              href="#main-content"
              className="sr-only focus:not-sr-only focus:fixed focus:left-4 focus:top-4 focus:z-50 focus:rounded-xl focus:bg-[var(--volt)] focus:px-4 focus:py-2 focus:font-semibold focus:text-[var(--volt-ink)]"
            >
              Skip to main content
            </a>
            <SiteHeader />
            <main id="main-content" className="flex-1">
              {children}
            </main>
            <SiteFooter />
            <Analytics />
            <SpeedInsights />
          </CompareProvider>
        </ThemeProvider>
      </body>
    </html>
  );
}
