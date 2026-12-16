"use client";

import { usePathname } from "next/navigation";

/** Path prefix of the partnership copy of the site. */
export const PARTNER_PREFIX = "/7op";

/** Strip the /7op prefix so shared components can compare against ordinary paths. */
export function stripPartnerPrefix(pathname: string): string {
  if (pathname === PARTNER_PREFIX) return "/";
  if (pathname.startsWith(`${PARTNER_PREFIX}/`)) return pathname.slice(PARTNER_PREFIX.length);
  return pathname;
}

/**
 * Prefix an in-site path with /7op when the current page is under /7op.
 * Used by components that navigate with router.push/replace, which bypass anchor hrefs.
 */
export function usePartnerHref(): (href: string) => string {
  const pathname = usePathname() ?? "/";
  const inside = pathname === PARTNER_PREFIX || pathname.startsWith(`${PARTNER_PREFIX}/`);
  return (href: string) => {
    if (!inside || !href.startsWith("/") || href.startsWith("//")) return href;
    if (href === PARTNER_PREFIX || href.startsWith(`${PARTNER_PREFIX}/`) || href.startsWith(`${PARTNER_PREFIX}?`)) return href;
    return href === "/" ? PARTNER_PREFIX : PARTNER_PREFIX + href;
  };
}
