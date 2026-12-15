"use client";

import React, { createContext, useCallback, useContext, useEffect, useMemo, useState } from "react";
import { useHydrated } from "./useHydrated";
import dynamic from "next/dynamic";
import { usePathname } from "next/navigation";
import { toCompareEntry, type CompareEntry } from "@/lib/compareEntry";

const CompareDock = dynamic(() => import("./CompareDock"), { loading: () => null });

export type { CompareEntry } from "@/lib/compareEntry";

interface CompareContextValue {
  items: CompareEntry[];
  has: (id: string) => boolean;
  toggle: (entry: CompareEntry) => void;
  remove: (id: string) => void;
  clear: () => void;
  maxReached: boolean;
}

const STORAGE_KEY = "rb-compare-v1";
export const MAX_COMPARE = 4;

const CompareContext = createContext<CompareContextValue>({
  items: [],
  has: () => false,
  toggle: () => {},
  remove: () => {},
  clear: () => {},
  maxReached: false,
});

function restore(): CompareEntry[] {
  try {
    const raw = sessionStorage.getItem(STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw);
      // Project legacy entries too, dropping old photo credits and links.
      if (Array.isArray(parsed)) return parsed.slice(0, MAX_COMPARE).map(toCompareEntry);
    }
  } catch {
    // Use an empty tray for blocked storage or invalid items.
  }
  return [];
}

export function CompareProvider({ children }: { children: React.ReactNode }) {
  const hydrated = useHydrated();
  const saved = useMemo(() => hydrated ? restore() : [], [hydrated]);
  const [selection, setSelection] = useState<CompareEntry[]>();
  const items = selection ?? saved;
  const pathname = usePathname();

  useEffect(() => {
    if (!hydrated || (!selection && !saved.length)) return;
    try {
      sessionStorage.setItem(STORAGE_KEY, JSON.stringify(items));
    } catch {
      // The in-memory selection still works when storage is unavailable.
    }
  }, [hydrated, items, saved, selection]);

  const has = useCallback((id: string) => items.some((x) => x.id === id), [items]);

  const toggle = useCallback((racket: CompareEntry) => {
    const entry = toCompareEntry(racket);
    setSelection((current) => {
      const prev = current ?? saved;
      if (prev.some((x) => x.id === entry.id)) return prev.filter((x) => x.id !== entry.id);
      return [...prev.slice(1 - MAX_COMPARE), entry];
    });
  }, [saved]);

  const remove = useCallback((id: string) => {
    setSelection((current) => (current ?? saved).filter((x) => x.id !== id));
  }, [saved]);
  const clear = useCallback(() => setSelection([]), []);

  const showDock = items.length > 0 && pathname !== "/compare";

  return (
    <CompareContext.Provider
      value={{ items, has, toggle, remove, clear, maxReached: items.length >= MAX_COMPARE }}
    >
      {children}

      {showDock && <CompareDock />}
    </CompareContext.Provider>
  );
}

export function useCompare() {
  return useContext(CompareContext);
}
