// RacketBrief data contract. Written by Builder. The app (Neon) must consume this, not change it.
// Every spec field carries provenance. Unknown is a first-class value: never invent.

export type Shape = "round" | "teardrop" | "hybrid" | "diamond";
export type BalanceBand = "low" | "medium" | "mid_high" | "high";
export type FaceMaterial = "fibreglass" | "hybrid" | "carbon" | "aluminised_carbon";
export type CoreType = "foam_soft" | "eva_soft" | "eva_medium" | "eva_multi" | "eva_firm" | "eva" | "foam"; // "eva"/"foam" = material named, hardness not stated
export type Surface = "smooth" | "rough_3d" | "rough_sand";
export type Level = "beginner" | "intermediate" | "advanced" | "pro";
export type Audience = "unisex" | "women" | "junior";
export type Confidence = "published" | "retailer" | "inferred";

export interface Sourced<T> {
  value: T | null;            // null = unknown (not published by any source we read)
  source: string | null;      // source id, e.g. "pdhsports"
  url: string | null;         // page the value was read from
  checked: string | null;     // ISO date the page was fetched
  confidence: Confidence | null;
  conflict?: { value: T; source: string; url: string }[]; // other sources that disagree
  raw?: string;               // the words the value was read from
}

export interface PriceSnapshot {
  retailer: string;           // display name
  retailerId: string;
  priceGbp: number | null;    // null if the source price is not in GBP
  priceRaw: number;
  currency: string;
  inStock: boolean;
  url: string;                // plain link, no affiliate tag
  checked: string;            // ISO date
  shipsFrom: "UK" | "ES" | "unknown";
}

export interface Racket {
  id: string;                 // brand-model-year slug
  brand: string;
  model: string;              // cleaned model name without brand/year
  year: number | null;
  audience: Audience;
  titleSeen: string[];        // titles as seen at sources
  imageUrl: string | null;    // remote source image (dev preview only; see README licensing note)
  specs: {
    shape: Sourced<Shape>;
    balance: Sourced<BalanceBand>;
    weightMin: Sourced<number>;
    weightMax: Sourced<number>;
    face: Sourced<FaceMaterial>;
    carbonK: Sourced<number>;   // similarity only, never a stiffness formula
    core: Sourced<CoreType>;
    surface: Sourced<Surface>;
    level: Sourced<Level>;
    thicknessMm: Sourced<number>;
    statedFeel: Sourced<"soft" | "medium" | "hard">; // only when a source states it
    adjustableWeight: Sourced<boolean>;
  };
  prices: PriceSnapshot[];
  sources: string[];          // source ids that list this racket
}

// Computed by contract/feel.ts at build time
export interface FeelScores {
  power: number; control: number; manoeuvrability: number; comfort: number; grip: number; // 1..5
  touch: "soft" | "medium" | "firm" | null;
  confidence: "high" | "medium" | "low";
  missing: string[];          // spec keys that were unknown
  notes: string[];            // plain-English caveats
}
