import { ExternalLink } from "lucide-react";
import type { Racket } from "@engine/types";
import { CONFIDENCE_LABEL, formatSpecValue, formatWeight, weightLabel } from "@/lib/format";

export type ConfidenceSpecs = {
  [K in "shape" | "balance" | "weightMin" | "weightMax" | "face" | "core" | "surface"]:
    Pick<Racket["specs"][K], "value" | "source" | "url" | "confidence">;
};

export default function ConfidencePanel({ specs: s, popId }: { specs: ConfidenceSpecs; popId: string }) {
  const weightSpec = s.weightMin.value != null ? s.weightMin : s.weightMax;
  const rows: {
    label: string;
    value: string;
    confidenceLabel: string;
    source: string | null;
    url: string | null;
    known: boolean;
  }[] = [
    {
      label: "Shape",
      value: formatSpecValue("shape", s.shape.value),
      confidenceLabel: s.shape.confidence ? CONFIDENCE_LABEL[s.shape.confidence] : "Not published",
      source: s.shape.source,
      url: s.shape.url,
      known: s.shape.value != null,
    },
    {
      label: "Balance",
      value: formatSpecValue("balance", s.balance.value),
      confidenceLabel: s.balance.confidence
        ? CONFIDENCE_LABEL[s.balance.confidence]
        : "Not published",
      source: s.balance.source,
      url: s.balance.url,
      known: s.balance.value != null,
    },
    {
      label: weightLabel(s.weightMin.value, s.weightMax.value),
      value: formatWeight(s.weightMin.value, s.weightMax.value),
      confidenceLabel: weightSpec.confidence
        ? CONFIDENCE_LABEL[weightSpec.confidence]
        : "Not published",
      source: weightSpec.source,
      url: weightSpec.url,
      known: s.weightMin.value != null || s.weightMax.value != null,
    },
    {
      label: "Face",
      value: formatSpecValue("face", s.face.value),
      confidenceLabel: s.face.confidence ? CONFIDENCE_LABEL[s.face.confidence] : "Not published",
      source: s.face.source,
      url: s.face.url,
      known: s.face.value != null,
    },
    {
      label: "Core",
      value: formatSpecValue("core", s.core.value),
      confidenceLabel: s.core.confidence ? CONFIDENCE_LABEL[s.core.confidence] : "Not published",
      source: s.core.source,
      url: s.core.url,
      known: s.core.value != null,
    },
    {
      label: "Surface",
      value: formatSpecValue("surface", s.surface.value),
      confidenceLabel: s.surface.confidence
        ? CONFIDENCE_LABEL[s.surface.confidence]
        : "Not published",
      source: s.surface.source,
      url: s.surface.url,
      known: s.surface.value != null,
    },
  ];

  return (
    <div
      id={popId}
      role="dialog"
      aria-label="How sure are we about these specifications?"
      className="absolute left-0 top-full z-50 mt-2 w-72 max-w-[calc(100vw-2.5rem)] sm:w-80 rounded-2xl border border-[var(--border-strong)] bg-[var(--bg-elevated)] p-3.5 text-left text-xs shadow-[var(--shadow-float)]"
    >
      <div className="flex items-center justify-between gap-2">
        <span className="font-display font-bold text-[var(--ink)]">How sure are we?</span>
        <span className="font-mono-num text-[11px] text-[var(--ink-faint)]">
          {rows.filter((r) => r.known).length}/6 core specs
        </span>
      </div>
      <p className="mt-1 text-[11px] leading-relaxed text-[var(--ink-muted)]">
        High = all 6 core specs known with core hardness; Medium = 4–5; Low = under 4.
      </p>

      <ul className="mt-2.5 divide-y divide-[var(--border)] text-[11px]">
        {rows.map((row) => (
          <li key={row.label} className="flex items-start justify-between gap-2 py-1.5">
            <div className="min-w-0">
              <span className="font-semibold text-[var(--ink)]">{row.label}: </span>
              <span
                className={
                  row.known ? "text-[var(--ink-muted)]" : "italic text-[var(--ink-faint)]"
                }
              >
                {row.value}
              </span>
            </div>
            <div className="shrink-0 text-right">
              {row.known && row.url ? (
                <a
                  href={row.url}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-0.5 font-medium text-[var(--accent)] hover:underline"
                >
                  {row.confidenceLabel === "Brand published" ? "Brand" : row.source ?? "Retailer"}
                  <ExternalLink className="h-2.5 w-2.5" aria-hidden="true" />
                </a>
              ) : (
                <span className="text-[var(--ink-faint)]">{row.confidenceLabel}</span>
              )}
            </div>
          </li>
        ))}
      </ul>
    </div>
  );
}
