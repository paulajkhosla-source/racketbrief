import { test } from "@playwright/test";
import { spawn } from "node:child_process";
import { once } from "node:events";
import fs from "node:fs";
import path from "node:path";
import { createInterface } from "node:readline";
import type { Racket } from "../../../engine/types";
import type { Ball } from "../../../engine/balls";

export const racketId = "head-speed-motion-2027";
export const ballId = "bullpadel-fip-next-pro";

// Only the child Next process sees this flag, catalogue and registry. No test routes
// or environment overrides are needed in the app being tested with the flag off.
function prepareShop(root: string) {
  const app = path.resolve(__dirname, "../..");
  const dest = path.join(root, "app");
  fs.mkdirSync(dest);
  for (const file of ["src", "package.json", "tsconfig.json", "postcss.config.mjs"]) {
    fs.cpSync(path.join(app, file), path.join(dest, file), { recursive: true });
  }
  // Reuse the app's build flag inlining and workspace root for installed dependencies.
  fs.writeFileSync(path.join(dest, "next.config.ts"), `export { default } from "${path.relative(dest, app)}/next.config";`);
  fs.cpSync(path.join(app, "../engine"), path.join(root, "engine"), { recursive: true });
  const data = path.join(root, "data");
  fs.mkdirSync(path.join(data, "catalogue"), { recursive: true });
  fs.copyFileSync(path.join(app, "../data/gb-top10.json"), path.join(data, "gb-top10.json"));
  fs.writeFileSync(path.join(data, "affiliates.json"), JSON.stringify({
    programmes: [{
      status: "approved", retailerIds: ["partner"], domains: ["partner.example"],
      template: "https://tracking.example/?to={encoded_url}",
    }],
  }));

  const direct = { retailer: "Direct Shop", retailerId: "direct", url: "https://direct.example/item" };
  const partner = { retailer: "Partner Shop", retailerId: "partner", url: "https://partner.example/item" };
  const read = (file: string) => JSON.parse(fs.readFileSync(path.join(app, "../data/catalogue", file), "utf8"));
  const rackets: { rackets: Racket[] } = read("rackets.json");
  const racket = rackets.rackets.find((r) => r.id === racketId)!;
  // Keep all scoring inputs, including the lowest price, as in the flag-off run.
  Object.assign(racket.prices[0], direct);
  Object.assign(racket.prices[2], partner);
  const euro = rackets.rackets.find((r) => r.id === "nox-equation-soft-advanced-2027")!;
  Object.assign(euro.prices.find((p) => p.priceGbp == null)!, partner);
  const unavailable = rackets.rackets.find((r) => r.id === "siux-obsidian-pro-2027")!;
  unavailable.prices.push({ ...unavailable.prices[0], ...partner, inStock: false });
  fs.writeFileSync(path.join(data, "catalogue/rackets.json"), JSON.stringify(rackets));

  const balls: { balls: Ball[] } = read("balls.json");
  const ball = balls.balls.find((b) => b.id === ballId)!;
  const base = { ...ball.prices[0], inStock: true, currency: "GBP", ballsPerCan: 3 };
  ball.prices = [
    { ...base, ...direct, cans: 4, balls: 12, priceRaw: 12, priceGbp: 12, perBallGbp: 1, perCanGbp: 3 },
    { ...base, ...partner, cans: 1, balls: 3, priceRaw: 6, priceGbp: 6, perBallGbp: 2, perCanGbp: 6 },
  ];
  fs.writeFileSync(path.join(data, "catalogue/balls.json"), JSON.stringify(balls));
  return dest;
}

export const flagOn = test.extend<{}, { shop: string }>({
  shop: [async ({}, serveShop, info) => {
    const root = fs.mkdtempSync(path.join(info.project.outputDir, "affiliate-"));
    try {
      const cwd = prepareShop(root);
      const server = spawn(process.execPath, [require.resolve("next/dist/bin/next"), "dev", "-H", "127.0.0.1", "-p", "0"], {
        cwd, env: { ...process.env, AFFILIATE_LINKS_ENABLED: "true" }, stdio: ["ignore", "pipe", "inherit"],
      });
      try {
        const lines = createInterface({ input: server.stdout });
        for await (const line of lines) {
          const url = line.match(/http:\/\/127\.0\.0\.1:\d+/)?.[0];
          if (url) return await serveShop(url);
        }
        throw new Error("Isolated Next server failed to start");
      } finally {
        if (server.exitCode === null) {
          server.kill();
          await once(server, "exit");
        }
      }
    } finally {
      fs.rmSync(root, { recursive: true, force: true });
    }
  }, { scope: "worker" }],
});
