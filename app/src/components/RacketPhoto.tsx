"use client";

import React, { useState } from "react";
import { preload } from "react-dom";
import type { RacketPhotoSources } from "@/lib/photo";

const compactDetail = "(max-width: 28rem)";

export type RacketPhotoVariant = "xs" | "sm" | "compare" | "card" | "md" | "lg" | "detail" | "hero";

export interface RacketPhotoProps {
  brand: string;
  model: string;
  year?: number | null;
  photo: RacketPhotoSources | null;
  variant?: RacketPhotoVariant;
  priority?: boolean;
  /** Let the parent supply a sized stage, without the stock frame or floor. */
  bare?: boolean;
  hoverLift?: boolean;
  className?: string;
}

const VARIANT_META: Record<
  RacketPhotoVariant,
  {
    boxClass: string;
    imgPadding: string;
    width: number;
    height: number;
    sizes: string;
    brandClass: string;
    modelClass: string;
    noteClass: string;
    shadowClass: string;
  }
> = {
  xs: {
    boxClass: "h-7 w-7 rounded-lg",
    imgPadding: "p-0.5",
    width: 28,
    height: 28,
    sizes: "32px",
    brandClass: "text-[8px]",
    modelClass: "hidden",
    noteClass: "hidden",
    shadowClass: "hidden",
  },
  sm: {
    boxClass: "h-16 w-16 rounded-xl",
    imgPadding: "p-1",
    width: 64,
    height: 64,
    sizes: "72px",
    brandClass: "text-[10px]",
    modelClass: "text-[8px]",
    noteClass: "hidden",
    shadowClass: "bottom-0.5 h-1.5 w-8",
  },
  compare: {
    boxClass: "h-24 w-20 rounded-xl",
    imgPadding: "p-1",
    width: 80,
    height: 96,
    sizes: "96px",
    brandClass: "text-[11px]",
    modelClass: "text-[9px]",
    noteClass: "hidden",
    shadowClass: "bottom-1 h-2 w-10",
  },
  card: {
    boxClass: "aspect-[4/5] w-full rounded-xl sm:rounded-2xl",
    imgPadding: "p-1.5 sm:p-2",
    width: 400,
    height: 500,
    sizes: "(max-width: 640px) 44vw, (max-width: 1280px) 28vw, 240px",
    brandClass: "text-sm sm:text-lg",
    modelClass: "text-[10px] sm:text-xs",
    noteClass: "text-[9px] sm:text-[10px]",
    shadowClass: "bottom-1.5 h-2.5 w-16 sm:w-20",
  },
  md: {
    boxClass: "aspect-[4/5] w-full rounded-2xl",
    imgPadding: "p-1.5 sm:p-2",
    width: 400,
    height: 500,
    sizes: "(max-width: 640px) 84vw, 240px",
    brandClass: "text-base sm:text-lg",
    modelClass: "text-[10px] sm:text-xs",
    noteClass: "text-[10px]",
    shadowClass: "bottom-1.5 h-2.5 w-20",
  },
  lg: {
    boxClass: "aspect-[4/5] w-full rounded-2xl",
    imgPadding: "p-1.5 sm:p-2",
    width: 800,
    height: 1000,
    sizes: "(max-width: 640px) 88vw, 320px",
    brandClass: "text-xl sm:text-2xl",
    modelClass: "text-xs",
    noteClass: "text-[11px]",
    shadowClass: "bottom-2 h-3 w-28",
  },
  detail: {
    boxClass: "aspect-[4/5] w-full rounded-3xl",
    imgPadding: "p-2 sm:p-3",
    width: 800,
    height: 1000,
    sizes: "(max-width: 640px) 88vw, (max-width: 1024px) 50vw, 420px",
    brandClass: "text-2xl sm:text-3xl",
    modelClass: "text-xs sm:text-sm",
    noteClass: "text-xs",
    shadowClass: "bottom-2.5 h-3.5 w-36",
  },
  hero: {
    boxClass: "h-56 w-48 sm:h-72 sm:w-64 rounded-3xl",
    imgPadding: "p-1.5 sm:p-2",
    width: 800,
    height: 900,
    sizes: "(max-width: 640px) 220px, 300px",
    brandClass: "text-2xl sm:text-3xl",
    modelClass: "text-xs sm:text-sm",
    noteClass: "text-xs",
    shadowClass: "bottom-2 h-3.5 w-32",
  },
};

export function RacketPhoto({
  brand,
  model,
  year,
  photo,
  variant = "md",
  priority = false,
  bare = false,
  hoverLift = true,
  className = "",
}: RacketPhotoProps) {
  const [failed, setFailed] = useState(false);
  const meta = VARIANT_META[variant];
  const hasPhoto = Boolean(photo && !failed);
  const alt = `${brand} ${model}${year ? ` (${year})` : ""} padel racket`;

  // Neutral editorial placeholder when no product photo is available (never a generated racket!)
  if (!hasPhoto || !photo) {
    return (
      <div
        data-photo-state="placeholder"
        role="img"
        aria-label={`${alt} — photo not available`}
        className={`relative flex flex-col items-center justify-center overflow-hidden border border-dashed border-[var(--border-strong)] text-center select-none px-2.5 py-2 ${bare ? "size-full bg-[var(--bg-subtle)]" : `bg-[var(--bg-subtle)]/55 ${meta.boxClass}`} ${className}`}
      >
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 bg-[radial-gradient(circle_at_50%_30%,rgba(148,163,184,0.12),transparent_68%)]"
        />
        <span
          className={`relative font-display font-extrabold tracking-tight text-[var(--ink)]/80 leading-tight line-clamp-1 ${meta.brandClass}`}
        >
          {variant === "xs" ? brand.slice(0, 2).toUpperCase() : brand}
        </span>
        <span
          className={`relative mt-1 uppercase tracking-[0.14em] font-semibold text-[var(--ink-muted)] line-clamp-2 leading-snug ${meta.modelClass}`}
        >
          {model}
        </span>
        <span className={`relative mt-2 font-medium text-[var(--ink-faint)] ${meta.noteClass}`}>
          Photo not available
        </span>
      </div>
    );
  }

  const useHighRes = variant === "lg" || variant === "detail" || variant === "hero";
  const imgSrc = useHighRes ? photo.src800 : photo.src400;
  const srcSet = `${photo.src400} 400w, ${photo.src800} 800w`;

  if (bare) {
    const image = (
      // eslint-disable-next-line @next/next/no-img-element -- Use the local 400/800 WebPs and the responsive preload verbatim.
      <img
        data-photo-state="photo"
        data-cutout={photo.cutout}
        src={imgSrc}
        srcSet={srcSet}
        sizes={meta.sizes}
        width={meta.width}
        height={meta.height}
        alt={alt}
        loading={priority ? "eager" : "lazy"}
        fetchPriority={priority ? "high" : "auto"}
        decoding="async"
        onError={() => setFailed(true)}
        className={`size-full object-contain ${className}`}
      />
    );
    if (variant !== "detail") return image;
    // Match the picture on both the product page and the shortlist. A phone
    // only needs the larger original if the viewer is opened.
    if (priority) {
      preload(photo.src400, { as: "image", media: compactDetail, fetchPriority: "high" });
      preload(photo.src800, {
        as: "image", media: `not all and ${compactDetail}`, fetchPriority: "high",
        imageSrcSet: srcSet, imageSizes: meta.sizes,
      });
    }
    return (
      <picture className="contents">
        <source media={compactDetail} srcSet={photo.src400} />
        {image}
      </picture>
    );
  }

  // Cutout transparent WebP: designed stage with radial spotlight + subtle reflective floor shadow
  if (photo.cutout) {
    return (
      <div
        data-photo-state="photo"
        data-cutout="true"
        className={`group/photo relative flex items-center justify-center overflow-hidden border border-[var(--border)] bg-[#f2efe7] dark:bg-[#0d1930] ${meta.boxClass} ${meta.imgPadding} ${className}`}
      >
        {/* Warm paper stage spotlight in light mode; court-blue + soft volt glow in dark mode */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 bg-[radial-gradient(circle_at_50%_42%,rgba(255,255,255,0.92)_0%,rgba(242,239,231,0.45)_56%,rgba(229,224,211,0.35)_100%)] dark:bg-[radial-gradient(circle_at_50%_42%,rgba(56,189,248,0.18)_0%,rgba(204,255,51,0.1)_42%,rgba(7,13,25,0.4)_100%)]"
        />

        {/* Subtle reflective floor shadow (blurred ellipse) */}
        <div
          aria-hidden="true"
          className={`pointer-events-none absolute left-1/2 -translate-x-1/2 rounded-full bg-slate-900/20 blur-md dark:bg-black/65 transition-transform duration-300 ${
            hoverLift ? "group-hover/photo:scale-90 group-hover/photo:opacity-75" : ""
          } ${meta.shadowClass}`}
        />

        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          src={imgSrc}
          srcSet={srcSet}
          sizes={meta.sizes}
          width={meta.width}
          height={meta.height}
          alt={alt}
          loading={priority ? "eager" : "lazy"}
          fetchPriority={priority ? "high" : "auto"}
          decoding="async"
          onError={() => setFailed(true)}
          className={`relative z-10 h-full w-full object-contain drop-shadow-[0_10px_18px_rgba(10,22,40,0.22)] dark:drop-shadow-[0_12px_22px_rgba(0,0,0,0.65)] transition-transform duration-300 ${
            hoverLift ? "group-hover/photo:-translate-y-1 group-hover/photo:scale-[1.03]" : ""
          }`}
        />
      </div>
    );
  }

  // Non-cutout photo: intentional light studio tile (#f4f3ef) in BOTH light and dark themes
  return (
    <div
      data-photo-state="photo"
      data-cutout="false"
      className={`group/photo relative flex items-center justify-center overflow-hidden border border-black/10 dark:border-white/15 bg-[#f4f3ef] ${meta.boxClass} ${meta.imgPadding} ${className}`}
    >
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img
        src={imgSrc}
        srcSet={srcSet}
        sizes={meta.sizes}
        width={meta.width}
        height={meta.height}
        alt={alt}
        loading={priority ? "eager" : "lazy"}
        fetchPriority={priority ? "high" : "auto"}
        decoding="async"
        onError={() => setFailed(true)}
        className={`relative z-10 h-full w-full object-contain transition-transform duration-300 ${
          hoverLift ? "group-hover/photo:scale-[1.03]" : ""
        }`}
      />
    </div>
  );
}
