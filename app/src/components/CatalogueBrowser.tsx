"use client";

import React, { useCallback, useMemo, useState, useSyncExternalStore } from "react";
import Link from "next/link";
import { usePathname, useSearchParams } from "next/navigation";
import styles from "./CatalogueBrowser.module.css";
import {
  ChevronLeft,
  ArrowUpRight,
  ChevronRight,
  LayoutGrid,
  List,
  RotateCcw,
  Search,
  SlidersHorizontal,
  X,
} from "lucide-react";
import type {
  Audience,
  BalanceBand,
  CoreType,
  FaceMaterial,
  Level,
  Shape,
  Surface,
} from "@engine/types";
import { cataloguePhoto, type CatalogueRacket } from "@/lib/slim";
import {
  AUDIENCE_LABEL,
  BALANCE_LABEL,
  BALANCE_SHORT,
  CORE_LABEL,
  FACE_LABEL,
  formatDateUk,
  formatPriceGbp,
  formatTouch,
  formatWeight,
  weightLabel,
  LEVEL_LABEL,
  SHAPE_LABEL,
  SURFACE_LABEL,
} from "@/lib/format";
import { RacketPhoto } from "./RacketPhoto";
import { CompareButton } from "./CompareButton";
import { ConflictBadge } from "./Badges";
import { SimilarRacketPhoto } from "./SimilarRacketPhoto";
import { ScaleValue } from "./ComparisonCells";
import { supportsAxis } from "@/lib/supportedAxes";

const PAGE_SIZE = 24;

type SortKey =
  | "featured"
  | "newest"
  | "name"
  | "price_asc"
  | "price_desc"
  | "power"
  | "control"
  | "comfort";
type ViewMode = "grid" | "list";

const SORT_OPTIONS: { value: SortKey; label: string }[] = [
  { value: "featured", label: "Featured" },
  { value: "newest", label: "Newest first" },
  { value: "name", label: "Name (A–Z)" },
  { value: "price_asc", label: "Price: low to high" },
  { value: "price_desc", label: "Price: high to low" },
  { value: "power", label: "Highest power" },
  { value: "control", label: "Highest control" },
  { value: "comfort", label: "Highest comfort" },
];

/**
 * Featured sort: groups by year descending, then within each year orders each brand's
 * rackets by documentedSpecs desc -> UK in-stock -> name, and interleaves brands round-robin
 * so the first screen immediately showcases diverse brands.
 */
function sortFeatured(items: CatalogueRacket[]): CatalogueRacket[] {
  const byYear = new Map<number, CatalogueRacket[]>();
  for (const r of items) {
    const y = r.year ?? 0;
    const bucket = byYear.get(y) ?? [];
    bucket.push(r);
    byYear.set(y, bucket);
  }

  const yearsDesc = [...byYear.keys()].sort((a, b) => b - a);
  const out: CatalogueRacket[] = [];

  for (const y of yearsDesc) {
    const yearItems = byYear.get(y)!;
    const byBrand = new Map<string, CatalogueRacket[]>();
    for (const r of yearItems) {
      const bList = byBrand.get(r.brand) ?? [];
      bList.push(r);
      byBrand.set(r.brand, bList);
    }

    // Sort each brand's rackets by documented specs desc, UK stock first, then model
    for (const list of byBrand.values()) {
      list.sort(
        (a, b) =>
          b.documentedSpecs - a.documentedSpecs ||
          Number(b.ukInStock) - Number(a.ukInStock) ||
          a.model.localeCompare(b.model)
      );
    }

    // Order brands in this year by their top racket's documentedSpecs desc, then catalogue depth, then name
    const brands = [...byBrand.keys()].sort((a, b) => {
      const topA = byBrand.get(a)![0];
      const topB = byBrand.get(b)![0];
      return (
        topB.documentedSpecs - topA.documentedSpecs ||
        Number(topB.ukInStock) - Number(topA.ukInStock) ||
        byBrand.get(b)!.length - byBrand.get(a)!.length ||
        a.localeCompare(b)
      );
    });

    // Round-robin interleave across brands
    let round = 0;
    let added = true;
    while (added) {
      added = false;
      for (const b of brands) {
        const list = byBrand.get(b)!;
        if (round < list.length) {
          out.push(list[round]);
          added = true;
        }
      }
      round++;
    }
  }

  return out;
}

function supportsEstimate(r: CatalogueRacket, axis: keyof CatalogueRacket["feel"]) {
  return supportsAxis(axis, {
    shape: { value: r.shape },
    face: { value: r.face },
    core: { value: r.core },
    statedFeel: { value: r.touch },
  });
}

// Native history updates do not fire popstate. Notify controlled inputs
// synchronously so rapid typing never waits on an App Router transition.
const FILTER_CHANGE = "rb-catalogue-filter";
function subscribeToFilters(notify: () => void) {
  window.addEventListener("popstate", notify);
  window.addEventListener(FILTER_CHANGE, notify);
  return () => {
    window.removeEventListener("popstate", notify);
    window.removeEventListener(FILTER_CHANGE, notify);
  };
}

function replaceFilters(pathname: string, params?: URLSearchParams) {
  const query = params?.toString();
  window.history.replaceState(null, "", query ? `${pathname}?${query}` : pathname);
  window.dispatchEvent(new Event(FILTER_CHANGE));
}

export function CatalogueBrowser({
  items,
  brands,
  years,
  generatedAt,
  isSample,
}: {
  items: CatalogueRacket[];
  brands: string[];
  years: number[];
  generatedAt: string;
  isSample: boolean;
}) {
  const pathname = usePathname();
  const url = useSearchParams();
  const query = useSyncExternalStore(
    subscribeToFilters,
    () => window.location.search.slice(1),
    () => url.toString()
  );
  const sp = new URLSearchParams(query);
  const [mobileFiltersOpen, setMobileFiltersOpen] = useState(false);
  const [viewMode, setViewMode] = useState<ViewMode>("grid");

  // URL-synced filter state (default sort = "featured")
  const q = sp.get("q") ?? "";
  const brand = sp.get("brand") ?? "";
  const year = sp.get("year") ?? "";
  const shape = (sp.get("shape") ?? "") as Shape | "";
  const balance = (sp.get("balance") ?? "") as BalanceBand | "";
  const wMin = sp.get("wMin") ?? "";
  const wMax = sp.get("wMax") ?? "";
  const face = (sp.get("face") ?? "") as FaceMaterial | "";
  const core = (sp.get("core") ?? "") as CoreType | "";
  const surface = (sp.get("surface") ?? "") as Surface | "";
  const level = (sp.get("level") ?? "") as Level | "";
  const audience = (sp.get("audience") ?? "") as Audience | "";
  const pMin = sp.get("pMin") ?? "";
  const pMax = sp.get("pMax") ?? "";
  const ukStock = sp.get("ukStock") === "1";
  const touch = (sp.get("touch") ?? "") as "soft" | "medium" | "firm" | "";
  const sort = ((sp.get("sort") as SortKey) || "featured") as SortKey;
  const page = Math.max(1, Math.floor(Number(sp.get("page")) || 1));

  const setParams = useCallback(
    (updates: Record<string, string | null>, resetPage = true) => {
      const next = new URLSearchParams(window.location.search);
      for (const [k, v] of Object.entries(updates)) {
        if (v == null || v === "") next.delete(k);
        else next.set(k, v);
      }
      if (resetPage) next.delete("page");
      replaceFilters(pathname, next);
    },
    [pathname]
  );

  const clearAll = () => replaceFilters(pathname);

  const changePage = (next: number) => {
    setParams({ page: String(next) }, false);
    document.getElementById("catalogue-count")?.focus();
  };

  const filtered = useMemo(() => {
    const queryLower = q.trim().toLowerCase();
    const tokens = queryLower ? queryLower.split(/\s+/).filter(Boolean) : [];
    const minWeightNum = wMin ? Number(wMin) : null;
    const maxWeightNum = wMax ? Number(wMax) : null;
    const minPriceNum = pMin ? Number(pMin) : null;
    const maxPriceNum = pMax ? Number(pMax) : null;
    const yearNum = year ? Number(year) : null;

    const list = items.filter((r) => {
      if (tokens.length) {
        const hay = `${r.brand} ${r.model} ${r.year ?? ""}`.toLowerCase();
        for (const tok of tokens) {
          if (!hay.includes(tok)) return false;
        }
      }
      if (brand && r.brand !== brand) return false;
      if (yearNum != null && r.year !== yearNum) return false;
      if (shape && r.shape !== shape) return false;
      if (balance && r.balance !== balance) return false;
      if (face && r.face !== face) return false;
      if (core && r.core !== core) return false;
      if (surface && r.surface !== surface) return false;
      if (level && r.level !== level) return false;
      if (audience && r.audience !== audience) return false;
      if (touch && r.touch !== touch) return false;
      if (ukStock && !r.ukInStock) return false;

      if (minWeightNum != null) {
        const w = r.weightMax ?? r.weightMid ?? r.weightMin;
        if (w == null || w < minWeightNum) return false;
      }
      if (maxWeightNum != null) {
        const w = r.weightMin ?? r.weightMid ?? r.weightMax;
        if (w == null || w > maxWeightNum) return false;
      }
      if (minPriceNum != null) {
        if (r.bestPriceGbp == null || r.bestPriceGbp < minPriceNum) return false;
      }
      if (maxPriceNum != null) {
        if (r.bestPriceGbp == null || r.bestPriceGbp > maxPriceNum) return false;
      }
      return true;
    });

    if (sort === "featured") {
      return sortFeatured(list);
    }

    list.sort((a, b) => {
      switch (sort) {
        case "name":
          return (
            a.brand.localeCompare(b.brand) ||
            a.model.localeCompare(b.model) ||
            (b.year ?? 0) - (a.year ?? 0)
          );
        case "price_asc":
          return (a.bestPriceGbp ?? 9e9) - (b.bestPriceGbp ?? 9e9) || a.brand.localeCompare(b.brand);
        case "price_desc":
          return (b.bestPriceGbp ?? -1) - (a.bestPriceGbp ?? -1) || a.brand.localeCompare(b.brand);
        case "power":
        case "control":
        case "comfort": {
          // Don't sort a hidden, neutral engine fallback above a supported score.
          const left = supportsEstimate(a, sort) ? a.feel[sort] : -1;
          const right = supportsEstimate(b, sort) ? b.feel[sort] : -1;
          return right - left || b.documentedSpecs - a.documentedSpecs;
        }
        case "newest":
        default:
          return (
            (b.year ?? 0) - (a.year ?? 0) ||
            b.documentedSpecs - a.documentedSpecs ||
            Number(b.ukInStock) - Number(a.ukInStock) ||
            a.brand.localeCompare(b.brand) ||
            a.model.localeCompare(b.model)
          );
      }
    });

    return list;
  }, [
    audience,
    balance,
    brand,
    core,
    face,
    items,
    level,
    pMax,
    pMin,
    q,
    shape,
    sort,
    surface,
    touch,
    ukStock,
    wMax,
    wMin,
    year,
  ]);

  const totalPages = Math.max(1, Math.ceil(filtered.length / PAGE_SIZE));
  const safePage = Math.min(page, totalPages);
  const pageItems = useMemo(() => {
    const start = (safePage - 1) * PAGE_SIZE;
    return filtered.slice(start, start + PAGE_SIZE);
  }, [filtered, safePage]);

  const activeChips: { label: string; clear: () => void }[] = [];
  if (q) activeChips.push({ label: `Search: "${q}"`, clear: () => setParams({ q: null }) });
  if (brand) activeChips.push({ label: `Brand: ${brand}`, clear: () => setParams({ brand: null }) });
  if (year) activeChips.push({ label: `Year: ${year}`, clear: () => setParams({ year: null }) });
  if (shape)
    activeChips.push({
      label: `Shape: ${SHAPE_LABEL[shape]}`,
      clear: () => setParams({ shape: null }),
    });
  if (balance)
    activeChips.push({
      label: `Balance: ${BALANCE_SHORT[balance]}`,
      clear: () => setParams({ balance: null }),
    });
  if (wMin || wMax)
    activeChips.push({
      label: `Weight: ${wMin || "any"}–${wMax || "any"}g`,
      clear: () => setParams({ wMin: null, wMax: null }),
    });
  if (face)
    activeChips.push({ label: `Face: ${FACE_LABEL[face]}`, clear: () => setParams({ face: null }) });
  if (core)
    activeChips.push({ label: `Core: ${CORE_LABEL[core]}`, clear: () => setParams({ core: null }) });
  if (surface)
    activeChips.push({
      label: `Surface: ${SURFACE_LABEL[surface]}`,
      clear: () => setParams({ surface: null }),
    });
  if (level)
    activeChips.push({
      label: `Level: ${LEVEL_LABEL[level]}`,
      clear: () => setParams({ level: null }),
    });
  if (audience)
    activeChips.push({
      label: `Audience: ${AUDIENCE_LABEL[audience]}`,
      clear: () => setParams({ audience: null }),
    });
  if (touch)
    activeChips.push({ label: formatTouch(touch), clear: () => setParams({ touch: null }) });
  if (pMin || pMax)
    activeChips.push({
      label: `Price: £${pMin || "0"}–£${pMax || "any"}`,
      clear: () => setParams({ pMin: null, pMax: null }),
    });
  if (ukStock)
    activeChips.push({ label: "UK in stock", clear: () => setParams({ ukStock: null }) });

  const filterForm = (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <h2 className="font-display text-base font-bold text-[var(--ink)]">Filters</h2>
        {activeChips.length > 0 && (
          <button
            type="button"
            onClick={clearAll}
            className="inline-flex items-center gap-1 text-xs font-semibold text-[var(--accent)] hover:underline cursor-pointer"
          >
            <RotateCcw className="h-3 w-3" />
            Reset all
          </button>
        )}
      </div>

      {/* UK In Stock Toggle */}
      <label className="flex items-center justify-between gap-3 rounded-xl border border-[var(--border)] bg-[var(--bg)] px-3.5 py-2.5 text-xs font-semibold text-[var(--ink)] cursor-pointer">
        <span>UK in stock only</span>
        <input
          type="checkbox"
          checked={ukStock}
          onChange={(e) => setParams({ ukStock: e.target.checked ? "1" : null })}
          className="h-4 w-4 accent-[var(--accent)]"
        />
      </label>

      <FilterSelect
        label="Brand"
        value={brand}
        onChange={(v) => setParams({ brand: v || null })}
        options={brands.map((b) => ({ value: b, label: b }))}
      />

      <FilterSelect
        label="Year"
        value={year}
        onChange={(v) => setParams({ year: v || null })}
        options={years.map((y) => ({ value: String(y), label: String(y) }))}
      />

      <FilterSelect
        label="Shape"
        value={shape}
        onChange={(v) => setParams({ shape: v || null })}
        options={(Object.keys(SHAPE_LABEL) as Shape[]).map((k) => ({
          value: k,
          label: SHAPE_LABEL[k],
        }))}
      />

      <FilterSelect
        label="Balance"
        value={balance}
        onChange={(v) => setParams({ balance: v || null })}
        options={(Object.keys(BALANCE_LABEL) as BalanceBand[]).map((k) => ({
          value: k,
          label: BALANCE_LABEL[k],
        }))}
      />

      <FilterSelect
        label="Touch"
        value={touch}
        onChange={(v) => setParams({ touch: v || null })}
        options={[
          { value: "soft", label: "Soft touch" },
          { value: "medium", label: "Medium touch" },
          { value: "firm", label: "Firm touch" },
        ]}
      />

      {/* Price range */}
      <div className="space-y-1.5">
        <span className="block text-xs font-semibold text-[var(--ink-muted)]">Price (£ GBP)</span>
        <div className="grid grid-cols-2 gap-2">
          <input
            type="number"
            inputMode="numeric"
            min={0}
            placeholder="Min £"
            aria-label="Minimum price in pounds"
            value={pMin}
            onChange={(e) => setParams({ pMin: e.target.value || null })}
            className="w-full rounded-xl border border-[var(--border-strong)] bg-[var(--bg)] px-3 py-2 font-mono-num text-xs text-[var(--ink)] placeholder:text-[var(--ink-faint)]"
          />
          <input
            type="number"
            inputMode="numeric"
            min={0}
            placeholder="Max £"
            aria-label="Maximum price in pounds"
            value={pMax}
            onChange={(e) => setParams({ pMax: e.target.value || null })}
            className="w-full rounded-xl border border-[var(--border-strong)] bg-[var(--bg)] px-3 py-2 font-mono-num text-xs text-[var(--ink)] placeholder:text-[var(--ink-faint)]"
          />
        </div>
      </div>

      {/* Weight range */}
      <div className="space-y-1.5">
        <span className="block text-xs font-semibold text-[var(--ink-muted)]">Weight (grams)</span>
        <div className="grid grid-cols-2 gap-2">
          <input
            type="number"
            inputMode="numeric"
            min={300}
            max={410}
            placeholder="Min g"
            aria-label="Minimum weight in grams"
            value={wMin}
            onChange={(e) => setParams({ wMin: e.target.value || null })}
            className="w-full rounded-xl border border-[var(--border-strong)] bg-[var(--bg)] px-3 py-2 font-mono-num text-xs text-[var(--ink)] placeholder:text-[var(--ink-faint)]"
          />
          <input
            type="number"
            inputMode="numeric"
            min={300}
            max={410}
            placeholder="Max g"
            aria-label="Maximum weight in grams"
            value={wMax}
            onChange={(e) => setParams({ wMax: e.target.value || null })}
            className="w-full rounded-xl border border-[var(--border-strong)] bg-[var(--bg)] px-3 py-2 font-mono-num text-xs text-[var(--ink)] placeholder:text-[var(--ink-faint)]"
          />
        </div>
      </div>

      <FilterSelect
        label="Face material"
        value={face}
        onChange={(v) => setParams({ face: v || null })}
        options={(Object.keys(FACE_LABEL) as FaceMaterial[]).map((k) => ({
          value: k,
          label: FACE_LABEL[k],
        }))}
      />

      <FilterSelect
        label="Core"
        value={core}
        onChange={(v) => setParams({ core: v || null })}
        options={(Object.keys(CORE_LABEL) as CoreType[]).map((k) => ({
          value: k,
          label: CORE_LABEL[k],
        }))}
      />

      <FilterSelect
        label="Surface finish"
        value={surface}
        onChange={(v) => setParams({ surface: v || null })}
        options={(Object.keys(SURFACE_LABEL) as Surface[]).map((k) => ({
          value: k,
          label: SURFACE_LABEL[k],
        }))}
      />

      <FilterSelect
        label="Intended level"
        value={level}
        onChange={(v) => setParams({ level: v || null })}
        options={(Object.keys(LEVEL_LABEL) as Level[]).map((k) => ({
          value: k,
          label: LEVEL_LABEL[k],
        }))}
      />

      <FilterSelect
        label="Audience"
        value={audience}
        onChange={(v) => setParams({ audience: v || null })}
        options={(Object.keys(AUDIENCE_LABEL) as Audience[]).map((k) => ({
          value: k,
          label: AUDIENCE_LABEL[k],
        }))}
      />
    </div>
  );

  return (
    <div className={styles.wrap}>
      <div className={styles.heading}>
        <h1>Browse all padel rackets</h1>
        <span>UK stock · {formatDateUk(generatedAt)}{isSample && " (sample preview)"}</span>
        <Link href="/find/upgrade">Take the quiz <ArrowUpRight size={16} aria-hidden /></Link>
      </div>

      {/* Top Search, Sort & View Toggle Toolbar */}
      <div className={styles.toolbar}>
        <div className="relative flex-1">
          <Search
            className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-[var(--ink-faint)]"
            aria-hidden="true"
          />
          <input
            type="search"
            value={q}
            onChange={(e) => setParams({ q: e.target.value || null })}
            placeholder="Brand, model or year"
            aria-label="Search padel rackets"
            className="w-full rounded-2xl border border-[var(--border-strong)] bg-[var(--bg-elevated)] py-2.5 pl-10 pr-10 text-sm text-[var(--ink)] placeholder:text-[var(--ink-faint)] focus:border-[var(--accent)] focus:outline-none"
          />
          {q && (
            <button
              type="button"
              onClick={() => setParams({ q: null })}
              aria-label="Clear search"
              className="absolute right-3 top-1/2 -translate-y-1/2 rounded-lg p-1 text-[var(--ink-muted)] hover:bg-[var(--bg-subtle)] cursor-pointer"
            >
              <X className="h-4 w-4" />
            </button>
          )}
        </div>

        <div className="flex min-w-0 items-center gap-2">
          <button
            type="button"
            onClick={() => setMobileFiltersOpen((o) => !o)}
            aria-expanded={mobileFiltersOpen}
            className="inline-flex lg:hidden items-center gap-1.5 rounded-xl border border-[var(--border-strong)] bg-[var(--bg-elevated)] px-3 py-2 text-xs font-semibold text-[var(--ink)] cursor-pointer"
          >
            <SlidersHorizontal className="h-3.5 w-3.5" aria-hidden="true" />
            Filters{activeChips.length > 0 ? ` (${activeChips.length})` : ""}
          </button>

          <label className="flex min-w-0 flex-1 items-center gap-1.5 rounded-xl border border-[var(--border-strong)] bg-[var(--bg-elevated)] px-3 py-2 text-xs">
            <span className="hidden shrink-0 font-semibold text-[var(--ink-muted)] sm:inline">Sort</span>
            <select
              value={sort}
              onChange={(e) =>
                setParams({ sort: e.target.value === "featured" ? null : e.target.value })
              }
              aria-label="Sort rackets"
              className="min-w-0 w-full bg-transparent font-semibold text-[var(--ink)] focus:outline-none cursor-pointer"
            >
              {SORT_OPTIONS.map((opt) => (
                <option
                  key={opt.value}
                  value={opt.value}
                  className="bg-[var(--bg-elevated)] text-[var(--ink)]"
                >
                  {opt.label}
                </option>
              ))}
            </select>
          </label>

          {/* Compact Grid / List View Toggle */}
          <div
            role="group"
            aria-label="Catalogue layout view"
            className="inline-flex rounded-xl border border-[var(--border-strong)] bg-[var(--bg-elevated)] p-0.5"
          >
            <button
              type="button"
              onClick={() => setViewMode("grid")}
              aria-pressed={viewMode === "grid"}
              aria-label="Grid view"
              title="Grid view"
              className={`inline-flex h-8 w-8 items-center justify-center rounded-lg transition cursor-pointer ${
                viewMode === "grid"
                  ? "bg-[var(--volt)] text-[var(--volt-ink)]"
                  : "text-[var(--ink-muted)] hover:text-[var(--ink)]"
              }`}
            >
              <LayoutGrid className="h-4 w-4" aria-hidden="true" />
            </button>
            <button
              type="button"
              onClick={() => setViewMode("list")}
              aria-pressed={viewMode === "list"}
              aria-label="List view"
              title="List view"
              className={`inline-flex h-8 w-8 items-center justify-center rounded-lg transition cursor-pointer ${
                viewMode === "list"
                  ? "bg-[var(--volt)] text-[var(--volt-ink)]"
                  : "text-[var(--ink-muted)] hover:text-[var(--ink)]"
              }`}
            >
              <List className="h-4 w-4" aria-hidden="true" />
            </button>
          </div>
        </div>
      </div>

      {/* Mobile collapsible filters */}
      {mobileFiltersOpen && (
        <div className={`${styles.filters} mt-4 lg:hidden`}>
          {filterForm}
          <button type="button" onClick={() => {
            setMobileFiltersOpen(false);
            document.getElementById("catalogue-count")?.focus();
          }} className="mt-4 w-full rounded-full bg-[var(--volt)] py-3 text-sm font-bold text-[var(--volt-ink)]">
            Show {filtered.length} {filtered.length === 1 ? "racket" : "rackets"}
          </button>
        </div>
      )}

      {/* Main Content Grid */}
      <div className="mt-5 grid gap-6 lg:grid-cols-12">
        {/* Desktop Sidebar Filters */}
        <aside className="hidden lg:block lg:col-span-3">
          <div className={`${styles.filters} sticky top-20 max-h-[calc(100dvh-6rem)] overflow-y-auto`}>
            {filterForm}
          </div>
        </aside>

        {/* Results Grid / List */}
        <div className="min-w-0 lg:col-span-9 space-y-4">
          {/* Result count & Active chips */}
          <div className="flex flex-wrap items-center justify-between gap-2">
            <p id="catalogue-count" tabIndex={-1} className="scroll-mt-20 text-sm font-medium" aria-live="polite">
              <strong>{filtered.length}</strong>
              {filtered.length !== items.length && ` of ${items.length}`} {items.length === 1 ? "racket" : "rackets"}
            </p>
            {totalPages > 1 && (
              <span className="font-mono-num text-xs text-[var(--ink-faint)]">
                Page {safePage} of {totalPages}
              </span>
            )}
          </div>

          {activeChips.length > 0 && (
            <div className="flex flex-wrap items-center gap-1.5">
              {activeChips.map((chip) => (
                <button
                  key={chip.label}
                  type="button"
                  onClick={chip.clear}
                  className="inline-flex items-center gap-1 rounded-full border border-[var(--border-strong)] bg-[var(--bg-elevated)] px-2.5 py-1 text-xs font-medium text-[var(--ink)] hover:border-[var(--ink)]/40 cursor-pointer"
                >
                  {chip.label}
                  <X className="h-3 w-3 text-[var(--ink-faint)]" />
                </button>
              ))}
            </div>
          )}

          {pageItems.length === 0 ? (
            <div className="rounded-3xl rb-card p-10 text-center space-y-3">
              <h2 className="font-display text-xl font-bold text-[var(--ink)]">
                No rackets match those filters
              </h2>
              <p className="text-sm text-[var(--ink-muted)]">
                Try clearing a spec filter or broadening your weight/price band.
              </p>
              <button
                type="button"
                onClick={clearAll}
                className="inline-flex items-center gap-1.5 rounded-xl bg-[var(--volt)] px-4 py-2.5 text-xs font-bold text-[var(--volt-ink)] cursor-pointer"
              >
                <RotateCcw className="h-3.5 w-3.5" />
                Reset filters
              </button>
            </div>
          ) : (
            <div className={styles.items} data-view={viewMode}>
              {pageItems.map((r, i) => (
                <CatalogueCard key={r.id} item={r} priority={i === 0} />
              ))}
            </div>
          )}

          {/* Pagination */}
          {totalPages > 1 && (
            <nav
              aria-label="Catalogue pagination"
              className="flex items-center justify-center gap-1 pt-4"
            >
              <button
                type="button"
                disabled={safePage <= 1}
                onClick={() => changePage(safePage - 1)}
                className="inline-flex items-center gap-1 rounded-xl border border-[var(--border-strong)] bg-[var(--bg-elevated)] px-3.5 py-2 text-xs font-semibold text-[var(--ink)] disabled:opacity-40 cursor-pointer"
              >
                <ChevronLeft className="h-4 w-4" />
                Previous
              </button>
              <span className="px-1 font-mono-num text-xs font-semibold text-[var(--ink-muted)]">
                {safePage} / {totalPages}
              </span>
              <button
                type="button"
                disabled={safePage >= totalPages}
                onClick={() => changePage(safePage + 1)}
                className="inline-flex items-center gap-1 rounded-xl border border-[var(--border-strong)] bg-[var(--bg-elevated)] px-3.5 py-2 text-xs font-semibold text-[var(--ink)] disabled:opacity-40 cursor-pointer"
              >
                Next
                <ChevronRight className="h-4 w-4" />
              </button>
            </nav>
          )}
        </div>
      </div>
    </div>
  );
}

function FilterSelect({
  label,
  value,
  onChange,
  options,
}: {
  label: string;
  value: string;
  onChange: (next: string) => void;
  options: { value: string; label: string }[];
}) {
  return (
    <label className="block space-y-1.5">
      <span className="block text-xs font-semibold text-[var(--ink-muted)]">{label}</span>
      <select
        value={value}
        onChange={(e) => onChange(e.target.value)}
        className="w-full rounded-xl border border-[var(--border-strong)] bg-[var(--bg)] px-3 py-2 text-xs font-medium text-[var(--ink)] focus:border-[var(--accent)] focus:outline-none cursor-pointer"
      >
        <option value="">Any</option>
        {options.map((opt) => (
          <option key={opt.value} value={opt.value}>
            {opt.label}
          </option>
        ))}
      </select>
    </label>
  );
}

function CatalogueCard({ item, priority }: { item: CatalogueRacket; priority: boolean }) {
  const r = { ...item, photo: cataloguePhoto(item) };
  const singleBound = (r.weightMin == null) !== (r.weightMax == null);
  const label = singleBound ? `${weightLabel(r.weightMin, r.weightMax)} ` : "";
  const weight = r.weightMin == null && r.weightMax == null ? null : label + formatWeight(r.weightMin, r.weightMax);
  const attributes = [
    r.shape && SHAPE_LABEL[r.shape],
    weight ?? (r.balance && BALANCE_SHORT[r.balance]),
  ].filter(Boolean);
  const axes = (["power", "control", "comfort"] as const).filter((key) => supportsEstimate(r, key));

  return (
    <article>
      <Link href={`/rackets/${r.id}`} prefetch={false}>
        <div className={styles.photo}>
          {priority ? <RacketPhoto {...r} variant="compare" bare priority /> : (
            <SimilarRacketPhoto entry={r} className="absolute inset-0" />
          )}
        </div>
        <div className={styles.info}>
          <div className={styles.brand} data-testid="catalogue-brand">{r.brand}{r.year && ` · ${r.year}`}</div>
          <h2>{r.model}</h2>
          {attributes.length > 0 && <p>{attributes.join(" · ")}</p>}
        </div>
        <strong>{r.bestPriceGbp == null ? "No UK stock" : formatPriceGbp(r.bestPriceGbp)}</strong>
        {r.hasConflict && <div className={styles.conflict}><ConflictBadge /></div>}
      </Link>
      <CompareButton iconOnly entry={r} />
      {(axes.length > 0 || r.touch) && (
        <details className="rb-details">
          <summary>Estimated feel</summary>
          {r.touch && <p>{formatTouch(r.touch)}</p>}
          {axes.map((key) => (
            <div key={key}>
              <span className="capitalize">{key}</span>
              <ScaleValue score={r.feel[key]} />
            </div>
          ))}
        </details>
      )}
    </article>
  );
}
