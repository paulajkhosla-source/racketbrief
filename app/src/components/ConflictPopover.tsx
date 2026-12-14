"use client";

import React, { useEffect, useId, useRef, useState } from "react";
import { AlertTriangle, ExternalLink } from "lucide-react";

export interface ConflictEntry {
  specLabel?: string;
  chosenValue?: string;
  chosenSource?: string | null;
  alternatives: { valueLabel: string; source: string; url: string }[];
}

export function ConflictPopover({
  entries,
  compact = false,
  openOnHover = true,
  align = "left",
}: {
  entries: ConflictEntry[];
  compact?: boolean;
  openOnHover?: boolean;
  align?: "left" | "right";
}) {
  const [open, setOpen] = useState(false);
  const wrapRef = useRef<HTMLSpanElement>(null);
  const popId = useId();

  useEffect(() => {
    if (!open) return;
    const onDown = (e: MouseEvent) => {
      if (wrapRef.current && !wrapRef.current.contains(e.target as Node)) {
        setOpen(false);
      }
    };
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") setOpen(false);
    };
    document.addEventListener("mousedown", onDown);
    document.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("mousedown", onDown);
      document.removeEventListener("keydown", onKey);
    };
  }, [open]);

  if (!entries.length) return null;

  return (
    <span
      ref={wrapRef}
      className="relative inline-flex items-center"
      onMouseEnter={openOnHover ? () => setOpen(true) : undefined}
      onMouseLeave={openOnHover ? () => setOpen(false) : undefined}
    >
      <button
        type="button"
        aria-expanded={open}
        aria-controls={open ? popId : undefined}
        onClick={(e) => {
          e.stopPropagation();
          setOpen((v) => !v);
        }}
        className={`inline-flex items-center gap-1 rounded-full border border-[var(--amber)]/35 bg-[var(--amber-soft)] font-semibold text-[var(--amber)] transition hover:border-[var(--amber)]/60 cursor-pointer ${
          compact ? "px-2 py-0.5 text-[11px]" : "px-2.5 py-0.5 text-xs"
        }`}
      >
        <AlertTriangle className={compact ? "h-3 w-3" : "h-3.5 w-3.5"} aria-hidden="true" />
        <span>Sources disagree</span>
      </button>

      {open && (
        <div
          id={popId}
          role="dialog"
          aria-label="Disagreeing sources"
          className={`absolute top-full z-50 mt-2 w-72 max-w-[calc(100vw-2.5rem)] rounded-2xl border border-[var(--amber)]/40 bg-[var(--bg-elevated)] p-3.5 text-left text-xs shadow-[var(--shadow-float)] ${
            align === "right" ? "right-0" : "left-0"
          }`}
        >
          <div className="flex items-center gap-1.5 font-semibold text-[var(--amber)]">
            <AlertTriangle className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
            <span>Alternative values from other sources</span>
          </div>
          <div className="mt-2 space-y-2.5">
            {entries.map((entry, idx) => (
              <div
                key={idx}
                className="space-y-1 border-t border-[var(--border)] pt-2 first:border-t-0 first:pt-0"
              >
                {entry.specLabel && (
                  <div className="font-semibold text-[var(--ink)]">
                    {entry.specLabel}
                    {entry.chosenValue && (
                      <span className="font-normal text-[var(--ink-muted)]">
                        {" "}
                        — shown: {entry.chosenValue}
                        {entry.chosenSource ? ` (${entry.chosenSource})` : ""}
                      </span>
                    )}
                  </div>
                )}
                <ul className="space-y-1 text-[11px] text-[var(--ink-muted)]">
                  {entry.alternatives.map((alt, aIdx) => (
                    <li key={aIdx} className="flex items-center justify-between gap-2">
                      <a
                        href={alt.url}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center gap-1 text-[var(--accent)] hover:underline truncate"
                      >
                        {alt.source}
                        <ExternalLink className="h-2.5 w-2.5 shrink-0" aria-hidden="true" />
                      </a>
                      <span className="font-semibold text-[var(--ink)] shrink-0">
                        {alt.valueLabel}
                      </span>
                    </li>
                  ))}
                </ul>
              </div>
            ))}
          </div>
        </div>
      )}
    </span>
  );
}
