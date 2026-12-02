"use client";

import React, { useId, useState } from "react";
import { Info } from "lucide-react";
import { FEEL_WORDS, type FeelWord } from "@engine/feel";

export function FeelWordTooltip({
  word,
  inlineLabel,
}: {
  word: FeelWord;
  inlineLabel?: string;
}) {
  const [open, setOpen] = useState(false);
  const tipId = useId();
  const meta = FEEL_WORDS[word];

  return (
    <span
      className="relative inline-flex items-center gap-1"
      onMouseEnter={() => setOpen(true)}
      onMouseLeave={() => setOpen(false)}
    >
      {inlineLabel !== "" && <span>{inlineLabel ?? meta.label}</span>}
      <button
        type="button"
        aria-describedby={open ? tipId : undefined}
        aria-label={`Explain "${meta.label}"`}
        onClick={(e) => {
          e.stopPropagation();
          e.preventDefault();
          setOpen((v) => !v);
        }}
        onFocus={() => setOpen(true)}
        onBlur={() => setOpen(false)}
        className="inline-flex h-4 w-4 items-center justify-center rounded-full text-[var(--ink-faint)] hover:text-[var(--ink)] cursor-pointer"
      >
        <Info className="h-3.5 w-3.5" aria-hidden="true" />
      </button>

      {open && (
        <span
          id={tipId}
          role="tooltip"
          className="absolute bottom-full left-1/2 z-50 mb-2 w-64 -translate-x-1/2 rounded-xl border border-[var(--border-strong)] bg-[var(--bg-elevated)] p-3 text-left text-xs shadow-[var(--shadow-float)]"
        >
          <span className="block font-semibold text-[var(--ink)]">{meta.label}</span>
          <span className="mt-1 block leading-relaxed text-[var(--ink-muted)]">{meta.plain}</span>
          <span className="mt-1.5 block border-t border-[var(--border)] pt-1.5 text-[11px] text-[var(--ink-faint)]">
            Note: {meta.caveat}
          </span>
        </span>
      )}
    </span>
  );
}
