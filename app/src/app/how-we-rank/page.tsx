import React from "react";
import Link from "next/link";
import type { Metadata } from "next";
import { pageMetadata } from "@/lib/site";
import { AlertCircle, BookOpen, Cpu, Scale, ShieldCheck, Sliders } from "lucide-react";
import { FEEL_MODEL_VERSION, FEEL_WORDS, RULES, type FeelWord } from "@engine/feel";
import { ENGINE_VERSION, WEIGHTS } from "@engine/engine";
import {
  BALANCE_LABEL,
  CORE_LABEL,
  FACE_LABEL,
  SHAPE_LABEL,
  SURFACE_LABEL,
} from "@/lib/format";

export const metadata: Metadata = pageMetadata({
  title: "How We Rank & Feel Model",
  description:
    "Every rule, weight and feel-word definition behind RacketBrief's deterministic UK padel recommendations.",
  path: "/how-we-rank",
});

function fmtSigned(n: number, baseOnly = false): string {
  if (baseOnly) return String(n);
  if (n > 0) return `+${n}`;
  return String(n);
}

function deltaClass(n: number, baseOnly = false): string {
  if (baseOnly) return "text-[var(--ink)]";
  if (n > 0) return "text-[var(--emerald)]";
  if (n < 0) return "text-[var(--rose)]";
  return "text-[var(--ink-faint)]";
}

function RuleTable({
  title,
  rows,
  baseOnly = false,
}: {
  title: string;
  rows: { label: string; value: number }[];
  baseOnly?: boolean;
}) {
  return (
    <div className="rounded-2xl border border-[var(--border)] bg-[var(--bg)] p-4">
      <h4 className="text-xs font-bold uppercase tracking-[0.12em] text-[var(--ink-faint)]">
        {title}
      </h4>
      <dl className="mt-3 divide-y divide-[var(--border)] text-xs">
        {rows.map((r) => (
          <div key={r.label} className="flex items-center justify-between gap-3 py-2 first:pt-0 last:pb-0">
            <dt className="text-[var(--ink-muted)]">{r.label}</dt>
            <dd className={`font-mono-num font-bold ${deltaClass(r.value, baseOnly)}`}>
              {fmtSigned(r.value, baseOnly)}
            </dd>
          </div>
        ))}
      </dl>
    </div>
  );
}

export default function HowWeRankPage() {
  const shapeRows = (map: Record<string, number>) =>
    Object.entries(map).map(([k, v]) => ({
      label: SHAPE_LABEL[k as keyof typeof SHAPE_LABEL] ?? k,
      value: v,
    }));
  const balanceRows = (map: Record<string, number>) =>
    Object.entries(map).map(([k, v]) => ({
      label: BALANCE_LABEL[k as keyof typeof BALANCE_LABEL] ?? k,
      value: v,
    }));
  const faceRows = (map: Record<string, number>) =>
    Object.entries(map).map(([k, v]) => ({
      label: FACE_LABEL[k as keyof typeof FACE_LABEL] ?? k,
      value: v,
    }));
  const coreRows = (map: Record<string, number>) =>
    Object.entries(map).map(([k, v]) => ({
      label: CORE_LABEL[k as keyof typeof CORE_LABEL] ?? k,
      value: v,
    }));
  const surfaceRows = (map: Record<string, number>) =>
    Object.entries(map).map(([k, v]) => ({
      label: SURFACE_LABEL[k as keyof typeof SURFACE_LABEL] ?? k,
      value: v,
    }));

  const feelWordKeys: FeelWord[] = ["connection", "bite", "plush", "easy_power"];

  return (
    <div className="court-mesh min-h-[calc(100dvh-4rem)]">
      <div className="mx-auto max-w-5xl px-4 py-10 sm:px-6 sm:py-14 space-y-10">
        {/* Hero */}
        <header className="space-y-4">
          <div className="inline-flex flex-wrap items-center gap-2 rounded-full border border-[var(--border-strong)] bg-[var(--bg-elevated)] px-3.5 py-1.5 font-mono-num text-xs font-medium text-[var(--ink-muted)]">
            <Cpu className="h-3.5 w-3.5 text-[var(--accent)]" aria-hidden="true" />
            <span>Feel model: {FEEL_MODEL_VERSION}</span>
            <span>·</span>
            <span>Engine: {ENGINE_VERSION}</span>
          </div>

          <h1 className="font-display text-4xl font-extrabold text-[var(--ink)] sm:text-5xl">
            How we rank padel rackets
          </h1>
          <p className="max-w-2xl text-base leading-relaxed text-[var(--ink-muted)]">
            RacketBrief is completely deterministic: same answers, same shortlist. No brand can pay
            to move up a slot, and no black-box AI reorders your picks. Every table below is read
            live from the exact engine code that scores your quiz.
          </p>
        </header>

        {/* Crucial Caveat Callout */}
        <section className="rounded-3xl border border-[var(--amber)]/40 bg-[var(--amber-soft)]/70 p-6 flex items-start gap-4">
          <span className="mt-0.5 inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-2xl bg-[var(--bg-elevated)] text-[var(--amber)]">
            <AlertCircle className="h-5 w-5" aria-hidden="true" />
          </span>
          <div className="space-y-1.5">
            <h2 className="font-display text-lg font-bold text-[var(--ink)]">
              Spec-based approximation, not lab-tested
            </h2>
            <p className="text-sm leading-relaxed text-[var(--ink)]">
              Our feel scores are derived from published geometry (shape, balance, weight) and
              materials (face, core, surface). They do not measure beam flex, swingweight or ball
              output in a physics lab. Two rackets with identical specs can still play differently
              due to drilling pattern, resin or frame mould — always demo if your club allows it.
            </p>
            <p className="text-xs text-[var(--ink-muted)]">
              Note on carbon weave: <strong>Carbon K-count (3K, 12K, 18K…) is never used in our
              stiffness or feel formula</strong> — weave density varies wildly between brands. We
              only use K-count as a small similarity tie-in on the &ldquo;Like my racket&rdquo; path.
            </p>
          </div>
        </section>

        {/* Section 1: Feel Model Rules */}
        <section aria-labelledby="feel-rules-heading" className="space-y-6">
          <div className="flex items-center gap-2.5">
            <Sliders className="h-5 w-5 text-[var(--accent)]" aria-hidden="true" />
            <h2
              id="feel-rules-heading"
              className="font-display text-2xl font-bold text-[var(--ink)] sm:text-3xl"
            >
              1. The five feel scores (1 to 5, in 0.5 steps)
            </h2>
          </div>
          <p className="text-sm text-[var(--ink-muted)]">
            Each axis starts from either the racket&apos;s shape or a neutral base score, adds the
            adjustments below for every published spec, and clamps to 1–5 rounded to the nearest
            0.5. Unknown specs contribute 0 and lower the racket&apos;s spec confidence badge.
          </p>

          <div className="space-y-6">
            {/* Power */}
            <div className="rounded-3xl rb-card p-6 space-y-4">
              <div className="flex flex-wrap items-baseline justify-between gap-2">
                <h3 className="font-display text-xl font-bold text-[var(--ink)]">Power</h3>
                <span className="text-xs text-[var(--ink-faint)]">
                  Starts from shape (or 3.0 if shape unknown)
                </span>
              </div>
              <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
                <RuleTable title="Shape base" rows={shapeRows(RULES.power.shape)} baseOnly />
                <RuleTable title="Balance" rows={balanceRows(RULES.power.balance)} />
                <RuleTable title="Face" rows={faceRows(RULES.power.face)} />
                <RuleTable title="Core" rows={coreRows(RULES.power.core)} />
              </div>
            </div>

            {/* Control */}
            <div className="rounded-3xl rb-card p-6 space-y-4">
              <div className="flex flex-wrap items-baseline justify-between gap-2">
                <h3 className="font-display text-xl font-bold text-[var(--ink)]">Control</h3>
                <span className="text-xs text-[var(--ink-faint)]">
                  Starts from shape (or 3.0 if shape unknown)
                </span>
              </div>
              <div className="grid gap-3 sm:grid-cols-3">
                <RuleTable title="Shape base" rows={shapeRows(RULES.control.shape)} baseOnly />
                <RuleTable title="Balance" rows={balanceRows(RULES.control.balance)} />
                <RuleTable title="Core" rows={coreRows(RULES.control.core)} />
              </div>
            </div>

            {/* Manoeuvrability */}
            <div className="rounded-3xl rb-card p-6 space-y-4">
              <div className="flex flex-wrap items-baseline justify-between gap-2">
                <h3 className="font-display text-xl font-bold text-[var(--ink)]">
                  Manoeuvrability
                </h3>
                <span className="font-mono-num text-xs text-[var(--ink-faint)]">
                  Base score: {RULES.manoeuvrability.base}
                </span>
              </div>
              <div className="grid gap-3 sm:grid-cols-2">
                <RuleTable title="Balance" rows={balanceRows(RULES.manoeuvrability.balance)} />
                <RuleTable
                  title="Midpoint weight"
                  rows={RULES.manoeuvrability.weight.map(([lo, hi, d]) => ({
                    label:
                      lo === 0 ? `Under ${hi}g` : hi >= 999 ? `${lo}g and above` : `${lo}–${hi}g`,
                    value: d,
                  }))}
                />
              </div>
            </div>

            {/* Comfort */}
            <div className="rounded-3xl rb-card p-6 space-y-4">
              <div className="flex flex-wrap items-baseline justify-between gap-2">
                <h3 className="font-display text-xl font-bold text-[var(--ink)]">Arm comfort</h3>
                <span className="font-mono-num text-xs text-[var(--ink-faint)]">
                  Base score: {RULES.comfort.base}
                </span>
              </div>
              <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
                <RuleTable title="Face" rows={faceRows(RULES.comfort.face)} />
                <RuleTable title="Core" rows={coreRows(RULES.comfort.core)} />
                <RuleTable title="Balance" rows={balanceRows(RULES.comfort.balance)} />
                <RuleTable
                  title="Stated touch"
                  rows={[
                    { label: "Soft", value: RULES.comfort.statedFeel.soft },
                    { label: "Medium", value: RULES.comfort.statedFeel.medium },
                    { label: "Firm / hard", value: RULES.comfort.statedFeel.hard },
                  ]}
                />
              </div>
            </div>

            {/* Grip & Touch */}
            <div className="grid gap-6 lg:grid-cols-2">
              <div className="rounded-3xl rb-card p-6 space-y-4">
                <div className="flex flex-wrap items-baseline justify-between gap-2">
                  <h3 className="font-display text-xl font-bold text-[var(--ink)]">Spin grip</h3>
                  <span className="text-xs text-[var(--ink-faint)]">
                    2.5 neutral if surface unpublished
                  </span>
                </div>
                <RuleTable
                  title="Surface base"
                  rows={surfaceRows(RULES.grip.surface)}
                  baseOnly
                />
                <div className="flex items-center justify-between rounded-2xl border border-[var(--border)] bg-[var(--bg)] px-4 py-3 text-xs">
                  <span className="text-[var(--ink-muted)]">Firm touch bonus</span>
                  <span className="font-mono-num font-bold text-[var(--emerald)]">
                    +{RULES.grip.firmTouchBonus}
                  </span>
                </div>
              </div>

              <div className="rounded-3xl rb-card p-6 space-y-4">
                <div className="flex flex-wrap items-baseline justify-between gap-2">
                  <h3 className="font-display text-xl font-bold text-[var(--ink)]">
                    Touch classification
                  </h3>
                  <span className="font-mono-num text-xs text-[var(--ink-faint)]">
                    ≤ -1 soft · ≥ +1.5 firm · else medium
                  </span>
                </div>
                <p className="text-xs text-[var(--ink-muted)]">
                  If a source explicitly states soft/medium/hard, we use that directly. Otherwise we
                  sum the core and face values below (unknown if core is missing).
                </p>
                <div className="grid gap-3 sm:grid-cols-2">
                  <RuleTable title="Core" rows={coreRows(RULES.touch.core)} />
                  <RuleTable title="Face" rows={faceRows(RULES.touch.face)} />
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* Section 2: Feel Words */}
        <section aria-labelledby="feel-words-heading" className="space-y-5">
          <div className="flex items-center gap-2.5">
            <BookOpen className="h-5 w-5 text-[var(--accent)]" aria-hidden="true" />
            <h2
              id="feel-words-heading"
              className="font-display text-2xl font-bold text-[var(--ink)] sm:text-3xl"
            >
              2. Feel words (plain-English proxies)
            </h2>
          </div>
          <div className="grid gap-4 sm:grid-cols-2">
            {feelWordKeys.map((key) => {
              const fw = FEEL_WORDS[key];
              return (
                <div key={key} className="rounded-3xl rb-card p-5 space-y-2.5">
                  <div className="flex items-center justify-between gap-2">
                    <h3 className="font-display text-lg font-bold text-[var(--ink)]">
                      {fw.label}
                    </h3>
                    <span className="rounded-full bg-[var(--bg-subtle)] px-2.5 py-0.5 font-mono-num text-[11px] text-[var(--ink-muted)]">
                      {key}
                    </span>
                  </div>
                  <p className="text-sm font-medium text-[var(--ink)]">{fw.plain}</p>
                  <p className="text-xs leading-relaxed text-[var(--ink-muted)]">
                    <strong className="text-[var(--ink)]">Rule:</strong> {fw.rule}
                  </p>
                  <p className="border-t border-[var(--border)] pt-2 text-xs text-[var(--ink-faint)]">
                    <strong className="text-[var(--ink-muted)]">Caveat:</strong> {fw.caveat}
                  </p>
                </div>
              );
            })}
          </div>
        </section>

        {/* Section 3: Recommendation Weights & Hard Exclusions */}
        <section aria-labelledby="weights-heading" className="space-y-5">
          <div className="flex items-center gap-2.5">
            <Scale className="h-5 w-5 text-[var(--accent)]" aria-hidden="true" />
            <h2
              id="weights-heading"
              className="font-display text-2xl font-bold text-[var(--ink)] sm:text-3xl"
            >
              3. Recommendation weights &amp; guardrails
            </h2>
          </div>

          <div className="grid gap-6 lg:grid-cols-2">
            <div className="rounded-3xl rb-card p-6 space-y-4">
              <h3 className="font-display text-lg font-bold text-[var(--ink)]">
                Published engine weights
              </h3>
              <dl className="divide-y divide-[var(--border)] text-sm">
                <div className="flex items-center justify-between py-2.5">
                  <dt className="text-[var(--ink-muted)]">Each feel axis match (×5 axes)</dt>
                  <dd className="font-mono-num font-bold text-[var(--ink)]">
                    {WEIGHTS.axis} × (4 − |target − score|)
                  </dd>
                </div>
                <div className="flex items-center justify-between py-2.5">
                  <dt className="text-[var(--ink-muted)]">Kept feel word bonus</dt>
                  <dd className="font-mono-num font-bold text-[var(--ink)]">
                    +{WEIGHTS.feelWord} × match
                  </dd>
                </div>
                <div className="flex items-center justify-between py-2.5">
                  <dt className="text-[var(--ink-muted)]">Requested change bonus / miss penalty</dt>
                  <dd className="font-mono-num font-bold text-[var(--ink)]">
                    ±{WEIGHTS.change}
                  </dd>
                </div>
                <div className="flex items-center justify-between py-2.5">
                  <dt className="text-[var(--ink-muted)]">Level mismatch penalty (≥ 2 tiers apart)</dt>
                  <dd className="font-mono-num font-bold text-[var(--rose)]">
                    −{WEIGHTS.levelPenalty}
                  </dd>
                </div>
                <div className="flex items-center justify-between py-2.5">
                  <dt className="text-[var(--ink-muted)]">
                    Like-my-racket similarity (shape / face / core / balance / weight / K / surface / brand)
                  </dt>
                  <dd className="font-mono-num text-xs font-bold text-[var(--ink)]">
                    {WEIGHTS.similarity.shape} / {WEIGHTS.similarity.face} /{" "}
                    {WEIGHTS.similarity.core} / {WEIGHTS.similarity.balance} /{" "}
                    {WEIGHTS.similarity.weight} / {WEIGHTS.similarity.carbonK} /{" "}
                    {WEIGHTS.similarity.surface} / {WEIGHTS.similarity.brand}
                  </dd>
                </div>
                <div className="flex items-center justify-between py-2.5">
                  <dt className="text-[var(--ink-muted)]">Low / medium spec confidence penalty</dt>
                  <dd className="font-mono-num font-bold text-[var(--rose)]">−1.0 / −0.3</dd>
                </div>
              </dl>
            </div>

            <div className="rounded-3xl rb-card p-6 space-y-4">
              <h3 className="flex items-center gap-2 font-display text-lg font-bold text-[var(--ink)]">
                <ShieldCheck className="h-5 w-5 text-[var(--emerald)]" aria-hidden="true" />
                Hard exclusions &amp; shortlist diversity
              </h3>
              <ul className="space-y-2.5 text-sm text-[var(--ink-muted)] leading-relaxed">
                <li>
                  <strong className="text-[var(--ink)]">Hard budget cap:</strong> rackets above your
                  chosen £ limit are excluded rather than nudged in.
                </li>
                <li>
                  <strong className="text-[var(--ink)]">Arm protection:</strong> &ldquo;Often
                  sore&rdquo; excludes firm frames, unknown touch and high-balance head-heavy frames;
                  &ldquo;Sometimes aches&rdquo; excludes firm touch.
                </li>
                <li>
                  <strong className="text-[var(--ink)]">Beginner guardrail:</strong> excludes
                  diamond shapes and pro-level frames for beginners.
                </li>
                <li>
                  <strong className="text-[var(--ink)]">Audience defaults:</strong> unisex adult
                  rackets by default; tap <em>Show women&apos;s models</em>, <em>Women&apos;s</em>,
                  or <em>Junior</em> in the quiz or results bar to switch.
                </li>
                <li>
                  <strong className="text-[var(--ink)]">Absolute Fit dots (1–5):</strong> measured
                  from mean distance to your target across all 5 axes (≤0.25 → 5, ≤0.5 → 4, ≤0.9 →
                  3, ≤1.4 → 2, else 1), minus 1 dot when spec confidence is low.
                </li>
                <li>
                  <strong className="text-[var(--ink)]">Shortlist diversity &amp; full list:</strong>{" "}
                  max 5 picks, grouped by model family (yearly refreshes &amp; colourways) so you
                  get genuine variety, max 2 per brand, plus <em>Cheaper twin / Best value</em> and{" "}
                  <em>Different brand</em> slots. On &ldquo;Like my racket&rdquo;, requested changes
                  must move in the requested direction whenever specs can tell. You can also open
                  the full ranked list under every result.
                </li>
              </ul>
            </div>
          </div>
        </section>

        <div className="flex flex-wrap items-center justify-between gap-4 border-t border-[var(--border)] pt-6">
          <Link
            href="/find/upgrade"
            className="inline-flex items-center gap-2 rounded-2xl bg-[var(--volt)] px-5 py-3 text-sm font-bold text-[var(--volt-ink)] hover:bg-[var(--volt-hover)]"
          >
            Try the finder now →
          </Link>
          <Link
            href="/disclosure"
            className="text-sm font-semibold text-[var(--accent)] hover:underline"
          >
            Read our commercial disclosure
          </Link>
          <Link
            href="/privacy"
            className="text-sm font-semibold text-[var(--ink)] hover:text-[var(--accent)] hover:underline"
          >
            Privacy policy
          </Link>
        </div>
      </div>
    </div>
  );
}
