"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { motion } from "motion/react";
import {
  AlertCircle,
  ArrowRight,
  Check,
  ChevronDown,
  ChevronUp,
  ExternalLink,
  Feather,
  Flame,
  Heart,
  Info,
  ListOrdered,
  PoundSterling,
  Printer,
  RotateCcw,
  Share2,
  SlidersHorizontal,
  Sparkles,
  ThumbsDown,
  ThumbsUp,
} from "lucide-react";
import { AXES, encodeProfile, type Axis, type Pick, type Profile, type Result } from "@engine/engine";
import { feel as computeFeel } from "@engine/feel";
import type { Racket } from "@engine/types";
import { RetailerLink, PriceDisclosure } from "@/components/RetailerLink";
import { hasAffiliateLink, summaryOffers, sortPricesForDisplay } from "@/lib/affiliate";
import {
  BALANCE_SHORT,
  CORE_LABEL,
  FACE_LABEL,
  formatDateUk,
  formatPriceGbp,
  formatTouch,
  formatWeight,
  getRacketConflictEntries,
  SHAPE_LABEL,
  SURFACE_LABEL,
} from "@/lib/format";
import type { RacketPhotoSources } from "@/lib/photo";
import { RacketPhoto } from "./RacketPhoto";
import { FitDots } from "./FitDots";
import { FeelBars } from "./FeelBars";
import { RoleBadge, ShipsFromBadge } from "./Badges";
import { ConfidencePopover } from "./ConfidencePopover";
import { ConflictPopover } from "./ConflictPopover";
import { UnknownSpecsPopover } from "./UnknownSpecsPopover";
import { TargetRadarOverlay } from "./TargetRadarOverlay";
import { CompareButton } from "./CompareButton";
import { TiltCard } from "./TiltCard";

interface ResultsViewProps {
  profile: Profile;
  result: Result;
  rankedCount: number;
  likedRacket: Racket | null;
  photosById: Record<string, RacketPhotoSources | null>;
  generatedAt: string;
}

const MINI_AXIS_SHORT: Record<Axis, string> = {
  power: "PWR",
  control: "CTL",
  manoeuvrability: "HND",
  comfort: "ARM",
  grip: "SPN",
};

export function ResultsView({
  profile,
  result,
  rankedCount,
  likedRacket,
  photosById,
  generatedAt,
}: ResultsViewProps) {
  const router = useRouter();
  const [shareState, setShareState] = useState<"idle" | "copied" | "shared">("idle");
  const [expandedPrices, setExpandedPrices] = useState<Record<string, boolean>>({});
  const [showFiltered, setShowFiltered] = useState(false);
  const [shareUrlText, setShareUrlText] = useState("");

  useEffect(() => {
    setShareUrlText(window.location.href);
  }, []);

  const navigateWith = (next: Profile) => {
    const qs = encodeProfile(next);
    router.push(`/results?${qs}`);
  };

  // Tweak helpers — always re-runs recommend() via URL update, never reorders client-side
  const isLighter =
    profile.path === "like"
      ? Boolean(profile.change?.includes("lighter"))
      : profile.weightPref === "light";
  const isSofter =
    profile.path === "like"
      ? Boolean(profile.change?.includes("softer"))
      : profile.arm === "sometimes" || profile.arm === "often";
  const isMorePower =
    profile.path === "like"
      ? Boolean(profile.change?.includes("more_power"))
      : profile.priority === "power";
  const isCheaper =
    profile.path === "like"
      ? Boolean(profile.change?.includes("cheaper"))
      : profile.budgetMax != null && profile.budgetMax <= 150;

  const toggleChangeTag = (tag: NonNullable<Profile["change"]>[number]) => {
    const cur = profile.change ?? [];
    const nextChange = cur.includes(tag) ? cur.filter((x) => x !== tag) : [...cur, tag];
    navigateWith({ ...profile, change: nextChange });
  };

  const handleLighter = () => {
    if (profile.path === "like") return toggleChangeTag("lighter");
    navigateWith({
      ...profile,
      weightPref: profile.weightPref === "light" ? "standard" : "light",
    });
  };

  const handleSofter = () => {
    if (profile.path === "like") return toggleChangeTag("softer");
    const nextArm: Profile["arm"] =
      profile.arm === "often" ? "none" : profile.arm === "sometimes" ? "often" : "sometimes";
    navigateWith({ ...profile, arm: nextArm });
  };

  const handleMorePower = () => {
    if (profile.path === "like") return toggleChangeTag("more_power");
    navigateWith({
      ...profile,
      priority: profile.priority === "power" ? "allround" : "power",
    });
  };

  const handleCheaper = () => {
    if (profile.path === "like") return toggleChangeTag("cheaper");
    const cur = profile.budgetMax;
    const nextBudget = cur == null || cur > 150 ? 150 : cur > 100 ? 100 : null;
    navigateWith({ ...profile, budgetMax: nextBudget });
  };

  const handleShare = async () => {
    const url = window.location.href;
    if (typeof navigator !== "undefined" && navigator.share) {
      try {
        await navigator.share({
          title: "My RacketBrief UK Padel Shortlist",
          text: "Here are my padel racket recommendations from RacketBrief.",
          url,
        });
        setShareState("shared");
        window.setTimeout(() => setShareState("idle"), 2400);
        return;
      } catch {
        // Fallback to clipboard if user cancels share sheet or unsupported
      }
    }
    try {
      await navigator.clipboard.writeText(url);
      setShareState("copied");
      window.setTimeout(() => setShareState("idle"), 2400);
    } catch {
      setShareState("idle");
    }
  };

  const handlePrint = () => {
    window.print();
  };

  const editHref = `/find/${profile.path}?${encodeProfile(profile)}`;
  const filteredEntries = Object.entries(result.filteredOut).sort((a, b) => b[1] - a[1]);
  const likedFeel = likedRacket ? computeFeel(likedRacket) : null;
  const cards = result.picks.map((pick) => {
    const offers = summaryOffers(pick.bestPrice, pick.racket.prices);
    const otherPrices = sortPricesForDisplay(
      pick.racket.prices.filter((p) => p.priceGbp != null && !offers.includes(p)),
    );
    return { pick, offers, otherPrices, showOtherPrices: !!expandedPrices[pick.racket.id] };
  });
  const linkedPrices = cards.flatMap(({ offers, otherPrices, showOtherPrices }) =>
    showOtherPrices ? [...offers, ...otherPrices] : offers,
  );

  return (
    <div className="mx-auto max-w-6xl px-4 py-4 sm:px-6 sm:py-10 print:py-0 print:px-0">
      {/* Compact Header: Title + 1-line summary + single-row icon actions */}
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0 space-y-1">
          <div className="hidden sm:inline-flex flex-wrap items-center gap-2 text-xs font-semibold uppercase tracking-[0.12em] text-[var(--accent)]">
            <span>
              {profile.path === "first"
                ? "First racket brief"
                : profile.path === "like"
                  ? "Like my racket brief"
                  : "Upgrade brief"}
            </span>
            <span className="text-[var(--ink-faint)]">·</span>
            <span className="font-mono-num text-[var(--ink-muted)]">
              Checked {formatDateUk(generatedAt)}
            </span>
          </div>

          <h1 className="font-display text-2xl font-extrabold leading-tight text-[var(--ink)] sm:text-4xl print:text-xl">
            {result.picks.length > 0
              ? `Your ${result.picks.length} UK padel ${
                  result.picks.length === 1 ? "pick" : "picks"
                }`
              : "No rackets cleared every filter"}
          </h1>
          <PriceDisclosure prices={linkedPrices} className="no-print text-xs text-[var(--ink-muted)]" />

          <p className="truncate text-xs text-[var(--ink-muted)] sm:whitespace-normal sm:text-sm print:whitespace-normal">
            {likedRacket ? (
              <>
                Like{" "}
                <Link
                  href={`/rackets/${likedRacket.id}`}
                  className="font-semibold text-[var(--ink)] underline decoration-[var(--volt)] decoration-2 underline-offset-2"
                >
                  {likedRacket.brand} {likedRacket.model}
                  {likedRacket.year ? ` (${likedRacket.year})` : ""}
                </Link>{" "}
                · rules-ranked, checked {formatDateUk(generatedAt)}
              </>
            ) : (
              <>
                From {result.considered} UK rackets · rules-ranked, checked{" "}
                {formatDateUk(generatedAt)}
              </>
            )}
          </p>
        </div>

        {/* Actions: compact icon buttons on mobile, icon + label on desktop */}
        <div className="no-print flex shrink-0 items-center gap-1.5 sm:gap-2">
          <Link
            href={editHref}
            aria-label="Edit quiz answers"
            title="Edit answers"
            className="inline-flex h-9 w-9 items-center justify-center rounded-xl border border-[var(--border-strong)] bg-[var(--bg-elevated)] text-[var(--ink)] transition hover:border-[var(--ink)]/40 sm:h-auto sm:w-auto sm:gap-1.5 sm:px-3.5 sm:py-2 sm:text-xs sm:font-semibold"
          >
            <SlidersHorizontal className="h-4 w-4 sm:h-3.5 sm:w-3.5" aria-hidden="true" />
            <span className="hidden sm:inline">Edit answers</span>
          </Link>

          <button
            type="button"
            onClick={handleShare}
            aria-label={shareState !== "idle" ? "Link copied" : "Share URL"}
            title="Share URL"
            className="inline-flex h-9 w-9 items-center justify-center rounded-xl border border-[var(--border-strong)] bg-[var(--bg-elevated)] text-[var(--ink)] transition hover:border-[var(--ink)]/40 cursor-pointer sm:h-auto sm:w-auto sm:gap-1.5 sm:px-3.5 sm:py-2 sm:text-xs sm:font-semibold"
          >
            {shareState !== "idle" ? (
              <>
                <Check
                  className="h-4 w-4 sm:h-3.5 sm:w-3.5 text-[var(--emerald)]"
                  aria-hidden="true"
                />
                <span className="hidden sm:inline">
                  {shareState === "shared" ? "Shared" : "Link copied"}
                </span>
              </>
            ) : (
              <>
                <Share2 className="h-4 w-4 sm:h-3.5 sm:w-3.5" aria-hidden="true" />
                <span className="hidden sm:inline">Share URL</span>
              </>
            )}
          </button>

          <button
            type="button"
            onClick={handlePrint}
            aria-label="Print or save as PDF"
            title="Print / PDF"
            className="inline-flex h-9 w-9 items-center justify-center rounded-xl border border-[var(--border-strong)] bg-[var(--bg-elevated)] text-[var(--ink)] transition hover:border-[var(--ink)]/40 cursor-pointer sm:h-auto sm:w-auto sm:gap-1.5 sm:px-3.5 sm:py-2 sm:text-xs sm:font-semibold"
          >
            <Printer className="h-4 w-4 sm:h-3.5 sm:w-3.5" aria-hidden="true" />
            <span className="hidden sm:inline">Print / PDF</span>
          </button>
        </div>
      </div>

      {/* Single horizontally scrollable chip row for Quick Tweaks + Audience */}
      <div
        role="region"
        aria-label="Quick tweaks and audience filters"
        className="no-print mt-3 -mx-4 px-4 sm:mx-0 sm:mt-4 sm:px-0"
      >
        <div className="flex items-center gap-1.5 overflow-x-auto no-scrollbar pb-1 sm:flex-wrap sm:overflow-visible sm:rounded-2xl sm:rb-card sm:px-3.5 sm:py-2.5">
          <TweakPill
            active={isLighter}
            onClick={handleLighter}
            icon={<Feather className="h-3.5 w-3.5" />}
            label="Lighter"
          />
          <TweakPill
            active={isSofter}
            onClick={handleSofter}
            icon={<Heart className="h-3.5 w-3.5" />}
            label="Softer"
          />
          <TweakPill
            active={isMorePower}
            onClick={handleMorePower}
            icon={<Flame className="h-3.5 w-3.5" />}
            label="More power"
          />
          <TweakPill
            active={isCheaper}
            onClick={handleCheaper}
            icon={<PoundSterling className="h-3.5 w-3.5" />}
            label={
              profile.path !== "like" && profile.budgetMax ? `≤£${profile.budgetMax}` : "Cheaper"
            }
          />

          <span
            aria-hidden="true"
            className="mx-1 h-5 w-px shrink-0 bg-[var(--border-strong)]"
          />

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
                  navigateWith({
                    ...profile,
                    audience: active ? undefined : chip.value,
                  })
                }
                className={`inline-flex shrink-0 items-center rounded-xl border px-3 py-1.5 text-xs font-semibold transition cursor-pointer ${
                  active
                    ? "border-[var(--volt)] bg-[var(--volt)] text-[var(--volt-ink)]"
                    : "border-[var(--border-strong)] bg-[var(--bg-elevated)] text-[var(--ink-muted)] hover:border-[var(--ink)]/40 hover:text-[var(--ink)]"
                }`}
              >
                {chip.label}
              </button>
            );
          })}

          {profile.ukStockOnly === false && (
            <button
              type="button"
              aria-pressed={false}
              onClick={() => navigateWith({ ...profile, ukStockOnly: undefined })}
              className="inline-flex shrink-0 items-center gap-1 rounded-xl border border-[var(--border-strong)] bg-[var(--bg-subtle)] px-3 py-1.5 text-xs font-medium text-[var(--ink)] cursor-pointer"
            >
              UK stock only
            </button>
          )}
        </div>
      </div>

      {/* Slim 2-line Don't Buy Yet Banner */}
      {result.dontBuy && (
        <motion.div
          initial={{ opacity: 0, y: -6 }}
          animate={{ opacity: 1, y: 0 }}
          className="mt-2.5 flex items-start gap-2.5 rounded-2xl border border-[var(--amber)]/40 bg-[var(--amber-soft)] px-3.5 py-2.5 sm:mt-4 sm:px-4 sm:py-3"
        >
          <Sparkles className="mt-0.5 h-4 w-4 shrink-0 text-[var(--amber)]" aria-hidden="true" />
          <p className="text-xs leading-snug text-[var(--ink)] sm:text-sm line-clamp-2 sm:line-clamp-none">
            <strong className="font-display font-bold">Don&apos;t buy yet:</strong>{" "}
            {result.dontBuy}
          </p>
        </motion.div>
      )}

      {/* Picks List — rendered in EXACT order from recommend(), with TargetRadar right below Pick #1 so mobile keeps #1 above the fold */}
      {result.picks.length > 0 ? (
        <div className="mt-3.5 space-y-5 sm:mt-6 sm:space-y-6 print:mt-3 print:space-y-3">
          {cards.map(({ pick, offers, otherPrices, showOtherPrices }, index) => (
            <React.Fragment key={pick.racket.id}>
              <PickCard
                pick={pick}
                buy={offers.at(-1)}
                otherPrices={otherPrices}
                showOtherPrices={showOtherPrices}
                togglePrices={() => setExpandedPrices((open) => ({
                  ...open, [pick.racket.id]: !open[pick.racket.id],
                }))}
                index={index}
                target={result.target}
                photo={photosById[pick.racket.id] ?? null}
              />

              {index === 0 && (
                <TargetRadarOverlay
                  target={result.target}
                  picks={result.picks}
                  likedFeel={
                    likedFeel
                      ? {
                          power: likedFeel.power,
                          control: likedFeel.control,
                          manoeuvrability: likedFeel.manoeuvrability,
                          comfort: likedFeel.comfort,
                          grip: likedFeel.grip,
                        }
                      : null
                  }
                  likedLabel={
                    likedRacket ? `${likedRacket.brand} ${likedRacket.model}` : null
                  }
                />
              )}
            </React.Fragment>
          ))}

          {rankedCount > result.picks.length && (
            <div className="no-print flex flex-wrap items-center justify-between gap-4 rounded-3xl border border-[var(--border-strong)] bg-[var(--bg-elevated)] px-5 py-4 sm:px-6">
              <div className="flex items-center gap-3">
                <span className="inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-2xl bg-[var(--bg-subtle)] text-[var(--ink)]">
                  <ListOrdered className="h-5 w-5" aria-hidden="true" />
                </span>
                <div>
                  <div className="font-display text-base font-bold text-[var(--ink)]">
                    Want to inspect every eligible match?
                  </div>
                  <div className="text-xs text-[var(--ink-muted)]">
                    {rankedCount} rackets cleared your filters. View the complete engine-ranked list
                    with scores and absolute fit.
                  </div>
                </div>
              </div>
              <Link
                href={`/results/all?${encodeProfile(profile)}`}
                className="inline-flex items-center gap-1.5 rounded-xl bg-[var(--volt)] px-4 py-2.5 text-xs font-bold text-[var(--volt-ink)] transition hover:bg-[var(--volt-hover)]"
              >
                See the full ranked list ({rankedCount})
                <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
              </Link>
            </div>
          )}
        </div>
      ) : (
        <div className="mt-6 rounded-3xl rb-card p-8 text-center space-y-4">
          <div className="mx-auto inline-flex h-12 w-12 items-center justify-center rounded-2xl bg-[var(--amber-soft)] text-[var(--amber)]">
            <AlertCircle className="h-6 w-6" aria-hidden="true" />
          </div>
          <h2 className="font-display text-2xl font-bold text-[var(--ink)]">
            Nothing matched all your constraints
          </h2>
          <p className="mx-auto max-w-md text-sm text-[var(--ink-muted)]">
            Our rules don&apos;t fudge budget caps or arm-protection exclusions. Relax one limit
            below to see the closest UK rackets.
          </p>
          <div className="flex flex-wrap items-center justify-center gap-3 pt-2">
            {profile.budgetMax != null && (
              <button
                type="button"
                onClick={() => navigateWith({ ...profile, budgetMax: null })}
                className="inline-flex items-center gap-1.5 rounded-xl bg-[var(--volt)] px-4 py-2.5 text-xs font-bold text-[var(--volt-ink)] cursor-pointer"
              >
                <RotateCcw className="h-3.5 w-3.5" />
                Remove £{profile.budgetMax} cap
              </button>
            )}
            {profile.ukStockOnly !== false && (
              <button
                type="button"
                onClick={() => navigateWith({ ...profile, ukStockOnly: false })}
                className="inline-flex items-center gap-1.5 rounded-xl border border-[var(--border-strong)] bg-[var(--bg-elevated)] px-4 py-2.5 text-xs font-semibold text-[var(--ink)] cursor-pointer"
              >
                Include out-of-stock / EU listings
              </button>
            )}
            <Link
              href={editHref}
              className="inline-flex items-center gap-1.5 rounded-xl border border-[var(--border-strong)] bg-[var(--bg-elevated)] px-4 py-2.5 text-xs font-semibold text-[var(--ink)]"
            >
              Adjust quiz answers
            </Link>
          </div>
        </div>
      )}

      {/* Transparency & Filtered-out breakdown */}
      <div className="no-print mt-8 rounded-3xl rb-card p-5 sm:p-6">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2.5">
            <Info className="h-4 w-4 text-[var(--accent)]" aria-hidden="true" />
            <span className="text-sm font-semibold text-[var(--ink)]">
              Why other rackets were ruled out ({result.considered} checked)
            </span>
          </div>
          <div className="flex items-center gap-3">
            <Link
              href="/how-we-rank"
              className="text-xs font-semibold text-[var(--accent)] hover:underline"
            >
              Read full ranking rules →
            </Link>
            {filteredEntries.length > 0 && (
              <button
                type="button"
                onClick={() => setShowFiltered((v) => !v)}
                aria-expanded={showFiltered}
                className="inline-flex items-center gap-1 rounded-xl border border-[var(--border)] bg-[var(--bg-subtle)] px-3 py-1.5 text-xs font-medium text-[var(--ink)] cursor-pointer"
              >
                {showFiltered ? "Hide" : "Show"} breakdown
                {showFiltered ? (
                  <ChevronUp className="h-3.5 w-3.5" />
                ) : (
                  <ChevronDown className="h-3.5 w-3.5" />
                )}
              </button>
            )}
          </div>
        </div>

        {showFiltered && filteredEntries.length > 0 && (
          <div className="mt-4 grid gap-2 sm:grid-cols-2 lg:grid-cols-3 border-t border-[var(--border)] pt-4">
            {filteredEntries.map(([reason, count]) => (
              <div
                key={reason}
                className="flex items-center justify-between rounded-xl bg-[var(--bg-subtle)]/70 px-3.5 py-2 text-xs"
              >
                <span className="text-[var(--ink-muted)] capitalize">{reason}</span>
                <span className="font-mono-num font-bold text-[var(--ink)]">{count}</span>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Print-only footer with Share URL as plain text */}
      <div className="hidden print:block mt-4 border-t border-slate-300 pt-2 text-[9pt] text-slate-600">
        <div>
          <strong>RacketBrief UK shortlist</strong> · Snapshot checked {formatDateUk(generatedAt)} ·
          Prices are a dated snapshot from public retailer pages
          {hasAffiliateLink(linkedPrices) ? "; some links may be affiliate links." : "; no affiliate links are live."}
        </div>
        {shareUrlText && (
          <div className="mt-1 font-mono text-[8.5pt] break-all">Share URL: {shareUrlText}</div>
        )}
      </div>
    </div>
  );
}

function TweakPill({
  active,
  onClick,
  icon,
  label,
}: {
  active: boolean;
  onClick: () => void;
  icon: React.ReactNode;
  label: string;
}) {
  return (
    <motion.button
      type="button"
      whileTap={{ scale: 0.96 }}
      onClick={onClick}
      aria-pressed={active}
      className={`inline-flex shrink-0 items-center gap-1.5 rounded-xl border px-3 py-1.5 text-xs font-semibold transition cursor-pointer ${
        active
          ? "border-[var(--volt)] bg-[var(--volt)] text-[var(--volt-ink)]"
          : "border-[var(--border-strong)] bg-[var(--bg-elevated)] text-[var(--ink)] hover:border-[var(--ink)]/40"
      }`}
    >
      {icon}
      {label}
    </motion.button>
  );
}

function PickCard({
  pick,
  buy,
  otherPrices,
  showOtherPrices,
  togglePrices,
  index,
  target,
  photo,
}: {
  pick: Pick;
  buy: Racket["prices"][number] | undefined;
  otherPrices: Racket["prices"];
  showOtherPrices: boolean;
  togglePrices: () => void;
  index: number;
  target: Result["target"];
  photo: RacketPhotoSources | null;
}) {
  const [expandedMobile, setExpandedMobile] = useState(false);
  const { racket, feel, role, fit, reasons, tradeoffs, bestPrice } = pick;
  const s = racket.specs;
  const conflictEntries = getRacketConflictEntries(racket);
  const knownSpecChips: string[] = [];
  const missingSpecLabels: string[] = [];

  if (s.shape.value) knownSpecChips.push(SHAPE_LABEL[s.shape.value]);
  else missingSpecLabels.push("Shape");

  if (s.balance.value) knownSpecChips.push(BALANCE_SHORT[s.balance.value]);
  else missingSpecLabels.push("Balance");

  if (s.weightMin.value != null || s.weightMax.value != null) {
    knownSpecChips.push(formatWeight(s.weightMin.value, s.weightMax.value));
  } else {
    missingSpecLabels.push("Weight");
  }

  if (s.face.value) {
    knownSpecChips.push(
      s.carbonK.value && (s.face.value === "carbon" || s.face.value === "aluminised_carbon")
        ? `${s.carbonK.value}K ${FACE_LABEL[s.face.value].toLowerCase()}`
        : FACE_LABEL[s.face.value]
    );
  } else {
    missingSpecLabels.push("Face");
  }

  if (s.core.value) knownSpecChips.push(CORE_LABEL[s.core.value]);
  else missingSpecLabels.push("Core");

  if (s.surface.value) knownSpecChips.push(SURFACE_LABEL[s.surface.value]);
  else missingSpecLabels.push("Surface");

  if (feel.touch) knownSpecChips.push(formatTouch(feel.touch));
  else missingSpecLabels.push("Touch");

  const hasExtraMobileNotes = reasons.length > 2 || tradeoffs.length > 1;
  const feelScores: Record<Axis, number> = {
    power: feel.power,
    control: feel.control,
    manoeuvrability: feel.manoeuvrability,
    comfort: feel.comfort,
    grip: feel.grip,
  };

  return (
    <motion.article
      initial={{ opacity: 0, y: 18, scale: 0.99 }}
      animate={{ opacity: 1, y: 0, scale: 1 }}
      transition={{
        type: "spring",
        stiffness: 260,
        damping: 26,
        delay: index * 0.07,
      }}
      className={`print-pick-card relative min-w-0 max-w-full rounded-3xl rb-card rb-card-glow ${
        index === 0 ? "ring-1 ring-[var(--volt)]/50" : ""
      }`}
    >
      <div className="grid min-w-0 gap-4 p-4 sm:gap-5 sm:p-7 lg:grid-cols-12 print:block print:p-3">
        {/* Column 1: Vertically stacked on mobile (full-width photo -> name/price/CTA -> 5-bar feel strip), tall 4:5 stage on desktop */}
        <div className="min-w-0 lg:col-span-3 flex flex-col justify-between gap-3 rounded-2xl bg-[var(--bg-subtle)]/55 p-3.5 sm:p-4 print:bg-transparent print:p-0">
          <div className="flex w-full items-center justify-between gap-2">
            <span className="font-mono-num text-xs font-bold text-[var(--ink-faint)]">
              #{index + 1}
            </span>
            <RoleBadge role={role} />
          </div>

          <div className="flex flex-col items-center gap-3 min-w-0 w-full">
            <TiltCard className="no-print w-full">
              <Link href={`/rackets/${racket.id}`} className="block w-full">
                <RacketPhoto
                  brand={racket.brand}
                  model={racket.model}
                  year={racket.year}
                  photo={photo}
                  variant={index === 0 ? "lg" : "md"}
                  priority={index === 0}
                  className={
                    index === 0
                      ? "mx-auto max-h-[260px] w-full max-w-[230px] sm:max-h-[300px] sm:max-w-[250px] lg:max-h-none lg:max-w-none"
                      : "mx-auto max-h-[220px] w-full max-w-[195px] sm:max-h-[260px] sm:max-w-[220px] lg:max-h-none lg:max-w-none"
                  }
                />
              </Link>
            </TiltCard>

            <div className="min-w-0 w-full space-y-2 lg:border-t lg:border-[var(--border)] lg:pt-3.5 lg:text-center print:flex print:items-baseline print:justify-between print:gap-4">
              {/* Mobile & print title + Fit row */}
              <div className="min-w-0 lg:hidden print:block space-y-1">
                <div className="text-[11px] font-semibold uppercase tracking-[0.12em] text-[var(--ink-faint)]">
                  {racket.brand} {racket.year ? `· ${racket.year}` : ""}
                </div>
                <Link
                  href={`/rackets/${racket.id}`}
                  className="block break-words font-display text-xl font-extrabold leading-tight text-[var(--ink)] hover:text-[var(--accent)]"
                >
                  {racket.model}
                </Link>
                <div className="pt-0.5">
                  <FitDots fit={fit} />
                </div>
              </div>

              {/* Price block */}
              <div className="min-w-0 space-y-1">
                {bestPrice ? (
                  <>
                    <div className="flex flex-wrap items-center gap-2 lg:justify-center">
                      <span className="font-mono-num text-2xl font-extrabold text-[var(--ink)] print:text-base">
                        {formatPriceGbp(bestPrice.priceGbp)}
                      </span>
                      <span className="no-print">
                        <ShipsFromBadge shipsFrom={bestPrice.shipsFrom} />
                      </span>
                    </div>
                    <div className="text-[11px] text-[var(--ink-muted)] break-words">
                      {buy !== bestPrice ? (
                        <RetailerLink offer={bestPrice} className="font-semibold text-[var(--accent)] underline">
                          {bestPrice.retailer}
                        </RetailerLink>
                      ) : bestPrice.retailer} · checked {formatDateUk(bestPrice.checked)}
                    </div>
                  </>
                ) : (
                  <div className="text-xs font-semibold text-[var(--ink-muted)]">
                    No UK in-stock price
                  </div>
                )}
              </div>

              {buy && (
                <RetailerLink
                  offer={buy}
                  className="no-print inline-flex w-full flex-wrap items-center justify-center gap-1.5 rounded-xl bg-[var(--volt)] px-3.5 py-2.5 text-xs font-bold text-[var(--volt-ink)] transition hover:bg-[var(--volt-hover)]"
                >
                  <span>View at {buy.retailer}{buy !== bestPrice && ` · ${formatPriceGbp(buy.priceGbp)}`}</span>
                  <ExternalLink className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                </RetailerLink>
              )}

              {/* Compact 5-bar mini feel chart full-width below price/CTA on mobile */}
              <div
                aria-label="Feel summary bars"
                className="no-print grid grid-cols-5 gap-1.5 lg:hidden rounded-xl border border-[var(--border)] bg-[var(--bg-elevated)]/85 px-2.5 py-2"
              >
                {AXES.map((axis) => {
                  const pct = Math.max(16, Math.round((feelScores[axis] / 5) * 100));
                  return (
                    <div key={axis} className="flex flex-col items-center gap-1">
                      <span className="font-mono-num text-[10px] font-bold text-[var(--ink)]">
                        {feelScores[axis]}
                      </span>
                      <div className="relative flex h-8 w-2 items-end overflow-hidden rounded-full bg-[var(--bg-subtle)]">
                        <span
                          style={{ height: `${pct}%` }}
                          className="w-full rounded-full bg-[var(--volt)]"
                        />
                      </div>
                      <span className="font-mono-num text-[9px] font-bold text-[var(--ink-faint)]">
                        {MINI_AXIS_SHORT[axis]}
                      </span>
                    </div>
                  );
                })}
              </div>

              {otherPrices.length > 0 && (
                <div className="no-print pt-0.5">
                  <button
                    type="button"
                    aria-expanded={showOtherPrices}
                    onClick={togglePrices}
                    className="text-xs font-semibold text-[var(--accent)] hover:underline cursor-pointer"
                  >
                    {showOtherPrices
                      ? "Hide other prices"
                      : `+ ${otherPrices.length} other ${
                          otherPrices.length === 1 ? "price" : "prices"
                        }`}
                  </button>
                  {showOtherPrices && (
                    <ul className="mt-2 space-y-1.5 text-left text-xs">
                      {otherPrices.map((p, idx) => (
                        <li
                          key={`${p.retailerId}-${idx}`}
                          className="flex items-center justify-between gap-2 rounded-lg bg-[var(--bg-elevated)] px-2.5 py-1.5 border border-[var(--border)]"
                        >
                          <div className="min-w-0">
                            <RetailerLink
                              offer={p}
                              className="font-medium text-[var(--ink)] hover:underline block break-words"
                            >
                              {p.retailer}
                            </RetailerLink>
                            <span className="text-[10px] text-[var(--ink-faint)]">
                              {p.inStock ? "In stock" : "Out of stock"} · {p.shipsFrom}
                            </span>
                          </div>
                          <span className="font-mono-num font-semibold text-[var(--ink)] shrink-0">
                            {formatPriceGbp(p.priceGbp)}
                          </span>
                        </li>
                      ))}
                    </ul>
                  )}
                </div>
              )}
            </div>
          </div>
        </div>

        {/* Column 2: Details, Specs, Why it fits, What you give up */}
        <div className="min-w-0 lg:col-span-6 flex flex-col justify-between gap-4 print:mt-2">
          <div className="space-y-3">
            {/* Desktop title & fit row */}
            <div className="hidden lg:flex print:hidden flex-wrap items-start justify-between gap-3">
              <div>
                <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-[0.12em] text-[var(--ink-faint)]">
                  <span>{racket.brand}</span>
                  {racket.year && (
                    <>
                      <span>·</span>
                      <span className="font-mono-num">{racket.year}</span>
                    </>
                  )}
                </div>
                <Link
                  href={`/rackets/${racket.id}`}
                  className="mt-0.5 block font-display text-2xl font-extrabold text-[var(--ink)] hover:text-[var(--accent)] transition-colors"
                >
                  {racket.model}
                </Link>
              </div>
              <FitDots fit={fit} />
            </div>

            {/* Interactive Confidence ("How sure?") & Conflict badges */}
            <div className="no-print flex flex-wrap items-center gap-2">
              <ConfidencePopover racket={racket} confidence={feel.confidence} />
              {conflictEntries.length > 0 && <ConflictPopover entries={conflictEntries} />}
            </div>

            {/* Plain-English Spec Chips: Known specs + 1 grouped muted chip for unknowns */}
            <div className="no-print flex flex-wrap items-center gap-1.5">
              {knownSpecChips.map((chip) => (
                <span
                  key={chip}
                  className="rounded-full border border-[var(--border)] bg-[var(--bg-subtle)]/80 px-2.5 py-1 text-xs font-medium text-[var(--ink)]"
                >
                  {chip}
                </span>
              ))}
              {missingSpecLabels.length > 0 && (
                <UnknownSpecsPopover missingLabels={missingSpecLabels} />
              )}
            </div>

            {/* Why it fits & What you give up (compact on mobile with "More" toggle; full on desktop & print) */}
            <div className="grid gap-2.5 sm:gap-3 pt-0.5 sm:grid-cols-2 print:grid-cols-2">
              <div className="rounded-2xl border border-[var(--emerald)]/20 bg-[var(--emerald-soft)]/50 p-3 sm:p-4 space-y-1.5 print:border-slate-200 print:bg-transparent print:p-2">
                <h3 className="flex items-center gap-1.5 text-[11px] sm:text-xs font-bold uppercase tracking-[0.1em] text-[var(--emerald)]">
                  <ThumbsUp className="h-3.5 w-3.5" aria-hidden="true" />
                  Why it fits
                </h3>
                <ul className="space-y-1.5 text-xs leading-relaxed text-[var(--ink)]">
                  {reasons.map((reason, i) => (
                    <li
                      key={i}
                      className={`items-start gap-2 ${
                        !expandedMobile && i >= 2 ? "hidden sm:flex print:flex" : "flex"
                      }`}
                    >
                      <span className="mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full bg-[var(--emerald)]" />
                      <span>{reason}</span>
                    </li>
                  ))}
                </ul>
              </div>

              <div className="rounded-2xl border border-[var(--amber)]/25 bg-[var(--amber-soft)]/50 p-3 sm:p-4 space-y-1.5 print:border-slate-200 print:bg-transparent print:p-2">
                <h3 className="flex items-center gap-1.5 text-[11px] sm:text-xs font-bold uppercase tracking-[0.1em] text-[var(--amber)]">
                  <ThumbsDown className="h-3.5 w-3.5" aria-hidden="true" />
                  What you give up
                </h3>
                <ul className="space-y-1.5 text-xs leading-relaxed text-[var(--ink)]">
                  {tradeoffs.map((tradeoff, i) => (
                    <li
                      key={i}
                      className={`items-start gap-2 ${
                        !expandedMobile && i >= 1 ? "hidden sm:flex print:flex" : "flex"
                      }`}
                    >
                      <span className="mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full bg-[var(--amber)]" />
                      <span>{tradeoff}</span>
                    </li>
                  ))}
                </ul>
              </div>
            </div>

            {hasExtraMobileNotes && (
              <button
                type="button"
                aria-expanded={expandedMobile}
                onClick={() => setExpandedMobile((v) => !v)}
                className="no-print sm:hidden inline-flex items-center gap-1 text-xs font-semibold text-[var(--accent)] cursor-pointer"
              >
                {expandedMobile ? (
                  <>
                    Show less <ChevronUp className="h-3.5 w-3.5" />
                  </>
                ) : (
                  <>
                    More reasons &amp; trade-offs <ChevronDown className="h-3.5 w-3.5" />
                  </>
                )}
              </button>
            )}
          </div>

          <div className="no-print flex flex-wrap items-center justify-between gap-3 border-t border-[var(--border)] pt-3.5">
            <CompareButton
              entry={{
                id: racket.id,
                brand: racket.brand,
                model: racket.model,
                year: racket.year,
                photo,
              }}
            />
            <Link
              href={`/rackets/${racket.id}`}
              className="text-xs font-semibold text-[var(--accent)] hover:underline"
            >
              Full specs &amp; provenance →
            </Link>
          </div>
        </div>

        {/* Column 3: Full Feel Bars on desktop (mobile shows compact 5-bar mini chart beside price) */}
        <div className="no-print hidden lg:flex lg:col-span-3 flex-col justify-center rounded-2xl border border-[var(--border)] bg-[var(--bg-subtle)]/35 p-4">
          <h3 className="mb-3 text-xs font-bold uppercase tracking-[0.12em] text-[var(--ink-faint)]">
            Spec-based feel
          </h3>
          <FeelBars scores={feelScores} target={target} compact />
        </div>
      </div>
    </motion.article>
  );
}
