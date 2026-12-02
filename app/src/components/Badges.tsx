import React from "react";
import { AlertTriangle, CheckCircle2, HelpCircle, ShieldAlert, Truck } from "lucide-react";
import type { FeelScores } from "@engine/types";
import type { Pick } from "@engine/engine";
import { ROLE_META } from "@/lib/format";

export function RoleBadge({ role }: { role: Pick["role"] }) {
  const meta = ROLE_META[role];
  const styles: Record<typeof meta.tone, string> = {
    volt: "bg-[var(--volt)] text-[var(--volt-ink)] font-semibold",
    emerald: "bg-[var(--emerald-soft)] text-[var(--emerald)] border border-[var(--emerald)]/25 font-semibold",
    blue: "bg-[var(--accent-soft)] text-[var(--accent)] border border-[var(--accent)]/25 font-semibold",
    amber: "bg-[var(--amber-soft)] text-[var(--amber)] border border-[var(--amber)]/25 font-semibold",
    slate: "bg-[var(--bg-subtle)] text-[var(--ink)] border border-[var(--border-strong)] font-medium",
  };
  return (
    <span
      title={meta.description}
      className={`inline-flex items-center rounded-full px-2.5 py-0.5 text-xs tracking-tight ${styles[meta.tone]}`}
    >
      {meta.label}
    </span>
  );
}

export function ConfidenceBadge({ confidence }: { confidence: FeelScores["confidence"] }) {
  if (confidence === "high") {
    return (
      <span
        title="All 6 core specs (shape, balance, weight, face, core, surface) are published."
        className="inline-flex items-center gap-1 rounded-full bg-[var(--emerald-soft)] px-2.5 py-0.5 text-xs font-medium text-[var(--emerald)]"
      >
        <CheckCircle2 className="h-3.5 w-3.5" aria-hidden="true" />
        High spec confidence
      </span>
    );
  }
  if (confidence === "medium") {
    return (
      <span
        title="4–5 of the 6 core specs are published; missing ones use neutral defaults."
        className="inline-flex items-center gap-1 rounded-full bg-[var(--amber-soft)] px-2.5 py-0.5 text-xs font-medium text-[var(--amber)]"
      >
        <HelpCircle className="h-3.5 w-3.5" aria-hidden="true" />
        Medium spec confidence
      </span>
    );
  }
  return (
    <span
      title="Fewer than 4 core specs are published; feel scores are rough estimates."
      className="inline-flex items-center gap-1 rounded-full bg-[var(--rose-soft)] px-2.5 py-0.5 text-xs font-medium text-[var(--rose)]"
    >
      <ShieldAlert className="h-3.5 w-3.5" aria-hidden="true" />
      Low spec confidence
    </span>
  );
}

export function ConflictBadge({ fields }: { fields?: string[] }) {
  return (
    <span
      title={
        fields?.length
          ? `Sources disagree on: ${fields.join(", ")}`
          : "At least two sources list different specs for this racket."
      }
      className="inline-flex items-center gap-1 rounded-full bg-[var(--amber-soft)] border border-[var(--amber)]/30 px-2.5 py-0.5 text-xs font-semibold text-[var(--amber)]"
    >
      <AlertTriangle className="h-3.5 w-3.5" aria-hidden="true" />
      Sources disagree
    </span>
  );
}

export function ShipsFromBadge({ shipsFrom }: { shipsFrom: "UK" | "ES" | "unknown" }) {
  const label =
    shipsFrom === "UK"
      ? "Ships from UK"
      : shipsFrom === "ES"
        ? "Ships from Spain (EU)"
        : "Origin unconfirmed";
  const tone =
    shipsFrom === "UK"
      ? "bg-[var(--emerald-soft)] text-[var(--emerald)]"
      : shipsFrom === "ES"
        ? "bg-[var(--amber-soft)] text-[var(--amber)]"
        : "bg-[var(--bg-subtle)] text-[var(--ink-muted)]";

  return (
    <span className={`inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-[11px] font-medium ${tone}`}>
      <Truck className="h-3 w-3" aria-hidden="true" />
      {label}
    </span>
  );
}
