import type { NextConfig } from "next";
import { existsSync, readFileSync } from "node:fs";
import path from "node:path";
import { oxdogUpgradeRedirects } from "./src/lib/oxdogUpgrade";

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
  images: {
    unoptimized: true,
  },
  async redirects() {
    // Only a refreshed full catalogue can establish a permanent removal.
    const file = path.join(workspaceRoot, "data/catalogue/rackets.json");
    const oxdog = existsSync(file) ? oxdogUpgradeRedirects(JSON.parse(readFileSync(file, "utf8"))) : [];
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
