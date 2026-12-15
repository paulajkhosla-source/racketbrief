import { AlertTriangle, ChevronDown, ExternalLink } from "lucide-react";
import type { Racket } from "@engine/types";
import { CONFIDENCE_LABEL, formatDateUk, formatSpecValue } from "@/lib/format";
import styles from "./Comparison.module.css";

function Unknown() {
  return <><span aria-hidden>—</span><span className="sr-only">Not published</span></>;
}

export function ScaleValue({ score }: { score: number | null }) {
  if (score == null) return <Unknown />;
  return (
    <span className={styles.score}>
      <span className={styles.track} aria-hidden><span style={{ width: `${score * 20}%` }} /></span>
      <span>{score}<small>/5</small></span>
    </span>
  );
}

type Spec = keyof Racket["specs"];

// Reuse these elements so the server can reference the same SVG in each
// disclosure in the React payload.
const expandIcon = <ChevronDown size={14} aria-hidden />;
const sourceIcon = <ExternalLink size={11} aria-hidden />;

// Inline disclosure keeps every source reachable even in the rightmost column
// of the scrolling comparison. A disagreement is marked before opening it.
export function PublishedValue({ spec, specs }: { spec: Spec; specs: Racket["specs"] }) {
  const field = specs[spec];
  if (field.value == null) return <Unknown />;
  const value = formatSpecValue(spec, field.value);
  if (!field.source && !field.url && !field.checked && !field.conflict?.length) return value;
  return (
    <details className={styles.source}>
      <summary>
        {value}
        {expandIcon}
        {!!field.conflict?.length && (
          <span className={styles.warning}><AlertTriangle size={13} aria-hidden /> Sources disagree</span>
        )}
      </summary>
      <div>
        {field.url ? (
          <a href={field.url} target="_blank" rel="noopener noreferrer">
            {field.source ?? "Source"} {sourceIcon}
          </a>
        ) : field.source}
        {field.checked && <span className="block">{formatDateUk(field.checked)}</span>}
        {field.confidence && <span className="block">{CONFIDENCE_LABEL[field.confidence]}</span>}
      </div>
      {field.conflict?.map((other, i) => (
        <div key={i}>
          <strong className="block">{formatSpecValue(spec, other.value)}</strong>
          <a href={other.url} target="_blank" rel="noopener noreferrer">
            {other.source} {sourceIcon}
          </a>
        </div>
      ))}
    </details>
  );
}
