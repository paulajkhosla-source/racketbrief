import type { Metadata } from "next";

/** Canonical origin. Override with NEXT_PUBLIC_SITE_URL. */
export const SITE_URL = (process.env.NEXT_PUBLIC_SITE_URL ?? "https://racketbrief.xyz").replace(/\/+$/, "");
export const SITE_NAME = "RacketBrief";
export const OPERATOR_NAME = "Paul Khosla";
export const PUBLIC_EMAIL = "hello@racketbrief.xyz";
export const PUBLIC_MAILTO = `mailto:${PUBLIC_EMAIL}`;
export const OG_IMAGE = { url: "/og.png", width: 1200, height: 630, alt: "RacketBrief: plain-English UK padel racket advice" };

export function absUrl(path: string): string {
  if (/^https?:\/\//i.test(path)) return path;
  return `${SITE_URL}${path.startsWith("/") ? path : `/${path}`}`;
}

/**
 * Full per-page metadata: title, description, canonical and Open Graph.
 * `title` is the short title (the root layout template appends the site name);
 * Open Graph and Twitter get the full "title · RacketBrief" form because Next does not apply the template there.
 * openGraph objects replace the root one wholesale, so every field is repeated here.
 */
export function pageMetadata(opts: {
  title: string;
  description: string;
  path: string;
  type?: "website" | "article";
  noindex?: boolean;
}): Metadata {
  const fullTitle = `${opts.title} · ${SITE_NAME}`;
  return {
    title: opts.title,
    description: opts.description,
    alternates: { canonical: opts.path },
    openGraph: {
      title: fullTitle,
      description: opts.description,
      url: opts.path,
      siteName: SITE_NAME,
      locale: "en_GB",
      type: opts.type ?? "website",
      images: [OG_IMAGE],
    },
    twitter: { card: "summary_large_image", title: fullTitle, description: opts.description, images: [OG_IMAGE.url] },
    ...(opts.noindex ? { robots: { index: false, follow: true } } : {}),
  };
}
