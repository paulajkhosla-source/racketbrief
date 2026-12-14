import Link from "next/link";
import { ArrowUpRight } from "lucide-react";
import { RULES } from "@engine/feel";
import type { Shape } from "@engine/types";
import { SHAPE_LABEL } from "@/lib/format";
import { ShapeOutline } from "./ShapeOutline";
import { ShapeSequence } from "./ShapeSequence";
import styles from "./ShapeStory.module.css";

const chapters: { shape: Shape; note: string }[] = [
  { shape: "round", note: "Control first." },
  { shape: "teardrop", note: "Slight bias towards control." },
  { shape: "hybrid", note: "Equal starting scores." },
  { shape: "diamond", note: "Power first." },
];

function Score({ label, value }: { label: string; value: number }) {
  return (
    <div className="flex items-center gap-2 text-sm">
      <dt className="w-14 font-medium">{label}</dt>
      <dd className="font-mono-num flex flex-1 items-center gap-2">
        <span aria-hidden="true" className="h-1.5 flex-1 overflow-hidden rounded-full bg-[var(--border-strong)]">
          <span className="block h-full rounded-full bg-[var(--ink)]" style={{ width: `${value / 5 * 100}%` }} />
        </span>
        <span className="w-11 text-right">{value}<span className="text-[var(--ink-muted)]">/5</span></span>
      </dd>
    </div>
  );
}

export function ShapeStory() {
  return (
    <section aria-labelledby="shapes-heading" className="relative z-10 mx-auto max-w-[77.5rem] px-5 pb-14 sm:px-6 sm:pb-20">
      <h2 id="shapes-heading" className="font-display text-3xl font-extrabold tracking-[-.04em] sm:text-5xl">
        Four shapes, four feels.
      </h2>
      <div className="mt-3 mb-5 flex flex-wrap items-baseline gap-x-5 gap-y-1 text-sm">
        <p className="text-[var(--ink-muted)]">Starting scores by shape. <span>Spec-based approximation, not lab-tested.</span></p>
        <Link href="/how-we-rank" className="rb-link font-semibold">How we rank</Link>
        <Link href="/compare" className="rb-link font-semibold">Compare</Link>
      </div>

      <ShapeSequence>
        {chapters.map(({ shape, note }, index) => (
          <div key={shape} className={styles.step} data-shape={shape}>
            <div className={styles.diagram} aria-hidden="true">
              <div className={styles.caption}>
                <span>{SHAPE_LABEL[shape]}</span>
                <span className="font-mono-num">0{index + 1} / 04</span>
              </div>
              <ShapeOutline shape={shape} />
              <div className={styles.rule}>
                <span style={{ transform: `scaleX(${(index + 1) / chapters.length})` }} />
              </div>
            </div>
            <article className={styles.chapter} aria-labelledby={`shape-${shape}`}>
              <div className="flex items-center gap-2.5">
                <span aria-hidden="true" className={styles.index}>0{index + 1}</span>
                <h3 id={`shape-${shape}`} className="font-display text-2xl font-extrabold tracking-tight sm:text-4xl">
                  {SHAPE_LABEL[shape]}
                </h3>
              </div>
              <p className="mt-1 text-sm leading-relaxed text-[var(--ink-muted)] sm:text-base">{note}</p>
              <dl className="my-4 space-y-2">
                <Score label="Control" value={RULES.control.shape[shape]} />
                <Score label="Power" value={RULES.power.shape[shape]} />
              </dl>
              <Link
                href={`/rackets?shape=${shape}`}
                prefetch={false}
                className="rb-link -my-2 inline-flex min-h-11 items-center gap-1 text-sm font-semibold text-[var(--accent)]"
              >
                Browse {shape} <ArrowUpRight className="size-4" aria-hidden="true" />
              </Link>
            </article>
          </div>
        ))}
      </ShapeSequence>

      <details className="rb-details mt-5 max-w-2xl text-sm text-[var(--ink-muted)]">
        <summary className="cursor-pointer font-semibold text-[var(--ink)]">What changes these scores?</summary>
        <p className="mt-2 leading-relaxed">
          Balance, core and face can change the final scores. Open any racket to see which published specs count.
        </p>
      </details>
    </section>
  );
}
