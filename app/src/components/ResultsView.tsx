"use client";

import { useEffect, useState } from "react";
import { preload } from "react-dom";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  AlertCircle, ArrowRight, ArrowUpRight, Check, ExternalLink, Feather, Flame, Heart,
  PoundSterling, Printer, Share2, SlidersHorizontal, ThumbsDown, ThumbsUp,
} from "lucide-react";
import { AXES, encodeProfile, type Axis, type Pick as EnginePick, type Profile, type Result } from "@engine/engine";
import type { FeelScores, PriceSnapshot } from "@engine/types";
import { hasAffiliateLink } from "@/lib/affiliate";
import { absUrl } from "@/lib/site";
import type { CompareEntry } from "@/lib/compareEntry";
import {
  AXIS_LABEL, BALANCE_SHORT, CORE_LABEL, FACE_LABEL, formatDateUk, formatPriceGbp,
  formatTouch, formatWeight, weightLabel, ROLE_META, SHAPE_LABEL, SURFACE_LABEL,
} from "@/lib/format";
import { RetailerLink, PriceDisclosure } from "./RetailerLink";
import { RacketPhoto } from "./RacketPhoto";
import { FitDots } from "./FitDots";
import { ShipsFromBadge } from "./Badges";
import { ConfidencePopover } from "./ConfidencePopover";
import type { ConfidenceSpecs } from "./ConfidencePanel";
import { ConflictPopover, type ConflictEntry } from "./ConflictPopover";
import { ScoreBars, TargetRadarOverlay } from "./TargetRadarOverlay";
import { CompareButton } from "./CompareButton";
import { FinderAudience } from "./FinderAudience";
import styles from "./ResultsView.module.css";

export interface ShortlistPick extends Pick<EnginePick, "role" | "fit" | "reasons" | "tradeoffs"> {
  entry: CompareEntry;
  scores: Partial<Record<Axis, number>>;
  confidence: FeelScores["confidence"];
  touch: FeelScores["touch"];
  specs: ConfidenceSpecs;
  carbonK: number | null;
  conflicts: ConflictEntry[];
  offers: PriceSnapshot[];
  otherPrices: PriceSnapshot[];
}

export function ResultsView({ profile, result, rankedCount, liked, generatedAt }: {
  profile: Profile;
  result: Omit<Result, "picks" | "target"> & { picks: ShortlistPick[]; target: ShortlistPick["scores"] };
  rankedCount: number;
  liked: { id: string; label: string; scores: ShortlistPick["scores"] } | null;
  generatedAt: string;
}) {
  const router = useRouter();
  const leadPhoto = result.picks[0]?.entry.photo;
  if (leadPhoto) preload(leadPhoto.src400, { as: "image", media: "(max-width: 28rem)", fetchPriority: "high" });
  // A phone can request all four native lazy images during the first paint.
  // Reserve their frames and let the lead photo finish first.
  const [showAlternatives, setShowAlternatives] = useState(false);
  useEffect(() => {
    const ready = () => setShowAlternatives(true);
    if (document.readyState === "complete") {
      const frame = requestAnimationFrame(ready);
      return () => cancelAnimationFrame(frame);
    }
    window.addEventListener("load", ready, { once: true });
    return () => window.removeEventListener("load", ready);
  }, []);
  const [shareState, setShareState] = useState<"idle" | "copied" | "shared">("idle");
  const [expandedPrices, setExpandedPrices] = useState<Record<string, boolean>>({});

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

  const qs = encodeProfile(profile);
  const editHref = `/find/${profile.path}?${qs}`;
  const { picks, filteredOut, considered, target, dontBuy } = result;
  const filteredEntries = Object.entries(filteredOut).sort((a, b) => b[1] - a[1]);
  const linkedPrices = picks.flatMap(({ entry, offers, otherPrices }) =>
    expandedPrices[entry.id] ? [...offers, ...otherPrices] : offers,
  );
  const controls = [
    { label: "Lighter", Icon: Feather, active: isLighter, click: handleLighter },
    { label: "Softer", Icon: Heart, active: isSofter, click: handleSofter },
    { label: "More power", Icon: Flame, active: isMorePower, click: handleMorePower },
    { label: profile.path !== "like" && profile.budgetMax ? `≤£${profile.budgetMax}` : "Cheaper",
      Icon: PoundSterling, active: isCheaper, click: handleCheaper },
  ];

  function card(pick: ShortlistPick, index: number) {
    const { id } = pick.entry;
    return (
      <PickCard key={id} pick={pick} index={index} target={target} showPhoto={index === 0 || showAlternatives} open={!!expandedPrices[id]}
        toggle={() => setExpandedPrices((prev) => ({ ...prev, [id]: !prev[id] }))} />
    );
  }

  return (
    <div className={styles.wrap}>
      <div className={styles.heading}>
        <h1>{picks.length ? `${picks.length} UK padel ${picks.length === 1 ? "pick" : "picks"}` : "No exact matches"}</h1>
        <div className={`no-print ${styles.tools}`}>
          <Link href={editHref} aria-label="Edit quiz answers" title="Edit answers" prefetch={false}>
            <SlidersHorizontal aria-hidden /><span>Edit quiz answers</span>
          </Link>
          <button type="button" onClick={handleShare} aria-label={
            shareState === "idle" ? "Share URL" : shareState === "shared" ? "Shared" : "Link copied"
          } title="Share URL">
            {shareState === "idle" ? <Share2 aria-hidden /> : <Check aria-hidden />}
            <span>{shareState === "idle" ? "Share" : shareState === "shared" ? "Shared" : "Link copied"}</span>
          </button>
          <button type="button" onClick={() => window.print()} aria-label="Print or save as PDF" title="Print or save as PDF">
            <Printer aria-hidden /><span>Print</span>
          </button>
        </div>
      </div>
      <PriceDisclosure prices={linkedPrices} />
      {liked && (
        <p className="text-sm">Like <Link href={`/rackets/${liked.id}`} className="font-semibold underline">{liked.label}</Link></p>
      )}
      {dontBuy && (
        <p className="rounded-xl bg-[var(--amber-soft)] p-4 text-sm">
          <strong>Don’t buy yet. </strong>{dontBuy}
        </p>
      )}
      {picks.length ? card(picks[0], 0) : (
        <div className={styles.none}>
          <AlertCircle size={38} aria-hidden />
          <h2>Try changing one filter</h2>
          {profile.budgetMax != null && (
            <button type="button" onClick={() => navigateWith({ ...profile, budgetMax: null })}>
              Remove £{profile.budgetMax} cap
            </button>
          )}
          {profile.ukStockOnly !== false && (
            <button type="button" onClick={() => navigateWith({ ...profile, ukStockOnly: false })}>
              Include out-of-stock / EU listings
            </button>
          )}
          <Link href={editHref}>Adjust quiz answers</Link>
        </div>
      )}

      <section className={`no-print ${styles.tweaks}`} aria-label="Quick tweaks and audience filters">
        <h2>Adjust your picks</h2>
        <div className={styles.filters}>
          {controls.map(({ label, Icon, active, click }) => (
            <button type="button" key={label} aria-pressed={active} onClick={click}>
              <Icon size={15} aria-hidden />{label}
            </button>
          ))}
          {profile.ukStockOnly === false && (
            <button type="button" onClick={() => navigateWith({ ...profile, ukStockOnly: undefined })}>UK stock only</button>
          )}
        </div>
        <FinderAudience profile={profile} onChange={navigateWith} />
      </section>

      <TargetRadarOverlay key={qs} target={target} picks={picks} liked={liked} />
      {picks.length > 1 && (
        <div className={styles.alternatives}>
          {picks.slice(1).map((pick, i) => card(pick, i + 1))}
        </div>
      )}

      {rankedCount > picks.length && (
        <Link href={`/results/all?${qs}`} prefetch={false} className={`no-print ${styles.fullList}`}>
          See the full ranked list ({rankedCount}) <ArrowRight size={20} aria-hidden />
        </Link>
      )}
      <details className={`no-print rb-details ${styles.excluded}`}>
        <summary>Excluded rackets · {considered} checked</summary>
        <dl>{filteredEntries.map(([reason, count]) =>
          <div key={reason}><dt>{reason}</dt><dd>{count}</dd></div>)}</dl>
        <Link href="/how-we-rank" className="inline-block py-3 font-semibold underline">Read the ranking rules</Link>
      </details>

      <div className="hidden print:block mt-4 border-t border-slate-300 pt-2 text-[9pt] text-slate-600">
        <strong>RacketBrief UK shortlist</strong> · Snapshot checked {formatDateUk(generatedAt)} ·
        Prices are a dated snapshot from public retailer pages
        {hasAffiliateLink(linkedPrices) ? "; some links may be affiliate links." : "; no affiliate links are live."}
        <div className="mt-1 font-mono text-[8.5pt] break-all">Share URL: {absUrl(`/results?${qs}`)}</div>
      </div>
    </div>
  );
}

function PickCard({ pick, index, target, showPhoto, open, toggle }: {
  pick: ShortlistPick;
  index: number;
  target: ShortlistPick["scores"];
  showPhoto: boolean;
  open: boolean;
  toggle: () => void;
}) {
  const { entry, fit, role, confidence, conflicts, reasons, tradeoffs, offers, otherPrices } = pick;
  const { id, brand, model, year, photo } = entry;
  const best = offers.at(0);
  const buy = offers.at(-1);
  const href = `/rackets/${id}`;
  const lead = index === 0;
  const roleMeta = ROLE_META[role];
  const image = <RacketPhoto {...entry} bare priority={lead} variant={lead ? "detail" : "card"} />;
  // Prefer an exact match and a score gap on the shared five-point scale.
  // Keep the full engine explanations in the card and in print.
  const exact = AXES.find((axis) => target[axis] != null && pick.scores[axis] === target[axis]);
  const shortfall = AXES.flatMap((axis) => {
    const score = pick.scores[axis];
    const goal = target[axis];
    return score != null && goal != null && goal - score >= .75 ? [{ axis, score, gap: goal - score }] : [];
  }).sort((a, b) => b.gap - a.gap)[0];
  const axisName = (axis: Axis) => axis === "manoeuvrability" ? "Handling" : AXIS_LABEL[axis];

  return (
    <article className={`print-pick-card ${styles.card}`} data-lead={lead}>
      <div className={`no-print ${styles.stage}`}>
        <Link href={href} prefetch={false} aria-label={`View ${brand} ${model}${year ? ` ${year}` : ""}`}>
          {showPhoto || !photo ? image : <noscript>{image}</noscript>}
        </Link>
        <span className={styles.rank} title={roleMeta.description}>#{index + 1} · {roleMeta.label}</span>
        <CompareButton entry={entry} iconOnly />
      </div>
      <div className={styles.summary}>
        <div className={styles.meta}>
          <span>{brand}{year && ` · ${year}`}</span>
          <FitDots fit={fit} />
        </div>
        <h2>
          <Link href={href} prefetch={false}>{model}&nbsp;<ArrowUpRight aria-hidden /></Link>
        </h2>
        <div className={styles.offer}>
          {best ? (
            <div>
              <div className="flex flex-wrap items-center gap-2">
                <strong>{formatPriceGbp(best.priceGbp)}</strong>
                <ShipsFromBadge shipsFrom={best.shipsFrom} />
              </div>
              {offers.length > 1 && (
                <RetailerLink offer={best} className="mr-2 font-semibold text-[var(--accent)] underline">
                  {best.retailer}
                </RetailerLink>
              )}
              <span className="hidden print:inline">{offers.length === 1 && best.retailer} </span>
              <span>Checked {formatDateUk(best.checked)}</span>
            </div>
          ) : <span>No UK in-stock price</span>}
          {buy && (
            <RetailerLink offer={buy} className={`no-print ${styles.buy}`}>
              {buy.retailer}{offers.length > 1 && ` · ${formatPriceGbp(buy.priceGbp)}`}
              <ExternalLink size={15} aria-hidden />
            </RetailerLink>
          )}
        </div>
        {otherPrices.length > 0 && (
          <div className={`no-print ${styles.other}`}>
            <button type="button" aria-expanded={open} onClick={toggle}>
              {open ? "Hide other prices" : `+ ${otherPrices.length} other ${otherPrices.length === 1 ? "price" : "prices"}`}
            </button>
            {open && (
              <ul>{otherPrices.map((offer, i) => (
                <li key={i}>
                  <RetailerLink offer={offer} className="underline">{offer.retailer}</RetailerLink>
                  <strong>{formatPriceGbp(offer.priceGbp)}</strong>
                  <small>{offer.inStock ? "In stock" : "Out of stock"} · {offer.shipsFrom === "unknown" ? "Origin unconfirmed" : offer.shipsFrom} · {formatDateUk(offer.checked)}</small>
                </li>
              ))}</ul>
            )}
          </div>
        )}
        {lead && (
          <div className="no-print">
            <Notes
              reasons={exact ? [`${axisName(exact)} on target.`] : reasons.slice(0, 1)}
              tradeoffs={shortfall ? [`${axisName(shortfall.axis)} ${shortfall.score} vs target ${target[shortfall.axis]}.`] : tradeoffs.slice(0, 1)}
            />
          </div>
        )}
        <div className={`no-print ${styles.sources}`}>
          <ConfidencePopover racket={pick} confidence={confidence} compact={!lead} />
          <ConflictPopover entries={conflicts} openOnHover={false} />
        </div>
        <details className={`rb-details rb-details-block ${styles.facts}`}>
          <summary>{lead ? "Specs and more reasons" : "Why this pick"}</summary>
          <Notes reasons={reasons} tradeoffs={tradeoffs} />
          {!lead && <ScoreBars scores={pick.scores} target={target} />}
          <Specifications pick={pick} />
          <Link href={href} prefetch={false} className="inline-block py-3 font-semibold underline">Full specs and sources</Link>
        </details>
      </div>
    </article>
  );
}

function Notes({ reasons, tradeoffs }: Pick<ShortlistPick, "reasons" | "tradeoffs">) {
  if (!reasons.length && !tradeoffs.length) return null;
  return (
    <div className={styles.notes}>
      {reasons.length > 0 && (
        <div>
          <h3><ThumbsUp aria-hidden /> Why it fits</h3>
          {reasons.map((text, i) => <p key={i}>{text}</p>)}
        </div>
      )}
      {tradeoffs.length > 0 && (
        <div className={styles.drawback}>
          <h3><ThumbsDown aria-hidden /> What you give up</h3>
          {tradeoffs.map((text, i) => <p key={i}>{text}</p>)}
        </div>
      )}
    </div>
  );
}

function Specifications({ pick: { specs, carbonK, touch } }: { pick: ShortlistPick }) {
  const { shape, balance, weightMin, weightMax, face, core, surface } = specs;
  const carbon = face.value === "carbon" || face.value === "aluminised_carbon";
  const rows = [
    ["Shape", shape.value && SHAPE_LABEL[shape.value]],
    ["Balance", balance.value && BALANCE_SHORT[balance.value]],
    [weightLabel(weightMin.value, weightMax.value), weightMin.value != null || weightMax.value != null ? formatWeight(weightMin.value, weightMax.value) : null],
    ["Face", face.value && `${carbon && carbonK ? `${carbonK}K ` : ""}${FACE_LABEL[face.value]}`],
    ["Core", core.value && CORE_LABEL[core.value]],
    ["Surface", surface.value && SURFACE_LABEL[surface.value]],
    ["Touch estimate", touch && formatTouch(touch)],
  ];
  return (
    <dl>{rows.map(([label, value]) => (
      <div key={label}><dt>{label}</dt><dd>{value || <span className="sr-only">Not published</span>}</dd></div>
    ))}</dl>
  );
}
