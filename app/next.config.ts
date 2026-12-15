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
  // Combine small shared bundles so a first visit needs fewer script requests
  // alongside the main product image. Keep the framework chunks reusable.
  experimental: {
    turbopackChunking: {
      firstPageLoadPriority: 1,
      requestCost: 180_000,
      minChunkSize: 75_000,
      maxMergeChunkSize: 120_000,
    },
  },
  images: {
    unoptimized: true,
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
