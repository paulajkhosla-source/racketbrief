"use client";

import React, { createContext, useCallback, useContext, useEffect, useState } from "react";
import dynamic from "next/dynamic";
import { usePathname } from "next/navigation";
import type { RacketPhotoData } from "@/lib/photo";

const CompareDock = dynamic(() => import("./CompareDock"), { loading: () => null });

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
