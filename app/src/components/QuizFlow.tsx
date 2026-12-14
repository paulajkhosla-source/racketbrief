"use client";

import React, { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { AnimatePresence, motion } from "motion/react";
import {
  ArrowLeft,
  ArrowRight,
  Check,
  Search,
  Sparkles,
  X,
} from "lucide-react";
import type { Axis, Path, Profile } from "@engine/engine";
import { encodeProfile } from "@engine/engine";
import { FEEL_WORDS, type FeelWord } from "@engine/feel";
import { countMatchingSlim, fuzzySearchSlim, type QuizCatalogue } from "@/lib/slim";
import { formatPriceGbp, SHAPE_LABEL } from "@/lib/format";
import { RacketPhoto } from "./RacketPhoto";
import { FeelWordTooltip } from "./FeelWordTooltip";

interface ChoiceOption<T> {
  value: T;
  label: string;
  hint: string;
}

const BUDGET_FIRST: ChoiceOption<number | null>[] = [
  { value: 100, label: "Under £100", hint: "Smart starter territory — plenty of forgiving frames" },
  { value: 150, label: "Up to £150", hint: "Sweet spot for comfort and durability" },
  { value: 200, label: "Up to £200", hint: "Opens up mid-range club rackets too" },
  { value: null, label: "No budget cap", hint: "Show the best match regardless of price" },
];

const BUDGET_UPGRADE: ChoiceOption<number | null>[] = [
  { value: 120, label: "Under £120", hint: "Value improver options and last season's models" },
  { value: 180, label: "Up to £180", hint: "Wide choice of club-level carbon & hybrid frames" },
  { value: 250, label: "Up to £250", hint: "Includes flagship and pro-tier builds" },
  { value: null, label: "No budget cap", hint: "Show the closest match at any UK price" },
];

const BUDGET_LIKE: ChoiceOption<number | null>[] = [
  { value: 150, label: "Under £150", hint: "Look for keen-priced alternatives" },
  { value: 220, label: "Up to £220", hint: "Covers most current-season UK models" },
  { value: 300, label: "Up to £300", hint: "Includes premium flagship frames" },
  { value: null, label: "No budget cap", hint: "Pure feel match first" },
];

const ARM_OPTIONS: ChoiceOption<NonNullable<Profile["arm"]>>[] = [
  { value: "none", label: "Never bothers me", hint: "All touch profiles stay on the table" },
  {
    value: "sometimes",
    label: "Sometimes aches",
    hint: "Rules out firm frames and leans towards kinder cores",
  },
  {
    value: "often",
    label: "Often sore — protect my arm",
    hint: "Strictly avoids firm touch, unknown touch and head-heavy balance",
  },
];

const WEIGHT_OPTIONS: ChoiceOption<NonNullable<Profile["weightPref"]>>[] = [
  { value: "light", label: "Lighter & quicker", hint: "Easier to whip round at the net" },
  { value: "standard", label: "Standard all-round", hint: "Balanced stability around 360–368g" },
  { value: "heavy", label: "Solid / heavier", hint: "More mass behind the ball on volleys and smashes" },
  { value: "unsure", label: "Not sure yet", hint: "We'll favour an easy-handling middle ground" },
];

const FREQUENCY_OPTIONS: ChoiceOption<NonNullable<Profile["frequency"]>>[] = [
  { value: "rarely", label: "Just trying it / rarely", hint: "A few games a month" },
  { value: "weekly", label: "Once a week", hint: "Regular social or club sessions" },
  { value: "often", label: "2+ times a week", hint: "Playing often and improving quickly" },
];

const SIDE_OPTIONS: ChoiceOption<NonNullable<Profile["side"]>>[] = [
  { value: "left", label: "Left side", hint: "More overheads, smashes and finishing points" },
  { value: "right", label: "Right side", hint: "Building points, lobs, control and wall defence" },
  { value: "both", label: "Both sides equally", hint: "Need a balanced frame that does a bit of everything" },
];

const LEVEL_OPTIONS: ChoiceOption<NonNullable<Profile["level"]>>[] = [
  { value: "beginner", label: "Beginner", hint: "Getting rallies going — excludes unforgiving diamonds & pro frames" },
  { value: "intermediate", label: "Intermediate", hint: "Comfortable off the glass, playing regular club matches" },
  { value: "advanced", label: "Advanced", hint: "Fast volleys, bandejas and consistent sweet-spot contact" },
];

const FRUSTRATION_OPTIONS: ChoiceOption<NonNullable<Profile["frustration"]>>[] = [
  { value: "flies_long", label: "Ball flies long", hint: "Want tighter control so lobs and blocks stay in" },
  { value: "lacks_punch", label: "Lacks punch", hint: "Want more free power on volleys and overheads" },
  { value: "feels_heavy", label: "Feels heavy", hint: "Want quicker handling at the net" },
  { value: "mishits", label: "Too many mishits", hint: "Want a larger, more forgiving sweet spot" },
  { value: "arm_tired", label: "Arm gets tired", hint: "Want softer impact and less vibration" },
  { value: "none", label: "None — just ready to step up", hint: "Balanced upgrade without fixing a single fault" },
];

const SPIN_OPTIONS: ChoiceOption<boolean>[] = [
  { value: true, label: "Yes — help me bite the ball", hint: "Prioritises sand grit or 3D rough faces for slice and viboras" },
  { value: false, label: "Not a priority", hint: "Keep smooth and rough faces equally open" },
];

const KEEP_OPTIONS: { key: FeelWord | Axis; label: string; hint: string; feelWord?: FeelWord }[] = [
  { key: "connection", label: FEEL_WORDS.connection.label, hint: FEEL_WORDS.connection.plain, feelWord: "connection" },
  { key: "bite", label: FEEL_WORDS.bite.label, hint: FEEL_WORDS.bite.plain, feelWord: "bite" },
  { key: "plush", label: FEEL_WORDS.plush.label, hint: FEEL_WORDS.plush.plain, feelWord: "plush" },
  { key: "easy_power", label: FEEL_WORDS.easy_power.label, hint: FEEL_WORDS.easy_power.plain, feelWord: "easy_power" },
  { key: "control", label: "Control", hint: "Predictable placement and generous sweet spot" },
  { key: "power", label: "Power", hint: "Put-away punch on overheads and smashes" },
  { key: "manoeuvrability", label: "Quick handling", hint: "Fast reactions in net exchanges" },
  { key: "comfort", label: "Arm comfort", hint: "Easy on the elbow over long matches" },
];

const CHANGE_OPTIONS: {
  key: NonNullable<Profile["change"]>[number];
  label: string;
  hint: string;
}[] = [
  { key: "more_power", label: "More power", hint: "Extra pop on smashes and fast volleys" },
  { key: "more_control", label: "More control", hint: "Calmer response and tighter depth" },
  { key: "softer", label: "Softer feel", hint: "More cushion and kinder on the arm" },
  { key: "lighter", label: "Lighter / quicker", hint: "Faster swing speed at the net" },
  { key: "cheaper", label: "Cheaper price", hint: "Aim at least 15% below your current racket" },
  { key: "more_grip", label: "More spin grip", hint: "Rougher surface to bite the ball" },
];

type StepId =
  | "budget"
  | "arm"
  | "weight"
  | "frequency"
  | "side"
  | "level"
  | "frustration"
  | "spin"
  | "liked"
  | "keep"
  | "change";

const STEPS_BY_PATH: Record<Path, StepId[]> = {
  first: ["budget", "arm", "weight", "frequency"],
  upgrade: ["side", "level", "budget", "arm", "frustration", "spin"],
  like: ["liked", "keep", "change", "budget", "arm"],
};

const PATH_TITLE: Record<Path, string> = {
  first: "Buying my first racket",
  upgrade: "Ready to upgrade",
  like: "Like my racket",
};

export function QuizFlow({
  path,
  slimItems,
  initialProfile,
}: QuizCatalogue & { initialProfile: Profile }) {
  const router = useRouter();
  const steps = STEPS_BY_PATH[path];
  const [stepIdx, setStepIdx] = useState(0);
  const [direction, setDirection] = useState(1);
  const [profile, setProfile] = useState<Profile>({
    ...initialProfile,
    path,
  });
  const [searchQuery, setSearchQuery] = useState("");
  const searchInputRef = useRef<HTMLInputElement>(null);
  const advanceTimerRef = useRef<number | null>(null);

  useEffect(() => {
    return () => {
      if (advanceTimerRef.current != null) window.clearTimeout(advanceTimerRef.current);
    };
  }, []);

  const currentStep = steps[stepIdx];
  const progressPct = Math.round(((stepIdx + 1) / steps.length) * 100);

  const searchItems = path === "like" ? slimItems : null;
  const likedRacket = useMemo(
    () => (profile.likedId ? searchItems?.find((x) => x.id === profile.likedId) : undefined),
    [profile.likedId, searchItems]
  );

  const searchResults = useMemo(
    () => (searchItems ? fuzzySearchSlim(searchItems, searchQuery, 12) : []),
    [searchItems, searchQuery]
  );

  const matchCount = useMemo(
    () => countMatchingSlim(slimItems, profile),
    [slimItems, profile]
  );

  const ukOnly = profile.ukStockOnly ?? true;

  const finishQuiz = useCallback(
    (finalProfile: Profile) => {
      const qs = encodeProfile(finalProfile);
      router.push(`/results?${qs}`);
    },
    [router]
  );

  const goNext = useCallback(
    (nextProfile?: Profile) => {
      const targetProfile = nextProfile ?? profile;
      if (stepIdx + 1 >= steps.length) {
        finishQuiz(targetProfile);
      } else {
        setDirection(1);
        setStepIdx((i) => i + 1);
      }
    },
    [finishQuiz, profile, stepIdx, steps.length]
  );

  const goBack = useCallback(() => {
    if (stepIdx > 0) {
      setDirection(-1);
      setStepIdx((i) => i - 1);
    } else {
      router.push("/");
    }
  }, [router, stepIdx]);

  const chooseSingle = useCallback(
    <K extends keyof Profile>(key: K, value: Profile[K]) => {
      const next: Profile = { ...profile, [key]: value };
      setProfile(next);
      if (advanceTimerRef.current != null) window.clearTimeout(advanceTimerRef.current);
      advanceTimerRef.current = window.setTimeout(() => goNext(next), 120);
    },
    [goNext, profile]
  );

  const toggleKeep = (key: FeelWord | Axis) => {
    setProfile((prev) => {
      const cur = prev.keep ?? [];
      if (cur.includes(key)) {
        return { ...prev, keep: cur.filter((x) => x !== key) };
      }
      if (cur.length >= 2) {
        return { ...prev, keep: [cur[1], key] };
      }
      return { ...prev, keep: [...cur, key] };
    });
  };

  const toggleChange = (key: NonNullable<Profile["change"]>[number]) => {
    setProfile((prev) => {
      const cur = prev.change ?? [];
      if (cur.includes(key)) {
        return { ...prev, change: cur.filter((x) => x !== key) };
      }
      if (cur.length >= 2) {
        return { ...prev, change: [cur[1], key] };
      }
      return { ...prev, change: [...cur, key] };
    });
  };

  // Focus search input automatically on "liked" step
  useEffect(() => {
    if (currentStep === "liked") {
      searchInputRef.current?.focus();
    }
  }, [currentStep]);

  // Keyboard shortcuts (1-9 for single choice, Enter for multi-choice continue, Escape for back)
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement | null;
      const isTyping =
        target && (target.tagName === "INPUT" || target.tagName === "TEXTAREA");

      if (e.key === "Escape" && !isTyping) {
        e.preventDefault();
        goBack();
        return;
      }

      if (isTyping) return;

      if (e.key === "Enter") {
        if (currentStep === "keep" || currentStep === "change") {
          e.preventDefault();
          goNext();
        } else if (currentStep === "liked" && profile.likedId) {
          e.preventDefault();
          goNext();
        }
        return;
      }

      const num = Number(e.key);
      if (!Number.isInteger(num) || num < 1 || num > 9) return;
      const idx = num - 1;

      if (currentStep === "budget") {
        const opts = path === "first" ? BUDGET_FIRST : path === "like" ? BUDGET_LIKE : BUDGET_UPGRADE;
        if (opts[idx]) chooseSingle("budgetMax", opts[idx].value);
      } else if (currentStep === "arm" && ARM_OPTIONS[idx]) {
        chooseSingle("arm", ARM_OPTIONS[idx].value);
      } else if (currentStep === "weight" && WEIGHT_OPTIONS[idx]) {
        chooseSingle("weightPref", WEIGHT_OPTIONS[idx].value);
      } else if (currentStep === "frequency" && FREQUENCY_OPTIONS[idx]) {
        chooseSingle("frequency", FREQUENCY_OPTIONS[idx].value);
      } else if (currentStep === "side" && SIDE_OPTIONS[idx]) {
        chooseSingle("side", SIDE_OPTIONS[idx].value);
      } else if (currentStep === "level" && LEVEL_OPTIONS[idx]) {
        chooseSingle("level", LEVEL_OPTIONS[idx].value);
      } else if (currentStep === "frustration" && FRUSTRATION_OPTIONS[idx]) {
        chooseSingle("frustration", FRUSTRATION_OPTIONS[idx].value);
      } else if (currentStep === "spin" && SPIN_OPTIONS[idx]) {
        chooseSingle("spin", SPIN_OPTIONS[idx].value);
      }
    };

    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [chooseSingle, currentStep, goBack, goNext, path, profile.likedId]);

  const budgetOptions =
    path === "first" ? BUDGET_FIRST : path === "like" ? BUDGET_LIKE : BUDGET_UPGRADE;

  return (
    <div className="mx-auto max-w-3xl px-4 py-8 sm:px-6 sm:py-12">
      {/* Top Quiz Bar */}
      <div className="mb-8 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <button
            type="button"
            onClick={goBack}
            className="inline-flex items-center gap-1.5 rounded-xl border border-[var(--border)] bg-[var(--bg-elevated)] px-3 py-1.5 text-sm font-medium text-[var(--ink)] transition hover:border-[var(--border-strong)] cursor-pointer"
          >
            <ArrowLeft className="h-4 w-4" aria-hidden="true" />
            {stepIdx === 0 ? "Home" : "Back"}
          </button>

          <div className="flex items-center gap-2">
            <span className="text-xs font-semibold uppercase tracking-[0.12em] text-[var(--ink-faint)]">
              {PATH_TITLE[path]}
            </span>
            <span className="font-mono-num text-xs font-semibold text-[var(--ink)]">
              {stepIdx + 1}/{steps.length}
            </span>
          </div>

          {/* Live matching count pill */}
          <div
            aria-live="polite"
            className={`inline-flex items-center gap-2 rounded-full border px-3.5 py-1.5 text-xs font-semibold transition-colors ${
              matchCount > 0
                ? "border-[var(--border-strong)] bg-[var(--bg-elevated)] text-[var(--ink)]"
                : "border-[var(--amber)]/40 bg-[var(--amber-soft)] text-[var(--amber)]"
            }`}
          >
            <span
              className={`h-2 w-2 rounded-full ${
                matchCount > 0 ? "bg-[var(--emerald)]" : "bg-[var(--amber)]"
              }`}
            />
            <span className="font-mono-num">
              {matchCount} {ukOnly ? "UK-stocked" : "total"}{" "}
              {matchCount === 1 ? "racket matches" : "rackets match"}
            </span>
          </div>
        </div>

        {/* Progress Bar */}
        <div
          role="progressbar"
          aria-valuenow={progressPct}
          aria-valuemin={0}
          aria-valuemax={100}
          aria-label="Quiz progress"
          className="h-1.5 w-full overflow-hidden rounded-full bg-[var(--bg-subtle)]"
        >
          <motion.div
            className="h-full rounded-full bg-[var(--volt)]"
            initial={false}
            animate={{ width: `${progressPct}%` }}
            transition={{ type: "spring", stiffness: 280, damping: 30 }}
          />
        </div>

        {/* Audience filter chips (default = adult / unisex only) */}
        <div className="flex flex-wrap items-center gap-1.5 pt-0.5 text-xs">
          <span className="mr-1 font-semibold text-[var(--ink-faint)]">Frames:</span>
          {(
            [
              { value: "any", label: "Show women's models" },
              { value: "women", label: "Women's" },
              { value: "junior", label: "Junior" },
            ] as const
          ).map((chip) => {
            const active = profile.audience === chip.value;
            return (
              <button
                key={chip.value}
                type="button"
                aria-pressed={active}
                onClick={() =>
                  setProfile((p) => ({
                    ...p,
                    audience: p.audience === chip.value ? undefined : chip.value,
                  }))
                }
                className={`rounded-full border px-3 py-1 font-medium transition cursor-pointer ${
                  active
                    ? "border-[var(--volt)] bg-[var(--volt)] text-[var(--volt-ink)] font-semibold"
                    : "border-[var(--border)] bg-[var(--bg-elevated)] text-[var(--ink-muted)] hover:border-[var(--border-strong)] hover:text-[var(--ink)]"
                }`}
              >
                {chip.label}
              </button>
            );
          })}
          {!profile.audience && (
            <span className="ml-1 text-[11px] text-[var(--ink-faint)]">
              Unisex adult by default
            </span>
          )}
        </div>

        {/* Helpful escape hatch if 0 UK-stocked rackets match */}
        {matchCount === 0 && ukOnly && (
          <div className="flex flex-wrap items-center justify-between gap-2 rounded-2xl border border-[var(--amber)]/35 bg-[var(--amber-soft)] px-4 py-2.5 text-xs text-[var(--ink)]">
            <span>
              No UK in-stock rackets fit these exact limits yet. You can relax a budget/arm option
              or include out-of-stock / EU listings.
            </span>
            <button
              type="button"
              onClick={() => setProfile((p) => ({ ...p, ukStockOnly: false }))}
              className="rounded-lg bg-[var(--bg-elevated)] px-3 py-1 font-semibold text-[var(--ink)] border border-[var(--border-strong)] cursor-pointer"
            >
              Include all stock
            </button>
          </div>
        )}
      </div>

      {/* Animated Question Stage */}
      <AnimatePresence mode="wait" custom={direction}>
        <motion.div
          key={currentStep}
          custom={direction}
          initial={{ opacity: 0, x: direction * 28 }}
          animate={{ opacity: 1, x: 0 }}
          exit={{ opacity: 0, x: direction * -28 }}
          transition={{ duration: 0.24, ease: [0.22, 1, 0.36, 1] }}
          className="space-y-6"
        >
          {currentStep === "budget" && (
            <SingleChoiceScreen
              title="What is your budget?"
              subtitle="We treat this as a hard cap against today's best UK in-stock price."
              options={budgetOptions}
              selected={profile.budgetMax ?? null}
              hasSelected={profile.budgetMax !== undefined}
              onSelect={(v) => chooseSingle("budgetMax", v)}
            />
          )}

          {currentStep === "arm" && (
            <SingleChoiceScreen
              title="How is your arm or elbow after playing?"
              subtitle="If you get tennis or padel elbow, we rule out firm frames and high head-heavy balance."
              options={ARM_OPTIONS}
              selected={profile.arm}
              hasSelected={profile.arm !== undefined}
              onSelect={(v) => chooseSingle("arm", v)}
            />
          )}

          {currentStep === "weight" && (
            <SingleChoiceScreen
              title="What weight feels comfortable in your hand?"
              subtitle="Lighter frames react faster at the net; heavier frames feel steadier against fast shots."
              options={WEIGHT_OPTIONS}
              selected={profile.weightPref}
              hasSelected={profile.weightPref !== undefined}
              onSelect={(v) => chooseSingle("weightPref", v)}
            />
          )}

          {currentStep === "frequency" && (
            <SingleChoiceScreen
              title="How often do you play?"
              subtitle="Helps us judge whether you want pure forgiveness or a little room to grow."
              options={FREQUENCY_OPTIONS}
              selected={profile.frequency}
              hasSelected={profile.frequency !== undefined}
              onSelect={(v) => chooseSingle("frequency", v)}
            />
          )}

          {currentStep === "side" && (
            <SingleChoiceScreen
              title="Which side of the court do you play?"
              subtitle="Left-side players lean slightly towards overhead power; right-side players towards control."
              options={SIDE_OPTIONS}
              selected={profile.side}
              hasSelected={profile.side !== undefined}
              onSelect={(v) => chooseSingle("side", v)}
            />
          )}

          {currentStep === "level" && (
            <SingleChoiceScreen
              title="Where is your game right now?"
              subtitle="Be honest — picking a pro diamond too early usually costs more points than it wins."
              options={LEVEL_OPTIONS}
              selected={profile.level}
              hasSelected={profile.level !== undefined}
              onSelect={(v) => chooseSingle("level", v)}
            />
          )}

          {currentStep === "frustration" && (
            <SingleChoiceScreen
              title="What frustrates you most with your current racket?"
              subtitle="Pick the one thing you'd most like to fix on court."
              options={FRUSTRATION_OPTIONS}
              selected={profile.frustration}
              hasSelected={profile.frustration !== undefined}
              onSelect={(v) => chooseSingle("frustration", v)}
            />
          )}

          {currentStep === "spin" && (
            <SingleChoiceScreen
              title="Do you want extra help with spin?"
              subtitle="Sand grit and 3D rough surfaces help slice volleys and viboras bite the ball."
              options={SPIN_OPTIONS}
              selected={profile.spin}
              hasSelected={profile.spin !== undefined}
              onSelect={(v) => chooseSingle("spin", v)}
            />
          )}

          {currentStep === "liked" && (
            <div className="space-y-5">
              <div>
                <h1 className="font-display text-3xl font-extrabold text-[var(--ink)] sm:text-4xl">
                  Which racket do you love playing with?
                </h1>
                <p className="mt-2 text-sm text-[var(--ink-muted)] sm:text-base">
                  Search by brand, model or year. We&apos;ll use its geometry and materials as your
                  baseline.
                </p>
              </div>

              <div className="relative">
                <Search
                  className="pointer-events-none absolute left-4 top-1/2 h-5 w-5 -translate-y-1/2 text-[var(--ink-faint)]"
                  aria-hidden="true"
                />
                <input
                  ref={searchInputRef}
                  type="search"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder="Try NOX AT10, Bullpadel Vertex, HEAD Gravity..."
                  aria-label="Search for the racket you love"
                  className="w-full rounded-2xl border border-[var(--border-strong)] bg-[var(--bg-elevated)] py-4 pl-12 pr-12 text-base text-[var(--ink)] placeholder:text-[var(--ink-faint)] shadow-sm focus:border-[var(--accent)] focus:outline-none"
                />
                {searchQuery && (
                  <button
                    type="button"
                    onClick={() => setSearchQuery("")}
                    aria-label="Clear search"
                    className="absolute right-3 top-1/2 -translate-y-1/2 rounded-lg p-1.5 text-[var(--ink-muted)] hover:bg-[var(--bg-subtle)] cursor-pointer"
                  >
                    <X className="h-4 w-4" />
                  </button>
                )}
              </div>

              <div className="grid gap-2.5 sm:grid-cols-2">
                {searchResults.map((item) => {
                  const selected = profile.likedId === item.id;
                  return (
                    <motion.button
                      key={item.id}
                      type="button"
                      whileTap={{ scale: 0.98 }}
                      onClick={() => {
                        const next = { ...profile, likedId: item.id };
                        setProfile(next);
                        window.setTimeout(() => goNext(next), 120);
                      }}
                      className={`flex items-center gap-3.5 rounded-2xl border p-3.5 text-left transition cursor-pointer ${
                        selected
                          ? "border-[var(--volt)] bg-[var(--volt)]/15 ring-2 ring-[var(--volt)]/50"
                          : "border-[var(--border)] bg-[var(--bg-elevated)] hover:border-[var(--border-strong)]"
                      }`}
                    >
                      <RacketPhoto
                        brand={item.brand}
                        model={item.model}
                        year={item.year}
                        photo={item.photo}
                        variant="sm"
                        hoverLift={false}
                        className="h-14 w-14 shrink-0"
                      />
                      <div className="min-w-0 flex-1">
                        <div className="flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-wider text-[var(--ink-faint)]">
                          <span>{item.brand}</span>
                          {item.year && (
                            <>
                              <span>·</span>
                              <span className="font-mono-num">{item.year}</span>
                            </>
                          )}
                        </div>
                        <div className="truncate font-display text-base font-bold text-[var(--ink)]">
                          {item.model}
                        </div>
                        <div className="mt-0.5 flex flex-wrap items-center gap-2 text-xs text-[var(--ink-muted)]">
                          <span>{item.shape ? SHAPE_LABEL[item.shape] : "Shape N/A"}</span>
                          {item.bestPriceGbp != null && (
                            <span className="font-mono-num font-semibold text-[var(--emerald)]">
                              {formatPriceGbp(item.bestPriceGbp)}
                            </span>
                          )}
                        </div>
                      </div>
                      {selected && (
                        <span className="inline-flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-[var(--volt)] text-[var(--volt-ink)]">
                          <Check className="h-3.5 w-3.5" />
                        </span>
                      )}
                    </motion.button>
                  );
                })}
              </div>

              {searchResults.length === 0 && (
                <div className="rounded-2xl rb-card p-6 text-center text-sm text-[var(--ink-muted)]">
                  No rackets matched &ldquo;{searchQuery}&rdquo;. Try searching just the brand name,
                  or{" "}
                  <Link href="/find/upgrade" className="font-semibold text-[var(--accent)] underline">
                    switch to the upgrade finder
                  </Link>
                  .
                </div>
              )}
            </div>
          )}

          {currentStep === "keep" && (
            <div className="space-y-5">
              <div>
                {likedRacket && (
                  <p className="mb-1 text-xs font-semibold uppercase tracking-[0.12em] text-[var(--accent)]">
                    Baseline: {likedRacket.brand} {likedRacket.model}{" "}
                    {likedRacket.year ? `(${likedRacket.year})` : ""}
                  </p>
                )}
                <h1 className="font-display text-3xl font-extrabold text-[var(--ink)] sm:text-4xl">
                  Pick 1–2 things you want to keep
                </h1>
                <p className="mt-2 text-sm text-[var(--ink-muted)] sm:text-base">
                  Tap the info icon on feel words to see the exact spec rule behind each one.
                </p>
              </div>

              <div className="grid gap-3 sm:grid-cols-2">
                {KEEP_OPTIONS.map((opt) => {
                  const active = (profile.keep ?? []).includes(opt.key);
                  return (
                    <motion.div
                      key={opt.key}
                      whileTap={{ scale: 0.985 }}
                      onClick={() => toggleKeep(opt.key)}
                      className={`relative flex items-start justify-between gap-3 rounded-2xl border p-4 text-left transition cursor-pointer ${
                        active
                          ? "border-[var(--volt)] bg-[var(--volt)]/14 ring-2 ring-[var(--volt)]/50"
                          : "border-[var(--border)] bg-[var(--bg-elevated)] hover:border-[var(--border-strong)]"
                      }`}
                    >
                      <div className="space-y-1 min-w-0 flex-1">
                        <div className="flex items-center gap-1.5 font-display text-base font-bold text-[var(--ink)]">
                          <button
                            type="button"
                            aria-pressed={active}
                            onClick={(e) => {
                              e.stopPropagation();
                              toggleKeep(opt.key);
                            }}
                            className="text-left focus-visible:outline-offset-2 cursor-pointer"
                          >
                            {opt.label}
                          </button>
                          {opt.feelWord && (
                            <FeelWordTooltip word={opt.feelWord} inlineLabel="" />
                          )}
                        </div>
                        <p className="text-xs leading-relaxed text-[var(--ink-muted)]">
                          {opt.hint}
                        </p>
                      </div>
                      <span
                        aria-hidden="true"
                        className={`mt-0.5 inline-flex h-6 w-6 shrink-0 items-center justify-center rounded-full border ${
                          active
                            ? "border-[var(--volt)] bg-[var(--volt)] text-[var(--volt-ink)]"
                            : "border-[var(--border-strong)]"
                        }`}
                      >
                        {active && <Check className="h-3.5 w-3.5" />}
                      </span>
                    </motion.div>
                  );
                })}
              </div>

              <div className="flex items-center justify-between pt-2">
                <span className="text-xs text-[var(--ink-muted)]">
                  Selected: {(profile.keep ?? []).length}/2
                </span>
                <button
                  type="button"
                  onClick={() => goNext()}
                  className="inline-flex items-center gap-2 rounded-2xl bg-[var(--volt)] px-6 py-3 text-sm font-bold text-[var(--volt-ink)] transition hover:bg-[var(--volt-hover)] cursor-pointer"
                >
                  {(profile.keep ?? []).length > 0 ? "Continue" : "Skip this step"}
                  <ArrowRight className="h-4 w-4" aria-hidden="true" />
                </button>
              </div>
            </div>
          )}

          {currentStep === "change" && (
            <div className="space-y-5">
              <div>
                <h1 className="font-display text-3xl font-extrabold text-[var(--ink)] sm:text-4xl">
                  Anything you want to change?
                </h1>
                <p className="mt-2 text-sm text-[var(--ink-muted)] sm:text-base">
                  Pick up to 2 tweaks — or leave blank if you want the closest possible replacement.
                </p>
              </div>

              <div className="grid gap-3 sm:grid-cols-2">
                {CHANGE_OPTIONS.map((opt) => {
                  const active = (profile.change ?? []).includes(opt.key);
                  return (
                    <motion.button
                      key={opt.key}
                      type="button"
                      whileTap={{ scale: 0.98 }}
                      onClick={() => toggleChange(opt.key)}
                      aria-pressed={active}
                      className={`flex items-start justify-between gap-3 rounded-2xl border p-4 text-left transition cursor-pointer ${
                        active
                          ? "border-[var(--volt)] bg-[var(--volt)]/14 ring-2 ring-[var(--volt)]/50"
                          : "border-[var(--border)] bg-[var(--bg-elevated)] hover:border-[var(--border-strong)]"
                      }`}
                    >
                      <div className="space-y-1">
                        <div className="font-display text-base font-bold text-[var(--ink)]">
                          {opt.label}
                        </div>
                        <p className="text-xs leading-relaxed text-[var(--ink-muted)]">
                          {opt.hint}
                        </p>
                      </div>
                      <span
                        className={`mt-0.5 inline-flex h-6 w-6 shrink-0 items-center justify-center rounded-full border ${
                          active
                            ? "border-[var(--volt)] bg-[var(--volt)] text-[var(--volt-ink)]"
                            : "border-[var(--border-strong)]"
                        }`}
                      >
                        {active && <Check className="h-3.5 w-3.5" />}
                      </span>
                    </motion.button>
                  );
                })}
              </div>

              <div className="flex flex-wrap items-center justify-between gap-3 pt-2">
                <button
                  type="button"
                  onClick={() => {
                    const next = { ...profile, change: [] };
                    setProfile(next);
                    goNext(next);
                  }}
                  className="text-sm font-medium text-[var(--ink-muted)] hover:text-[var(--ink)] cursor-pointer"
                >
                  Nothing — keep it as close as possible
                </button>
                <button
                  type="button"
                  onClick={() => goNext()}
                  className="inline-flex items-center gap-2 rounded-2xl bg-[var(--volt)] px-6 py-3 text-sm font-bold text-[var(--volt-ink)] transition hover:bg-[var(--volt-hover)] cursor-pointer"
                >
                  Continue
                  <ArrowRight className="h-4 w-4" aria-hidden="true" />
                </button>
              </div>
            </div>
          )}
        </motion.div>
      </AnimatePresence>

      {/* Keyboard hint footer */}
      <div className="mt-10 hidden sm:flex items-center justify-between border-t border-[var(--border)] pt-4 text-xs text-[var(--ink-faint)]">
        <span className="inline-flex items-center gap-1.5">
          <Sparkles className="h-3.5 w-3.5" aria-hidden="true" />
          Tip: press number keys <kbd className="rounded border border-[var(--border-strong)] px-1.5 py-0.5 font-mono-num">1</kbd>–<kbd className="rounded border border-[var(--border-strong)] px-1.5 py-0.5 font-mono-num">6</kbd> to pick fast, <kbd className="rounded border border-[var(--border-strong)] px-1.5 py-0.5 font-mono-num">Esc</kbd> to go back.
        </span>
        <span>Answers live in your URL — nothing stored.</span>
      </div>
    </div>
  );
}

function SingleChoiceScreen<T>({
  title,
  subtitle,
  options,
  selected,
  hasSelected,
  onSelect,
}: {
  title: string;
  subtitle: string;
  options: ChoiceOption<T>[];
  selected: T | undefined;
  hasSelected: boolean;
  onSelect: (value: T) => void;
}) {
  return (
    <div className="space-y-6">
      <div>
        <h1 className="font-display text-3xl font-extrabold text-[var(--ink)] sm:text-4xl">
          {title}
        </h1>
        <p className="mt-2 text-sm text-[var(--ink-muted)] sm:text-base">{subtitle}</p>
      </div>

      <div className="grid gap-3">
        {options.map((opt, idx) => {
          const isSelected = hasSelected && selected === opt.value;
          return (
            <motion.button
              key={opt.label}
              type="button"
              whileTap={{ scale: 0.985 }}
              onClick={() => onSelect(opt.value)}
              aria-pressed={isSelected}
              className={`group flex w-full items-center justify-between gap-4 rounded-2xl border p-5 text-left transition cursor-pointer ${
                isSelected
                  ? "border-[var(--volt)] bg-[var(--volt)]/14 ring-2 ring-[var(--volt)]/50"
                  : "border-[var(--border)] bg-[var(--bg-elevated)] hover:border-[var(--border-strong)] hover:shadow-sm"
              }`}
            >
              <div className="flex items-start gap-4">
                <span
                  className={`mt-0.5 hidden sm:inline-flex h-7 w-7 shrink-0 items-center justify-center rounded-lg font-mono-num text-xs font-bold ${
                    isSelected
                      ? "bg-[var(--volt)] text-[var(--volt-ink)]"
                      : "bg-[var(--bg-subtle)] text-[var(--ink-muted)] group-hover:text-[var(--ink)]"
                  }`}
                >
                  {idx + 1}
                </span>
                <div>
                  <div className="font-display text-lg font-bold text-[var(--ink)]">
                    {opt.label}
                  </div>
                  <div className="mt-0.5 text-sm text-[var(--ink-muted)]">{opt.hint}</div>
                </div>
              </div>

              <span
                className={`inline-flex h-7 w-7 shrink-0 items-center justify-center rounded-full border transition ${
                  isSelected
                    ? "border-[var(--volt)] bg-[var(--volt)] text-[var(--volt-ink)]"
                    : "border-[var(--border-strong)] text-transparent group-hover:border-[var(--ink)]/35"
                }`}
              >
                <Check className="h-4 w-4" aria-hidden="true" />
              </span>
            </motion.button>
          );
        })}
      </div>
    </div>
  );
}
