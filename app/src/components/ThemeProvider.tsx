"use client";

import { createContext, useContext, useEffect, useState, useSyncExternalStore, type ReactNode } from "react";
import { useHydrated } from "./useHydrated";

export type ThemeChoice = "system" | "light" | "dark";

interface ThemeContextValue {
  theme: ThemeChoice;
  resolved: "light" | "dark";
  setTheme: (next: ThemeChoice) => void;
  toggle: () => void;
}

const ThemeContext = createContext<ThemeContextValue>({
  theme: "system",
  resolved: "light",
  setTheme: () => {},
  toggle: () => {},
});

function subscribe(callback: () => void) {
  const media = matchMedia("(prefers-color-scheme: dark)");
  media.addEventListener("change", callback);
  return () => media.removeEventListener("change", callback);
}

function readPreference(): ThemeChoice {
  try {
    const saved = localStorage.getItem("rb-theme");
    if (saved === "light" || saved === "dark") return saved;
  } catch {
    // Storage can be disabled.
  }
  return "system";
}

export function ThemeProvider({ children }: { children: ReactNode }) {
  const hydrated = useHydrated();
  const [choice, setChoice] = useState<ThemeChoice>();
  const systemDark = useSyncExternalStore(subscribe,
    () => matchMedia("(prefers-color-scheme: dark)").matches, () => false);
  const theme = choice ?? (hydrated ? readPreference() : "system");
  const resolved = theme === "system" ? (systemDark ? "dark" : "light") : theme;

  useEffect(() => {
    if (hydrated) document.documentElement.classList.toggle("dark", resolved === "dark");
  }, [hydrated, resolved]);

  const setTheme = (next: ThemeChoice) => {
    setChoice(next);
    try {
      localStorage.setItem("rb-theme", next);
    } catch {
      // In private contexts the choice still works for this tab.
    }
  };

  const toggle = () => setTheme(resolved === "dark" ? "light" : "dark");
  return (
    <ThemeContext.Provider value={{ theme, resolved, setTheme, toggle }}>
      {children}
    </ThemeContext.Provider>
  );
}

export function useTheme() {
  return useContext(ThemeContext);
}
