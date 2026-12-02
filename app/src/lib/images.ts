import fs from "node:fs";
import path from "node:path";
import type { RacketPhotoData } from "./photo";

interface RawManifestEntry {
  files?: {
    "400"?: string;
    "800"?: string;
  };
  cutout?: boolean;
  source?: string;
  sourceName?: string;
  kind?: "brand" | "retailer" | "override";
  rightsHolder?: string;
  credit?: string;
  imageUrl?: string;
  page?: string | null;
  fetched?: string;
  licence?: string;
}

interface RawManifest {
  images?: Record<string, RawManifestEntry>;
  coverage?: number;
  generated?: string;
}

export interface FullImageCredit {
  racketId: string;
  src400: string;
  src800: string;
  cutout: boolean;
  source: string;
  sourceName: string;
  kind: "brand" | "retailer" | "override";
  rightsHolder: string;
  credit: string;
  page: string | null;
  fetched: string;
}

export interface LoadedImageManifest {
  generated: string | null;
  coverage: number;
  byId: Map<string, RacketPhotoData>;
  credits: FullImageCredit[];
  mtimeMs: number;
}

const MANIFEST_PATH = path.resolve(process.cwd(), "..", "data", "images", "manifest.json");

let cachedMtime = -2;
let cachedManifest: LoadedImageManifest | null = null;

export function getImageManifestMtime(): number {
  if (!fs.existsSync(/*turbopackIgnore: true*/ MANIFEST_PATH)) return -1;
  try {
    return fs.statSync(/*turbopackIgnore: true*/ MANIFEST_PATH).mtimeMs;
  } catch {
    return -1;
  }
}

export function getImageManifest(): LoadedImageManifest {
  const mtimeMs = getImageManifestMtime();
  if (cachedManifest && cachedMtime === mtimeMs) {
    return cachedManifest;
  }

  if (mtimeMs < 0) {
    cachedMtime = -1;
    cachedManifest = {
      generated: null,
      coverage: 0,
      byId: new Map(),
      credits: [],
      mtimeMs: -1,
    };
    return cachedManifest;
  }

  try {
    const raw = fs.readFileSync(/*turbopackIgnore: true*/ MANIFEST_PATH, "utf8");
    const parsed = JSON.parse(raw) as RawManifest;
    const byId = new Map<string, RacketPhotoData>();
    const credits: FullImageCredit[] = [];

    for (const [racketId, entry] of Object.entries(parsed.images ?? {})) {
      const src400 = entry.files?.["400"];
      const src800 = entry.files?.["800"] ?? src400;
      if (!src400 || !src800) continue;

      const cutout = Boolean(entry.cutout);
      const credit = entry.credit ?? (entry.rightsHolder ? `Image: ${entry.rightsHolder}` : "Image");
      const page = entry.page ?? null;

      byId.set(racketId, {
        src400,
        src800,
        cutout,
        credit,
        page,
      });

      credits.push({
        racketId,
        src400,
        src800,
        cutout,
        source: entry.source ?? "",
        sourceName: entry.sourceName ?? entry.source ?? "Source",
        kind: entry.kind ?? "retailer",
        rightsHolder: entry.rightsHolder ?? "",
        credit,
        page,
        fetched: entry.fetched ?? "",
      });
    }

    credits.sort((a, b) => a.racketId.localeCompare(b.racketId));

    cachedMtime = mtimeMs;
    cachedManifest = {
      generated: parsed.generated ?? null,
      coverage: typeof parsed.coverage === "number" ? parsed.coverage : 0,
      byId,
      credits,
      mtimeMs,
    };
    return cachedManifest;
  } catch {
    return (
      cachedManifest ?? {
        generated: null,
        coverage: 0,
        byId: new Map(),
        credits: [],
        mtimeMs: -1,
      }
    );
  }
}

export function getPhotoForRacket(id: string): RacketPhotoData | null {
  return getImageManifest().byId.get(id) ?? null;
}
