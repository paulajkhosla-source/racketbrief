import React from "react";

/**
 * Subtle architectural padel court blueprint lines behind the hero.
 * Pure SVG + CSS animation (automatically disabled under prefers-reduced-motion).
 */
export function CourtLinesHero() {
  return (
    <div
      aria-hidden="true"
      className="pointer-events-none absolute inset-x-0 top-0 -z-0 h-[520px] overflow-hidden opacity-60 dark:opacity-75"
    >
      <svg
        viewBox="0 0 1200 520"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
        preserveAspectRatio="xMidYMin slice"
        className="h-full w-full"
      >
        <defs>
          <linearGradient id="court-stroke" x1="0%" y1="0%" x2="100%" y2="0%">
            <stop offset="0%" stopColor="currentColor" stopOpacity="0" />
            <stop offset="30%" stopColor="currentColor" stopOpacity="0.22" />
            <stop offset="70%" stopColor="#CCFF33" stopOpacity="0.35" />
            <stop offset="100%" stopColor="currentColor" stopOpacity="0" />
          </linearGradient>
          <radialGradient id="court-glow" cx="50%" cy="50%" r="50%">
            <stop offset="0%" stopColor="#CCFF33" stopOpacity="0.35" />
            <stop offset="100%" stopColor="#CCFF33" stopOpacity="0" />
          </radialGradient>
        </defs>

        {/* Perspective padel court outer enclosure */}
        <path
          d="M120 460 L290 80 L910 80 L1080 460"
          stroke="url(#court-stroke)"
          strokeWidth="1.4"
          className="court-line-draw text-slate-400 dark:text-slate-500"
        />
        {/* Service line */}
        <path
          d="M205 270 L995 270"
          stroke="url(#court-stroke)"
          strokeWidth="1.2"
          className="court-line-draw text-slate-400 dark:text-slate-500"
        />
        {/* Centre service T-line */}
        <path
          d="M600 80 L600 460"
          stroke="url(#court-stroke)"
          strokeWidth="1.1"
          strokeDasharray="6 6"
          className="text-slate-400 dark:text-slate-500"
        />
        {/* Subtle net arc */}
        <path
          d="M250 175 Q600 198 950 175"
          stroke="#CCFF33"
          strokeOpacity="0.24"
          strokeWidth="1.2"
        />
        {/* Soft volt pulse node */}
        <circle cx="892" cy="128" r="24" fill="url(#court-glow)" className="court-ball-pulse" />
        <circle cx="892" cy="128" r="3.5" fill="#CCFF33" fillOpacity="0.85" />
      </svg>
    </div>
  );
}
