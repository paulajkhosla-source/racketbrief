"use client";

import React from "react";
import { Check, Scale } from "lucide-react";
import { useCompare, type CompareEntry } from "./CompareProvider";

export function CompareButton({
  entry,
  size = "sm",
  iconOnly = false,
}: {
  entry: CompareEntry;
  size?: "sm" | "md";
  iconOnly?: boolean;
}) {
  const { has, toggle } = useCompare();
  const active = has(entry.id);

  const label = active
    ? `Remove ${entry.brand} ${entry.model} from compare`
    : `Compare ${entry.brand} ${entry.model}`;

  if (iconOnly) {
    return (
      <button
        type="button"
        onClick={(e) => {
          e.preventDefault();
          e.stopPropagation();
          toggle(entry);
        }}
        aria-pressed={active}
        aria-label={label}
        title={active ? "In compare" : "Compare"}
        className={`inline-flex h-8 w-8 items-center justify-center rounded-xl border transition cursor-pointer ${
          active
            ? "border-[var(--volt)] bg-[var(--volt)] text-[var(--volt-ink)] shadow-sm"
            : "border-[var(--border-strong)] bg-[var(--bg-elevated)]/90 text-[var(--ink-muted)] hover:border-[var(--ink)]/40 hover:text-[var(--ink)]"
        }`}
      >
        {active ? (
          <Check className="h-3.5 w-3.5" aria-hidden="true" />
        ) : (
          <Scale className="h-3.5 w-3.5" aria-hidden="true" />
        )}
      </button>
    );
  }

  return (
    <button
      type="button"
      onClick={(e) => {
        e.stopPropagation();
        toggle(entry);
      }}
      aria-pressed={active}
      aria-label={label}
      className={`inline-flex items-center gap-1.5 rounded-xl border font-medium transition cursor-pointer ${
        size === "sm" ? "px-3 py-1.5 text-xs" : "px-4 py-2.5 text-sm"
      } ${
        active
          ? "border-[var(--volt)] bg-[var(--volt)] text-[var(--volt-ink)] font-semibold"
          : "border-[var(--border-strong)] bg-[var(--bg-elevated)] text-[var(--ink)] hover:border-[var(--ink)]/35"
      }`}
    >
      {active ? (
        <>
          <Check className="h-3.5 w-3.5" aria-hidden="true" />
          In compare
        </>
      ) : (
        <>
          <Scale className="h-3.5 w-3.5" aria-hidden="true" />
          Compare
        </>
      )}
    </button>
  );
}
