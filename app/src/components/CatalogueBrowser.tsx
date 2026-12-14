"use client";

import React, { useCallback, useMemo, useState } from "react";
import Link from "next/link";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { AnimatePresence, motion } from "motion/react";
import {
  ChevronLeft,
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
import type { CatalogueRacket } from "@/lib/slim";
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
  LEVEL_LABEL,
  SHAPE_LABEL,
  SURFACE_LABEL,
} from "@/lib/format";
import { RacketPhoto } from "./RacketPhoto";
import { CompareButton } from "./CompareButton";
import { ConflictBadge } from "./Badges";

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
  const router = useRouter();
  const pathname = usePathname();
  const sp = useSearchParams();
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
  const page = Math.max(1, Number(sp.get("page") ?? "1") || 1);

  const setParams = useCallback(
    (updates: Record<string, string | null>, resetPage = true) => {
      const next = new URLSearchParams(sp.toString());
      for (const [k, v] of Object.entries(updates)) {
        if (v == null || v === "") next.delete(k);
        else next.set(k, v);
      }
      if (resetPage) next.delete("page");
      const qs = next.toString();
      router.replace(qs ? `${pathname}?${qs}` : pathname, { scroll: false });
    },
    [pathname, router, sp]
  );

  const clearAll = () => {
    router.replace(pathname, { scroll: false });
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
          return b.feel.power - a.feel.power || b.documentedSpecs - a.documentedSpecs;
        case "control":
          return b.feel.control - a.feel.control || b.documentedSpecs - a.documentedSpecs;
        case "comfort":
          return b.feel.comfort - a.feel.comfort || b.documentedSpecs - a.documentedSpecs;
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
    <div className="mx-auto max-w-6xl px-4 py-6 sm:px-6 sm:py-10">
      {/* Header */}
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <p className="text-xs font-semibold uppercase tracking-[0.14em] text-[var(--accent)]">
            UK Catalogue · Checked {formatDateUk(generatedAt)}
            {isSample ? " (sample preview)" : ""}
          </p>
          <h1 className="mt-1 font-display text-2xl font-extrabold text-[var(--ink)] sm:text-4xl">
            Browse all padel rackets
          </h1>
          <p className="mt-1 text-xs text-[var(--ink-muted)] sm:text-sm">
            Filter by published geometry, materials, touch and UK price. Every filter updates your
            URL.
          </p>
        </div>

        <Link
          href="/find/upgrade"
          className="inline-flex items-center gap-1.5 rounded-xl bg-[var(--volt)] px-4 py-2 text-xs font-bold text-[var(--volt-ink)] hover:bg-[var(--volt-hover)]"
        >
          Not sure? Take the quiz →
        </Link>
      </div>

      {/* Top Search, Sort & View Toggle Toolbar */}
      <div className="mt-5 flex flex-col gap-2.5 sm:flex-row sm:items-center">
        <div className="relative flex-1">
          <Search
            className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-[var(--ink-faint)]"
            aria-hidden="true"
          />
          <input
            type="search"
            value={q}
            onChange={(e) => setParams({ q: e.target.value || null })}
            placeholder="Search brand, model or year..."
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

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => setMobileFiltersOpen((o) => !o)}
            aria-expanded={mobileFiltersOpen}
            className="inline-flex lg:hidden items-center gap-1.5 rounded-xl border border-[var(--border-strong)] bg-[var(--bg-elevated)] px-3 py-2 text-xs font-semibold text-[var(--ink)] cursor-pointer"
          >
            <SlidersHorizontal className="h-3.5 w-3.5" aria-hidden="true" />
            Filters{activeChips.length > 0 ? ` (${activeChips.length})` : ""}
          </button>

          <label className="flex flex-1 sm:flex-initial items-center gap-1.5 rounded-xl border border-[var(--border-strong)] bg-[var(--bg-elevated)] px-3 py-2 text-xs">
            <span className="font-semibold text-[var(--ink-muted)] shrink-0">Sort:</span>
            <select
              value={sort}
              onChange={(e) =>
                setParams({ sort: e.target.value === "featured" ? null : e.target.value })
              }
              aria-label="Sort rackets"
              className="w-full bg-transparent font-semibold text-[var(--ink)] focus:outline-none cursor-pointer"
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
      <AnimatePresence>
        {mobileFiltersOpen && (
          <motion.div
            initial={{ height: 0, opacity: 0 }}
            animate={{ height: "auto", opacity: 1 }}
            exit={{ height: 0, opacity: 0 }}
            className="mt-4 overflow-hidden lg:hidden"
          >
            <div className="rounded-3xl rb-card p-5">{filterForm}</div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Main Content Grid */}
      <div className="mt-5 grid gap-6 lg:grid-cols-12">
        {/* Desktop Sidebar Filters */}
        <aside className="hidden lg:block lg:col-span-3">
          <div className="sticky top-20 max-h-[calc(100dvh-6rem)] overflow-y-auto rounded-3xl rb-card p-5">
            {filterForm}
          </div>
        </aside>

        {/* Results Grid / List */}
        <div className="lg:col-span-9 space-y-4">
          {/* Result count & Active chips */}
          <div className="flex flex-wrap items-center justify-between gap-2">
            <p className="text-xs sm:text-sm font-medium text-[var(--ink-muted)]" aria-live="polite">
              Showing{" "}
              <span className="font-mono-num font-bold text-[var(--ink)]">{filtered.length}</span>{" "}
              of{" "}
              <span className="font-mono-num font-semibold text-[var(--ink)]">{items.length}</span>{" "}
              {items.length === 1 ? "racket" : "rackets"}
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
          ) : viewMode === "list" ? (
            <div className="space-y-2.5">
              {pageItems.map((r) => {
                const topChips = [
                  r.shape ? SHAPE_LABEL[r.shape] : "Shape: not published",
                  r.weightMin != null || r.weightMax != null
                    ? formatWeight(r.weightMin, r.weightMax)
                    : r.balance
                      ? BALANCE_SHORT[r.balance]
                      : null,
                  r.touch ? formatTouch(r.touch) : null,
                ].filter(Boolean) as string[];

                return (
                  <article
                    key={r.id}
                    className="relative flex items-center justify-between gap-3 rounded-2xl rb-card rb-card-glow p-3 sm:p-4"
                  >
                    <Link
                      href={`/rackets/${r.id}`}
                      className="flex items-center gap-3 min-w-0 flex-1"
                    >
                      <RacketPhoto
                        brand={r.brand}
                        model={r.model}
                        year={r.year}
                        photo={r.photo}
                        variant="sm"
                        className="h-16 w-16 shrink-0"
                      />
                      <div className="min-w-0 flex-1">
                        <div className="text-[10px] sm:text-[11px] font-bold uppercase tracking-[0.1em] text-[var(--ink-faint)]">
                          {r.brand} {r.year ? `· ${r.year}` : ""}
                        </div>
                        <div className="line-clamp-2 font-display text-sm sm:text-base font-extrabold leading-snug text-[var(--ink)]">
                          {r.model}
                        </div>
                        <div className="mt-1 flex flex-wrap gap-1">
                          {topChips.slice(0, 3).map((chip) => (
                            <span
                              key={chip}
                              className="rounded-full bg-[var(--bg-subtle)] px-2 py-0.5 text-[10px] sm:text-[11px] font-medium text-[var(--ink-muted)]"
                            >
                              {chip}
                            </span>
                          ))}
                        </div>
                      </div>
                    </Link>

                    <div className="flex items-center gap-2.5 shrink-0">
                      <div className="text-right">
                        <div className="font-mono-num text-sm sm:text-base font-extrabold text-[var(--ink)]">
                          {r.bestPriceGbp != null ? formatPriceGbp(r.bestPriceGbp) : "—"}
                        </div>
                        <div className="text-[10px] text-[var(--ink-faint)]">
                          {r.ukInStock ? "UK in stock" : "No UK stock"}
                        </div>
                      </div>
                      <CompareButton
                        iconOnly
                        entry={{
                          id: r.id,
                          brand: r.brand,
                          model: r.model,
                          year: r.year,
                          photo: r.photo,
                        }}
                      />
                    </div>
                  </article>
                );
              })}
            </div>
          ) : (
            /* Default 2-column compact grid on mobile (whole card taps to /rackets/[id], Compare is crisp icon button) */
            <div className="grid grid-cols-2 gap-2.5 sm:gap-4 xl:grid-cols-3">
              {pageItems.map((r) => {
                const topThreeChips = [
                  r.shape ? SHAPE_LABEL[r.shape] : "Shape: not published",
                  r.weightMin != null || r.weightMax != null
                    ? formatWeight(r.weightMin, r.weightMax)
                    : r.balance
                      ? BALANCE_SHORT[r.balance]
                      : null,
                  r.touch ? formatTouch(r.touch) : null,
                ].filter(Boolean) as string[];

                return (
                  <div key={r.id} className="h-full">
                    <article className="group relative flex h-full flex-col justify-between rounded-2xl sm:rounded-3xl rb-card rb-card-glow p-3 sm:p-4 hover:-translate-y-1">
                      {/* Compare icon button positioned cleanly top-right above card link */}
                      <div className="absolute right-4 top-4 z-20 sm:right-5 sm:top-5">
                        <CompareButton
                          iconOnly
                          entry={{
                            id: r.id,
                            brand: r.brand,
                            model: r.model,
                            year: r.year,
                            photo: r.photo,
                          }}
                        />
                      </div>

                      {/* Whole card acts as the tap target to /rackets/[id] */}
                      <Link
                        href={`/rackets/${r.id}`}
                        className="flex h-full flex-col justify-between focus-visible:rounded-2xl"
                      >
                        <div>
                          <div className="mb-3 overflow-hidden rounded-xl sm:rounded-2xl [&_img]:transition-transform [&_img]:duration-300 group-hover:[&_img]:scale-[1.04]">
                            <RacketPhoto
                              brand={r.brand}
                              model={r.model}
                              year={r.year}
                              photo={r.photo}
                              variant="card"
                            />
                          </div>

                          <div className="min-w-0">
                            <div className="text-[10px] sm:text-[11px] font-bold uppercase tracking-[0.1em] text-[var(--ink-faint)] truncate">
                              {r.brand} {r.year ? `· ${r.year}` : ""}
                            </div>
                            <h2 className="mt-0.5 line-clamp-2 font-display text-xs sm:text-base font-extrabold leading-snug text-[var(--ink)] group-hover:text-[var(--accent)] transition-colors">
                              {r.model}
                            </h2>
                          </div>

                          <div className="mt-1.5 flex items-baseline justify-between gap-1">
                            <span className="font-mono-num text-sm sm:text-base font-extrabold text-[var(--ink)]">
                              {r.bestPriceGbp != null ? formatPriceGbp(r.bestPriceGbp) : "—"}
                            </span>
                            <span className="text-[10px] font-medium text-[var(--ink-faint)] truncate">
                              {r.ukInStock ? "UK stock" : "Out"}
                            </span>
                          </div>

                          {/* Up to 2 crisp chips */}
                          <div className="mt-2 flex flex-wrap gap-1">
                            {topThreeChips.slice(0, 2).map((chip) => (
                              <span
                                key={chip}
                                className="rounded-full bg-[var(--bg-subtle)] px-2 py-0.5 text-[10px] sm:text-[11px] font-medium text-[var(--ink-muted)]"
                              >
                                {chip}
                              </span>
                            ))}
                          </div>

                          {r.hasConflict && (
                            <div className="mt-2 hidden sm:block">
                              <ConflictBadge />
                            </div>
                          )}
                        </div>

                        {/* Compact 3-stat mini feel bar on desktop */}
                        <div className="mt-3 hidden sm:grid grid-cols-3 gap-1.5 rounded-2xl bg-[var(--bg-subtle)]/45 p-2 text-center">
                          <div>
                            <div className="text-[10px] font-medium text-[var(--ink-faint)]">
                              Power
                            </div>
                            <div className="font-mono-num text-xs font-bold text-[var(--ink)]">
                              {r.feel.power}/5
                            </div>
                          </div>
                          <div>
                            <div className="text-[10px] font-medium text-[var(--ink-faint)]">
                              Control
                            </div>
                            <div className="font-mono-num text-xs font-bold text-[var(--ink)]">
                              {r.feel.control}/5
                            </div>
                          </div>
                          <div>
                            <div className="text-[10px] font-medium text-[var(--ink-faint)]">
                              Comfort
                            </div>
                            <div className="font-mono-num text-xs font-bold text-[var(--ink)]">
                              {r.feel.comfort}/5
                            </div>
                          </div>
                        </div>
                      </Link>
                    </article>
                  </div>
                );
              })}
            </div>
          )}

          {/* Pagination */}
          {totalPages > 1 && (
            <nav
              aria-label="Catalogue pagination"
              className="flex items-center justify-center gap-2 pt-4"
            >
              <button
                type="button"
                disabled={safePage <= 1}
                onClick={() => setParams({ page: String(safePage - 1) }, false)}
                className="inline-flex items-center gap-1 rounded-xl border border-[var(--border-strong)] bg-[var(--bg-elevated)] px-3.5 py-2 text-xs font-semibold text-[var(--ink)] disabled:opacity-40 cursor-pointer"
              >
                <ChevronLeft className="h-4 w-4" />
                Previous
              </button>
              <span className="px-3 font-mono-num text-xs font-semibold text-[var(--ink-muted)]">
                {safePage} / {totalPages}
              </span>
              <button
                type="button"
                disabled={safePage >= totalPages}
                onClick={() => setParams({ page: String(safePage + 1) }, false)}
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
