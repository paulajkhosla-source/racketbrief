"use client";

import React, { createContext, useCallback, useContext, useEffect, useState } from "react";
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

export function CompareProvider({ children }: { children: React.ReactNode }) {
  const [items, setItems] = useState<CompareEntry[]>([]);
  const pathname = usePathname();

  const persist = useCallback((next: CompareEntry[]) => {
    setItems(next);
    try {
      window.sessionStorage.setItem(STORAGE_KEY, JSON.stringify(next));
    } catch {
      // Ignore storage errors
    }
  }, []);

  useEffect(() => {
    try {
      const raw = window.sessionStorage.getItem(STORAGE_KEY);
      if (raw) {
        const parsed = JSON.parse(raw) as CompareEntry[];
        // Older rb-compare-v1 entries may include full photo credits or no photo.
        if (Array.isArray(parsed)) persist(parsed.slice(0, MAX_COMPARE).map(toCompareEntry));
      }
    } catch {
      // Ignore storage errors
    }
  }, [persist]);

  const has = useCallback((id: string) => items.some((x) => x.id === id), [items]);

  const toggle = useCallback(
    (racket: CompareEntry) => {
      const entry = toCompareEntry(racket);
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

  const showDock = items.length > 0 && pathname !== "/compare";
  // Load on first use, then keep AnimatePresence mounted for subsequent exits.
  const [dockRequested, setDockRequested] = useState(false);
  useEffect(() => {
    if (showDock) setDockRequested(true);
  }, [showDock]);

  return (
    <CompareContext.Provider
      value={{ items, has, toggle, remove, clear, maxReached: items.length >= MAX_COMPARE }}
    >
      {children}

      {dockRequested && <CompareDock showDock={showDock} />}
    </CompareContext.Provider>
  );
}

export function useCompare() {
  return useContext(CompareContext);
}
