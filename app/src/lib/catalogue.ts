import fs from "node:fs";
import path from "node:path";
import type { Racket } from "@engine/types";
import { feel, weightMid } from "@engine/feel";
import { bestPrice } from "@engine/engine";
import type { SlimRacket } from "./slim";
import { getImageManifest, getImageManifestMtime } from "./images";
import type { RacketPhotoData } from "./photo";

interface CatalogueFile {
  generatedAt: string;
  sample?: boolean;
  rackets: Racket[];
}

export interface LoadedCatalogue {
  generatedAt: string;
  isSample: boolean;
  rackets: Racket[];
  brands: string[];
  years: number[];
  ukInStockCount: number;
}

export interface LoadedSlimCatalogue {
  generatedAt: string;
  isSample: boolean;
  items: SlimRacket[];
  brands: string[];
  years: number[];
  ukInStockCount: number;
}

export interface CatalogueReport {
  rackets: number;
  brands: number;
  sourcesCount: number;
  sourceListings: number;
  withUkInStockPrice: number;
  multiSource: number;
  lastRunDate: string;
}

const DATA_DIR = path.resolve(process.cwd(), "..", "data", "catalogue");
const PRIMARY_PATH = path.join(DATA_DIR, "rackets.json");
const SAMPLE_PATH = path.join(DATA_DIR, "rackets.sample.json");
const REPORT_PATH = path.join(DATA_DIR, "report.json");

let cachedPath = "";
let cachedMtime = -1;
let cachedImageMtime = -2;
let cachedCatalogue: LoadedCatalogue | null = null;
let cachedSlim: LoadedSlimCatalogue | null = null;

function resolveCataloguePath(): { filePath: string; isSampleFallback: boolean } {
  if (fs.existsSync(PRIMARY_PATH)) {
    return { filePath: PRIMARY_PATH, isSampleFallback: false };
  }
  return { filePath: SAMPLE_PATH, isSampleFallback: true };
}

export function toSlimRacket(r: Racket, photo: RacketPhotoData | null = null): SlimRacket {
  const f = feel(r);
  const bp = bestPrice(r);
  const anyGbp = r.prices.some((p) => p.priceGbp != null);
  const hasConflict = Object.values(r.specs).some(
    (s) => Boolean((s as { conflict?: unknown[] })?.conflict?.length)
  );

  const documentedSpecs =
    (r.specs.shape.value != null ? 1 : 0) +
    (r.specs.balance.value != null ? 1 : 0) +
    (weightMid(r) != null ? 1 : 0) +
    (r.specs.face.value != null ? 1 : 0) +
    (r.specs.core.value != null ? 1 : 0) +
    (r.specs.surface.value != null ? 1 : 0);

  return {
    id: r.id,
    brand: r.brand,
    model: r.model,
    year: r.year,
    audience: r.audience,
    shape: r.specs.shape.value,
    balance: r.specs.balance.value,
    weightMin: r.specs.weightMin.value,
    weightMax: r.specs.weightMax.value,
    weightMid: weightMid(r),
    face: r.specs.face.value,
    carbonK: r.specs.carbonK.value,
    core: r.specs.core.value,
    surface: r.specs.surface.value,
    level: r.specs.level.value,
    touch: f.touch,
    confidence: f.confidence,
    documentedSpecs,
    hasConflict,
    bestPriceGbp: bp?.priceGbp ?? null,
    anyGbp,
    ukInStock: bp != null,
    shipsFrom: bp?.shipsFrom ?? null,
    retailer: bp?.retailer ?? null,
    priceChecked: bp?.checked ?? r.prices[0]?.checked ?? null,
    imageUrl: r.imageUrl,
    photo,
    feel: {
      power: f.power,
      control: f.control,
      manoeuvrability: f.manoeuvrability,
      comfort: f.comfort,
      grip: f.grip,
    },
  };
}

export function getCatalogue(): LoadedCatalogue {
  const { filePath, isSampleFallback } = resolveCataloguePath();
  const stat = fs.statSync(/*turbopackIgnore: true*/ filePath);

  if (cachedCatalogue && cachedPath === filePath && cachedMtime === stat.mtimeMs) {
    return cachedCatalogue;
  }

  const raw = fs.readFileSync(/*turbopackIgnore: true*/ filePath, "utf8");
  const parsed = JSON.parse(raw) as CatalogueFile;
  const rackets = Array.isArray(parsed.rackets) ? parsed.rackets : [];

  const brandSet = new Set<string>();
  const yearSet = new Set<number>();
  let ukInStockCount = 0;

  for (const r of rackets) {
    if (r.brand) brandSet.add(r.brand);
    if (r.year != null) yearSet.add(r.year);
    if (bestPrice(r) != null) ukInStockCount++;
  }

  const brands = [...brandSet].sort((a, b) => a.localeCompare(b));
  const years = [...yearSet].sort((a, b) => b - a);

  cachedCatalogue = {
    generatedAt: parsed.generatedAt ?? new Date().toISOString().slice(0, 10),
    isSample: Boolean(parsed.sample) || isSampleFallback,
    rackets,
    brands,
    years,
    ukInStockCount,
  };
  cachedPath = filePath;
  cachedMtime = stat.mtimeMs;
  cachedSlim = null;

  return cachedCatalogue;
}

export function getSlimCatalogue(): LoadedSlimCatalogue {
  const cat = getCatalogue();
  const imgMtime = getImageManifestMtime();
  if (cachedSlim && cachedImageMtime === imgMtime) return cachedSlim;

  const manifest = getImageManifest();
  cachedImageMtime = manifest.mtimeMs;
  cachedSlim = {
    generatedAt: cat.generatedAt,
    isSample: cat.isSample,
    items: cat.rackets.map((r) => toSlimRacket(r, manifest.byId.get(r.id) ?? null)),
    brands: cat.brands,
    years: cat.years,
    ukInStockCount: cat.ukInStockCount,
  };
  return cachedSlim;
}

export function getRacketById(id: string): Racket | undefined {
  return getCatalogue().rackets.find((r) => r.id === id);
}

export function getCatalogueReport(): CatalogueReport {
  const cat = getCatalogue();
  const sourceSet = new Set<string>();
  let totalListings = 0;
  let multiSourceFallback = 0;

  for (const r of cat.rackets) {
    for (const src of r.sources) sourceSet.add(src);
    totalListings += r.sources.length || 1;
    if (r.sources.length > 1) multiSourceFallback++;
  }

  let reportData: {
    rackets?: number;
    sourceListings?: number;
    byBrand?: Record<string, number>;
    withUkInStockPrice?: number;
    multiSource?: number;
  } | null = null;

  if (fs.existsSync(/*turbopackIgnore: true*/ REPORT_PATH)) {
    try {
      const raw = fs.readFileSync(/*turbopackIgnore: true*/ REPORT_PATH, "utf8");
      reportData = JSON.parse(raw);
    } catch {
      reportData = null;
    }
  }

  return {
    rackets: reportData?.rackets ?? cat.rackets.length,
    brands: reportData?.byBrand ? Object.keys(reportData.byBrand).length : cat.brands.length,
    sourcesCount: sourceSet.size,
    sourceListings: reportData?.sourceListings ?? totalListings,
    withUkInStockPrice: reportData?.withUkInStockPrice ?? cat.ukInStockCount,
    multiSource: reportData?.multiSource ?? multiSourceFallback,
    lastRunDate: cat.generatedAt,
  };
}
