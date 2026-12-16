import type { NextConfig } from "next";
import { existsSync, readFileSync } from "node:fs";
import path from "node:path";
import { oxdogRacketRedirects, oxdogUpgradeRedirects } from "./src/lib/oxdogUpgrade";

const workspaceRoot = path.resolve(__dirname, "..");

const nextConfig: NextConfig = {
  // Inline the flag so client components use the same value as the server after a rebuild.
  env: {
    AFFILIATE_LINKS_ENABLED: process.env.AFFILIATE_LINKS_ENABLED ?? "",
  },
  devIndicators: false,
  allowedDevOrigins: ["127.0.0.1", "localhost"],
  outputFileTracingRoot: workspaceRoot,
  turbopack: {
    root: workspaceRoot,
  },
  // Group more shared modules with the Next runtime. In this build that
  // shrinks the script preloaded alongside the lead image from 10 to 4 kB.
  experimental: {
    globalNotFound: true,
    turbopackChunking: {
      firstPageLoadPriority: 1,
      requestCost: 240_000,
      minChunkSize: 150_000,
      maxMergeChunkSize: 250_000,
      maxChunkSize: 450_000,
    },
  },
  images: {
    unoptimized: true,
  },
  async headers() {
    // The /7op partnership copy is noindex (also set in its layout metadata).
    const noindex = [{ key: "X-Robots-Tag", value: "noindex, follow" }];
    return [
      { source: "/7op", headers: noindex },
      { source: "/7op/:path*", headers: noindex },
    ];
  },
  async redirects() {
    // Only a refreshed full catalogue can establish a permanent removal.
    const file = path.join(workspaceRoot, "data/catalogue/rackets.json");
    const catalogue = existsSync(file) ? JSON.parse(readFileSync(file, "utf8")) : null;
    const oxdog = catalogue ? [...oxdogUpgradeRedirects(catalogue), ...oxdogRacketRedirects(catalogue)] : [];
    return [
      {
        source: "/:path((?!_vercel|google[0-9a-f]+\\.html).*)",
        has: [{ type: "host", value: "racketbrief.vercel.app" }],
        destination: "https://racketbrief.xyz/:path",
        permanent: true,
      },
      ...oxdog,
    ];
  },
  // Dynamic routes (/results, /compare, /find) read the catalogue JSON at request time.
  outputFileTracingIncludes: {
    "/*": ["../data/catalogue/*.json", "../data/images/*.json"],
  },
};

export default nextConfig;
