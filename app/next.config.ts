import type { NextConfig } from "next";
import path from "node:path";

const workspaceRoot = path.resolve(__dirname, "..");

const nextConfig: NextConfig = {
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
    return [
      {
        source: "/:path((?!_vercel|google[0-9a-f]+\\.html).*)",
        has: [{ type: "host", value: "racketbrief.vercel.app" }],
        destination: "https://racketbrief.xyz/:path",
        permanent: true,
        statusCode: 308,
      },
    ];
  },
  // Dynamic routes (/results, /compare, /find) read the catalogue JSON at request time.
  outputFileTracingIncludes: {
    "/*": ["../data/catalogue/*.json", "../data/images/*.json"],
  },
};

export default nextConfig;
