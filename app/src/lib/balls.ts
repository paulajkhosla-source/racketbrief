import fs from "node:fs";
import path from "node:path";
import type { Ball } from "@engine/balls";
import { buildBallGuides, type BallGuide } from "@engine/balls";
import type { RacketPhotoData } from "./photo";

interface BallFile { generatedAt: string; sample?: boolean; balls: Ball[] }
interface BallReport { balls: number; brands: number; ukListings: number; sourceListings: number; generatedAt: string }

const DATA = path.resolve(process.cwd(), "..", "data");
const BALLS_PATH = path.join(DATA, "catalogue", "balls.json");
const REPORT_PATH = path.join(DATA, "catalogue", "balls-report.json");
const MANIFEST_PATH = path.join(DATA, "images", "balls-manifest.json");

export interface LoadedBalls {
  generatedAt: string;
  balls: Ball[];
  brands: string[];
  guides: BallGuide[];
}

let cache: { mtime: number; data: LoadedBalls } | null = null;

export function getBalls(): LoadedBalls {
  if (!fs.existsSync(/*turbopackIgnore: true*/ BALLS_PATH)) return { generatedAt: "", balls: [], brands: [], guides: [] };
  const mtime = fs.statSync(/*turbopackIgnore: true*/ BALLS_PATH).mtimeMs;
  if (cache && cache.mtime === mtime) return cache.data;
  const parsed = JSON.parse(fs.readFileSync(/*turbopackIgnore: true*/ BALLS_PATH, "utf8")) as BallFile;
  const balls = Array.isArray(parsed.balls) ? parsed.balls : [];
  const data: LoadedBalls = {
    generatedAt: parsed.generatedAt,
    balls,
    brands: [...new Set(balls.map((b) => b.brand))].sort((a, b) => a.localeCompare(b)),
    guides: buildBallGuides(balls),
  };
  cache = { mtime, data };
  return data;
}

export function getBallById(id: string): Ball | undefined {
  return getBalls().balls.find((b) => b.id === id);
}

export function getBallReport(): BallReport | null {
  try {
    return JSON.parse(fs.readFileSync(/*turbopackIgnore: true*/ REPORT_PATH, "utf8")) as BallReport;
  } catch {
    return null;
  }
}

export interface BallImageCredit extends RacketPhotoData {
  ballId: string;
  sourceName: string;
  fetched: string;
}

let imgCache: { mtime: number; byId: Map<string, BallImageCredit> } | null = null;

export function getBallPhotos(): Map<string, BallImageCredit> {
  if (!fs.existsSync(/*turbopackIgnore: true*/ MANIFEST_PATH)) return new Map();
  const mtime = fs.statSync(/*turbopackIgnore: true*/ MANIFEST_PATH).mtimeMs;
  if (imgCache && imgCache.mtime === mtime) return imgCache.byId;
  const byId = new Map<string, BallImageCredit>();
  try {
    const m = JSON.parse(fs.readFileSync(/*turbopackIgnore: true*/ MANIFEST_PATH, "utf8")) as {
      images?: Record<string, { files?: { "400"?: string; "800"?: string }; cutout?: boolean; credit?: string; page?: string | null; sourceName?: string; fetched?: string }>;
    };
    for (const [id, e] of Object.entries(m.images ?? {})) {
      const s400 = e.files?.["400"];
      if (!s400) continue;
      byId.set(id, { ballId: id, src400: s400, src800: e.files?.["800"] ?? s400, cutout: Boolean(e.cutout), credit: e.credit ?? "Image", page: e.page ?? null, sourceName: e.sourceName ?? "", fetched: e.fetched ?? "" });
    }
  } catch {
    /* unreadable manifest: no photos rather than a crash */
  }
  imgCache = { mtime, byId };
  return byId;
}
