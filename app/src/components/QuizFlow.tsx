"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { usePartnerHref } from "./partnerHref";
import Link from "next/link";
import {
  ArrowLeft, ArrowRight, Check, ExternalLink, Feather, Flame, Heart,
  PoundSterling, Search, Target, Wind, X,
} from "lucide-react";
import { encodeProfile, type Axis, type Path, type Profile } from "@engine/engine";
import { FEEL_WORDS, type FeelWord } from "@engine/feel";
import { countMatchingSlim, fuzzySearchSlim, type QuizCatalogue } from "@/lib/slim";
import { formatPriceGbp, SHAPE_LABEL } from "@/lib/format";
import { SimilarRacketPhoto } from "./SimilarRacketPhoto";
import { FinderAudience } from "./FinderAudience";
import { QuizArt } from "./QuizArt";
import styles from "./QuizFlow.module.css";

const budgetOptions = (cap: number[]) => [
  ...cap.map((value) => ({ value, label: `Up to £${value}` })),
  { value: null, label: "No budget cap" },
];

const budgets = {
  first: budgetOptions([100, 150, 200]),
  upgrade: budgetOptions([120, 180, 250]),
  like: budgetOptions([150, 220, 300]),
};

const singles = {
  arm: {
    title: "How does your arm feel after play?",
    key: "arm",
    options: [
      { value: "none", label: "Never bothers me", hint: "Any touch" },
      { value: "sometimes", label: "Sometimes aches", hint: "Skip firm rackets" },
      { value: "often", label: "Often sore", hint: "Skip firm or unknown touch and high balance" },
    ],
  },
  weight: {
    title: "What weight feels right?",
    key: "weightPref",
    options: [
      { value: "light", label: "Lighter & quicker", hint: "Fast volleys" },
      { value: "standard", label: "Standard", hint: "All-round play" },
      { value: "heavy", label: "Heavier", hint: "Steady blocks" },
      { value: "unsure", label: "Not sure yet", hint: "Easy handling" },
    ],
  },
  frequency: {
    title: "How often do you play?",
    key: "frequency",
    options: [
      { value: "rarely", label: "Occasionally" },
      { value: "weekly", label: "Once a week" },
      { value: "often", label: "2+ times a week" },
    ],
  },
  side: {
    title: "Which side of the court do you play?",
    key: "side",
    options: [
      { value: "left", label: "Left side", hint: "More power" },
      { value: "right", label: "Right side", hint: "More control" },
      { value: "both", label: "Both sides equally", hint: "Balanced play" },
    ],
  },
  level: {
    title: "What’s your level?",
    key: "level",
    options: [
      { value: "beginner", label: "Beginner", hint: "Learning to rally" },
      { value: "intermediate", label: "Intermediate", hint: "Playing off the glass" },
      { value: "advanced", label: "Advanced", hint: "Consistent bandejas" },
    ],
  },
  frustration: {
    title: "What would you fix first?",
    key: "frustration",
    options: [
      { value: "flies_long", label: "Ball flies long" },
      { value: "lacks_punch", label: "Lacks punch" },
      { value: "feels_heavy", label: "Feels heavy" },
      { value: "mishits", label: "Too many mishits" },
      { value: "arm_tired", label: "Arm gets tired" },
      { value: "none", label: "Just ready to step up" },
    ],
  },
  spin: {
    title: "Want extra help with spin?",
    key: "spin",
    options: [
      { value: true, label: "Yes", hint: "Favour rough faces" },
      { value: false, label: "Not a priority", hint: "Any surface" },
    ],
  },
} as const;

const keepOptions: { key: FeelWord | Axis; label: string; hint: string }[] = [
  { key: "connection", label: FEEL_WORDS.connection.label, hint: "Crisp feedback" },
  { key: "bite", label: FEEL_WORDS.bite.label, hint: "Grip for spin" },
  { key: "plush", label: FEEL_WORDS.plush.label, hint: "Soft impact" },
  { key: "easy_power", label: FEEL_WORDS.easy_power.label, hint: "Less swing effort" },
  { key: "control", label: "Control", hint: "Precise placement" },
  { key: "power", label: "Power", hint: "Stronger smashes" },
  { key: "manoeuvrability", label: "Quick handling", hint: "Faster reactions" },
  { key: "comfort", label: "Arm comfort", hint: "Gentle on the elbow" },
];

const changeOptions = [
  { key: "more_power", label: "More power", Icon: Flame },
  { key: "more_control", label: "More control", Icon: Target },
  { key: "softer", label: "Softer feel", Icon: Heart },
  { key: "lighter", label: "Lighter", Icon: Feather },
  { key: "cheaper", label: "Over 15% cheaper", Icon: PoundSterling },
  { key: "more_grip", label: "More spin grip", Icon: Wind },
] as const;

type StepId = keyof typeof singles | "budget" | "liked" | "keep" | "change";

const paths: Record<Path, { title: string; steps: StepId[] }> = {
  first: { title: "Buying my first racket", steps: ["budget", "arm", "weight", "frequency"] },
  upgrade: { title: "Ready to upgrade", steps: ["side", "level", "budget", "arm", "frustration", "spin"] },
  like: { title: "Like my racket", steps: ["liked", "keep", "change", "budget", "arm"] },
};

function toggle<T>(values: T[] = [], value: T) {
  return values.includes(value) ? values.filter((v) => v !== value) : [...values.slice(-1), value];
}

export function QuizFlow({ path, slimItems, initialProfile }: QuizCatalogue & { initialProfile: Profile }) {
  const router = useRouter();
  const partnerHref = usePartnerHref();
  const { title, steps } = paths[path];
  const [step, setStep] = useState(0);
  const current = steps[step];
  const [profile, setProfile] = useState(initialProfile);
  const [query, setQuery] = useState("");
  const stage = useRef<HTMLDivElement>(null);
  const timer = useRef<number | null>(null);
  const previous = useRef(current);
  const choices = path === "like" ? slimItems : null;
  const liked = choices?.find((item) => item.id === profile.likedId);
  const matches = useMemo(() => countMatchingSlim(slimItems, profile), [slimItems, profile]);
  const ukOnly = profile.ukStockOnly ?? true;
  const models = useMemo(() => {
    if (!choices) return [];
    const results = fuzzySearchSlim(choices, query, 12);
    return !query && liked ? [liked, ...results.filter((r) => r.id !== liked.id)].slice(0, 12) : results;
  }, [choices, query, liked]);

  const cancelAdvance = useCallback(() => {
    if (timer.current !== null) window.clearTimeout(timer.current);
    timer.current = null;
  }, []);
  useEffect(() => cancelAdvance, [cancelAdvance]);

  const back = useCallback(() => {
    cancelAdvance();
    if (step > 0) setStep(step - 1);
    else router.push(partnerHref("/"));
  }, [step, router, cancelAdvance, partnerHref]);

  const next = useCallback((answers = profile) => {
    cancelAdvance();
    if (step + 1 < steps.length) setStep(step + 1);
    else router.push(partnerHref(`/results?${encodeProfile(answers)}`));
  }, [step, steps.length, profile, router, cancelAdvance, partnerHref]);

  function select(answers: Profile) {
    // Briefly show the chosen tile, without letting a second tap skip a step.
    if (timer.current !== null) return;
    setProfile(answers);
    timer.current = window.setTimeout(() => next(answers), 120);
  }

  useEffect(() => {
    if (previous.current === current) return;
    previous.current = current;
    const target = stage.current?.querySelector<HTMLElement>(current === "liked" ? "input" : "h1");
    target?.focus({ preventScroll: true });
    stage.current?.scrollIntoView({ block: "start", behavior: "instant" });
  }, [current]);

  useEffect(() => {
    function shortcut(event: KeyboardEvent) {
      const el = event.target as HTMLElement;
      if (event.defaultPrevented || event.repeat || event.metaKey || event.ctrlKey || event.altKey) return;
      if (el !== document.body && !el.closest("#main-content")) return;
      if (el.matches("input, textarea, select, [contenteditable]")) return;
      if (event.key === "Escape") {
        event.preventDefault();
        back();
      } else if (/^[1-9]$/.test(event.key)) {
        const answer = stage.current?.querySelectorAll<HTMLButtonElement>("[data-answer]")[Number(event.key) - 1];
        answer?.click();
      } else if (event.key === "Enter" && !el.closest("a, button, summary")) {
        if (current === "keep" || current === "change" || (current === "liked" && liked)) next();
      }
    }
    window.addEventListener("keydown", shortcut);
    return () => window.removeEventListener("keydown", shortcut);
  }, [current, back, next, liked]);

  const question = current === "budget" ? {
    title: "What’s your budget?", key: "budgetMax" as const, options: budgets[path],
  } : current === "liked" || current === "keep" || current === "change" ? null : singles[current];

  return (
    <div className={styles.quiz}>
      <div className={styles.top}>
        <button type="button" onClick={back}>
          <ArrowLeft size={18} aria-hidden /> {step ? "Back" : "Home"}
        </button>
        <span>{title}</span>
        <span>{step + 1}/{steps.length}</span>
      </div>
      <div className={styles.progress} role="progressbar" aria-label="Quiz progress"
        aria-valuemin={0} aria-valuenow={step + 1} aria-valuemax={steps.length}>
        {steps.map((s, i) => <span key={s} data-filled={i <= step} />)}
      </div>
      <div className={styles.context}>
        <span role="status">
          {matches} {ukOnly ? "UK-stocked" : "total"} {matches === 1 ? "racket matches" : "rackets match"}
        </span>
        <details className="rb-details">
          <summary>
            {profile.audience === "junior" ? "Junior" : profile.audience === "women" ? "Women’s only"
              : profile.audience === "any" || profile.weightPref === "light" ? "All adults" : "Unisex"}
          </summary>
          <FinderAudience profile={profile} onChange={setProfile} />
        </details>
      </div>
      {matches === 0 && ukOnly && (
        <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl bg-[var(--amber-soft)] p-3 text-sm">
          No UK stock matches. Try a different budget or
          <button type="button" onClick={() => setProfile({ ...profile, ukStockOnly: false })}
            className="min-h-11 cursor-pointer font-semibold underline">Include all stock</button>
        </div>
      )}

      <div ref={stage} key={current} className={styles.stage}>
        {question && current !== "liked" && current !== "keep" && current !== "change" && (
          <>
            <h1 tabIndex={-1}>{question.title}</h1>
            <div className={styles.tiles} data-count={question.options.length}>
              {question.options.map((option, index) => {
                const selected = profile[question.key] === option.value;
                return (
                  <button type="button" key={option.label} data-answer aria-pressed={selected}
                    onClick={() => select({ ...profile, [question.key]: option.value })}>
                    <QuizArt step={current} index={index} />
                    <span>
                      {option.label}
                      {"hint" in option && <small>{option.hint}</small>}
                    </span>
                    <i aria-hidden="true">
                      {selected ? <Check size={18} /> : <ArrowRight size={18} />}
                    </i>
                    <kbd aria-hidden="true">{index + 1}</kbd>
                  </button>
                );
              })}
            </div>
            <p className={styles.shortcuts}>Press 1–{question.options.length} to choose · Esc to go back</p>
          </>
        )}

        {current === "liked" && (
          <>
            <h1 tabIndex={-1}>Which racket do you love?</h1>
            <div className={styles.search}>
              <Search size={20} aria-hidden />
              <input type="search" value={query} onChange={(e) => setQuery(e.target.value)}
                aria-label="Search for the racket you love" placeholder="Brand, model or year" />
            </div>
            <div className={styles.models}>
              {models.map((item) => (
                <button type="button" key={item.id} aria-pressed={item.id === liked?.id}
                  onClick={() => select({ ...profile, likedId: item.id })}>
                  <SimilarRacketPhoto entry={item} variant="compare" className={styles.photo} />
                  <span>
                    <small>{item.brand} {item.year}</small>
                    <strong>{item.model}</strong>
                    <small>
                      {[item.shape && SHAPE_LABEL[item.shape], item.bestPriceGbp != null && formatPriceGbp(item.bestPriceGbp)]
                        .filter(Boolean).join(" · ")}
                    </small>
                  </span>
                  {item.id === liked?.id && <Check size={18} aria-hidden />}
                </button>
              ))}
            </div>
            {!models.length && (
              <p role="status">
                No matches. Try a brand or <Link href="/find/upgrade" className="underline">start without a model</Link>.
              </p>
            )}
          </>
        )}

        {(current === "keep" || current === "change") && (
          <>
            {liked && (
              <Link href={`/rackets/${liked.id}`} className="flex items-center gap-1 text-sm font-semibold text-[var(--accent)]">
                {liked.brand} {liked.model} {liked.year} <ExternalLink size={14} aria-hidden />
              </Link>
            )}
            <h1 tabIndex={-1}>{current === "keep" ? "What would you keep?" : "What would you change?"}</h1>
            <div className={styles.multi}>
              {current === "keep" ? keepOptions.map(({ key, label, hint }) => (
                <button type="button" key={key} aria-label={label} aria-pressed={!!profile.keep?.includes(key)}
                  onClick={() => setProfile({ ...profile, keep: toggle(profile.keep, key) })}>
                  {label}
                  <small>{hint}</small>
                  <Check size={18} aria-hidden />
                </button>
              )) : changeOptions.map(({ key, label, Icon }) => (
                <button type="button" key={key} aria-pressed={!!profile.change?.includes(key)}
                  onClick={() => setProfile({ ...profile, change: toggle(profile.change, key) })}>
                  <Icon size={22} aria-hidden /> {label}
                  <Check size={18} aria-hidden />
                </button>
              ))}
            </div>
            <div className={styles.continue}>
              <span role="status">Selected {profile[current]?.length ?? 0}/2</span>
              <button type="button" onClick={() => next()}>
                {current === "keep" && !profile.keep?.length ? "Skip this step" : "Continue"} <ArrowRight size={17} aria-hidden />
              </button>
            </div>
            {current === "change" ? (
              <button type="button" className="min-h-11 cursor-pointer text-sm font-semibold underline"
                onClick={() => select({ ...profile, change: [] })}>Nothing — keep it as close as possible</button>
            ) : (
              <details className="rb-details text-sm">
                <summary className="min-h-11 cursor-pointer font-semibold">What the feel terms mean</summary>
                <dl>
                  {Object.values(FEEL_WORDS).map((word) => (
                    <div key={word.label} className="mb-3">
                      <dt className="font-bold">{word.label}</dt>
                      <dd>{word.plain} {word.rule} {word.caveat}</dd>
                    </div>
                  ))}
                </dl>
              </details>
            )}
          </>
        )}
      </div>
    </div>
  );
}
