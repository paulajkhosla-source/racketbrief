"use client";

import React, { useEffect, useId, useRef, useState } from "react";
import { CheckCircle2, HelpCircle, ShieldAlert } from "lucide-react";
import type { FeelScores } from "@engine/types";
import dynamic from "next/dynamic";
import type { ConfidenceSpecs } from "./ConfidencePanel";

// Defer the specification formatters and source rows until the first request.
const ConfidencePanel = dynamic(() => import("./ConfidencePanel"));

export function ConfidencePopover({
  racket,
  confidence,
  compact = false,
}: {
  compact?: boolean;
  racket: { specs: ConfidenceSpecs };
  confidence: FeelScores["confidence"];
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

  const toneClass =
    confidence === "high"
      ? "bg-[var(--emerald-soft)] text-[var(--emerald)] border-[var(--emerald)]/25"
      : confidence === "medium"
        ? "bg-[var(--amber-soft)] text-amber-800 dark:text-[var(--amber)] border-[var(--amber)]/25"
        : "bg-[var(--rose-soft)] text-[var(--rose)] border-[var(--rose)]/25";

  const labelText =
    confidence === "high"
      ? "High spec confidence"
      : confidence === "medium"
        ? "Medium spec confidence"
        : "Low spec confidence";

  return (
    <span ref={wrapRef} className="relative inline-flex items-center">
      <button
        type="button"
        aria-expanded={open}
        aria-controls={open ? popId : undefined}
        onClick={(e) => {
          e.stopPropagation();
          setOpen((v) => !v);
        }}
        className={`inline-flex items-center gap-1 rounded-full border px-2.5 py-0.5 text-xs font-medium transition hover:border-current cursor-pointer ${toneClass}`}
      >
        {confidence === "high" ? (
          <CheckCircle2 className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
        ) : confidence === "medium" ? (
          <HelpCircle className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
        ) : (
          <ShieldAlert className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
        )}
        <span>{compact ? labelText.replace(" spec", "") : labelText}</span>
        <span className={compact ? "sr-only" : "ml-0.5 text-[10px] underline decoration-current/45 underline-offset-2"}>
          How sure?
        </span>
      </button>

      {open && (
        <ConfidencePanel specs={racket.specs} popId={popId} />
      )}
    </span>
  );
}
