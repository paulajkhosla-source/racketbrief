"use client";

import React, { createContext, useCallback, useContext, useEffect, useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { AnimatePresence, motion } from "motion/react";
import { ArrowRight, Scale, X } from "lucide-react";
import type { RacketPhotoData } from "@/lib/photo";
import { RacketPhoto } from "./RacketPhoto";

export interface CompareEntry {
  id: string;
  brand: string;
  model: string;
  year: number | null;
  photo?: RacketPhotoData | null;
}

interface CompareContextValue {
  items: CompareEntry[];
  has: (id: string) => boolean;
  toggle: (entry: CompareEntry) => void;
  remove: (id: string) => void;
  clear: () => void;
  maxReached: boolean;
}

const STORAGE_KEY = "rb-compare-v1";
const MAX_COMPARE = 4;

const CompareContext = createContext<CompareContextValue>({
  items: [],
  has: () => false,
  toggle: () => {},
  remove: () => {},
  clear: () => {},
  maxReached: false,
});

export function CompareProvider({ children }: { children: React.ReactNode }) {
  const [items, setItems] = useState<CompareEntry[]>([]);
  const pathname = usePathname();

  useEffect(() => {
    try {
      const raw = window.sessionStorage.getItem(STORAGE_KEY);
      if (raw) {
        const parsed = JSON.parse(raw) as CompareEntry[];
        if (Array.isArray(parsed)) setItems(parsed.slice(0, MAX_COMPARE));
      }
    } catch {
      // Ignore storage errors
    }
  }, []);

  const persist = useCallback((next: CompareEntry[]) => {
    setItems(next);
    try {
      window.sessionStorage.setItem(STORAGE_KEY, JSON.stringify(next));
    } catch {
      // Ignore storage errors
    }
  }, []);

  const has = useCallback((id: string) => items.some((x) => x.id === id), [items]);

  const toggle = useCallback(
    (entry: CompareEntry) => {
      setItems((prev) => {
        const exists = prev.some((x) => x.id === entry.id);
        let next: CompareEntry[];
        if (exists) {
          next = prev.filter((x) => x.id !== entry.id);
        } else if (prev.length >= MAX_COMPARE) {
          next = [...prev.slice(1), entry];
        } else {
          next = [...prev, entry];
        }
        try {
          window.sessionStorage.setItem(STORAGE_KEY, JSON.stringify(next));
        } catch {
          // Ignore
        }
        return next;
      });
    },
    []
  );

  const remove = useCallback(
    (id: string) => {
      persist(items.filter((x) => x.id !== id));
    },
    [items, persist]
  );

  const clear = useCallback(() => {
    persist([]);
  }, [persist]);

  const compareHref = `/compare?ids=${encodeURIComponent(items.map((x) => x.id).join(","))}`;
  const showDock = items.length > 0 && pathname !== "/compare";

  return (
    <CompareContext.Provider
      value={{ items, has, toggle, remove, clear, maxReached: items.length >= MAX_COMPARE }}
    >
      {children}

      <AnimatePresence>
        {showDock && (
          <motion.div
            initial={{ y: 90, opacity: 0 }}
            animate={{ y: 0, opacity: 1 }}
            exit={{ y: 90, opacity: 0 }}
            transition={{ type: "spring", stiffness: 360, damping: 32 }}
            className="no-print fixed inset-x-0 bottom-4 z-50 mx-auto max-w-2xl px-4 pointer-events-none"
          >
            <div className="rb-glass pointer-events-auto flex flex-wrap items-center justify-between gap-3 rounded-2xl px-4 py-3 shadow-[var(--shadow-float)]">
              <div className="flex flex-wrap items-center gap-2 min-w-0">
                <span className="inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-xl bg-[var(--volt)] text-[var(--volt-ink)]">
                  <Scale className="h-4 w-4" aria-hidden="true" />
                </span>
                <div className="flex flex-wrap items-center gap-1.5">
                  {items.map((item) => (
                    <span
                      key={item.id}
                      className="inline-flex items-center gap-1.5 rounded-full border border-[var(--border-strong)] bg-[var(--bg-elevated)] py-1 pl-1.5 pr-2 text-xs font-medium text-[var(--ink)]"
                    >
                      <RacketPhoto
                        brand={item.brand}
                        model={item.model}
                        year={item.year}
                        photo={item.photo ?? null}
                        variant="xs"
                        hoverLift={false}
                        className="shrink-0 rounded-full"
                      />
                      <span className="max-w-[120px] truncate">
                        {item.brand} {item.model}
                      </span>
                      <button
                        type="button"
                        onClick={() => remove(item.id)}
                        aria-label={`Remove ${item.brand} ${item.model} from compare`}
                        className="rounded-full p-0.5 text-[var(--ink-muted)] hover:bg-[var(--bg-subtle)] hover:text-[var(--ink)] cursor-pointer"
                      >
                        <X className="h-3 w-3" />
                      </button>
                    </span>
                  ))}
                  {items.length < 2 && (
                    <span className="text-xs text-[var(--ink-muted)] px-1">
                      Add up to {MAX_COMPARE} to compare side by side
                    </span>
                  )}
                </div>
              </div>

              <div className="flex items-center gap-2 ml-auto">
                <button
                  type="button"
                  onClick={clear}
                  className="text-xs font-medium text-[var(--ink-muted)] hover:text-[var(--ink)] px-2 py-1.5 cursor-pointer"
                >
                  Clear
                </button>
                <Link
                  href={compareHref}
                  className="inline-flex items-center gap-1.5 rounded-xl bg-[var(--volt)] px-3.5 py-2 text-xs font-semibold text-[var(--volt-ink)] transition hover:bg-[var(--volt-hover)]"
                >
                  Compare ({items.length})
                  <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
                </Link>
              </div>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </CompareContext.Provider>
  );
}

export function useCompare() {
  return useContext(CompareContext);
}
