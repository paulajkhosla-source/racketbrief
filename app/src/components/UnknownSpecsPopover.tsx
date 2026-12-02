"use client";

import React, { useEffect, useId, useRef, useState } from "react";
import { HelpCircle } from "lucide-react";

export function UnknownSpecsPopover({ missingLabels }: { missingLabels: string[] }) {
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

  if (!missingLabels.length) return null;

  const chipLabel =
    missingLabels.length === 1
      ? `${missingLabels[0]}: not published`
      : `${missingLabels.length} specs not published`;

  return (
    <span
      ref={wrapRef}
      className="relative inline-flex items-center"
      onMouseEnter={() => setOpen(true)}
      onMouseLeave={() => setOpen(false)}
    >
      <button
        type="button"
        aria-expanded={open}
        aria-controls={open ? popId : undefined}
        onClick={() => setOpen((v) => !v)}
        className="inline-flex items-center gap-1 rounded-full border border-dashed border-[var(--border-strong)] bg-[var(--bg-subtle)]/50 px-2.5 py-1 text-xs font-medium text-[var(--ink-faint)] hover:text-[var(--ink-muted)] transition cursor-pointer"
      >
        <HelpCircle className="h-3 w-3 shrink-0" aria-hidden="true" />
        <span>{chipLabel}</span>
      </button>

      {open && (
        <div
          id={popId}
          role="tooltip"
          className="absolute bottom-full left-0 z-50 mb-2 w-56 rounded-2xl border border-[var(--border-strong)] bg-[var(--bg-elevated)] p-3 text-left text-xs shadow-[var(--shadow-float)]"
        >
          <div className="font-semibold text-[var(--ink)]">Not published by sources</div>
          <ul className="mt-1.5 space-y-1 text-[11px] text-[var(--ink-muted)]">
            {missingLabels.map((lbl) => (
              <li key={lbl} className="flex items-center gap-1.5">
                <span className="h-1 w-1 rounded-full bg-[var(--ink-faint)]" />
                <span>{lbl}: not published</span>
              </li>
            ))}
          </ul>
        </div>
      )}
    </span>
  );
}
