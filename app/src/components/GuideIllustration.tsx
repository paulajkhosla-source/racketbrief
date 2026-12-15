import { type LucideIcon, BookOpen, CalendarDays, PoundSterling, Feather, Heart, Orbit, Target, Zap } from "lucide-react";
import type { LandingPage } from "@/lib/landing";
import { FeltBall } from "./GuideBand";
import { ShapeOutline } from "./ShapeOutline";

export function GuideIllustration({ page, icon }: { page?: LandingPage; icon?: LucideIcon }) {
  if (page?.kind === "shape") {
    const shape = page.ranked[0]?.racket.specs.shape.value;
    if (shape) return <ShapeOutline shape={shape} />;
  }
  const level = page?.kind === "level" ? page.ranked[0]?.racket.specs.level.value : null;
  const step = level === "beginner" ? 0 : level === "intermediate" ? 1 : 2;
  const Icon = icon ?? (page?.kind === "budget" ? PoundSterling : page?.kind === "year" ? CalendarDays
    : page?.slug.endsWith("power") ? Zap : page?.slug.endsWith("control") ? Target
    : page?.slug.endsWith("spin") ? Orbit : page?.slug.includes("lightweight") ? Feather
    : page?.slug.endsWith("sore-arms") ? Heart : BookOpen);
  return (
    <svg viewBox="0 0 150 134" fill="none" stroke="#08162d" strokeWidth="3" strokeLinejoin="round" aria-hidden="true">
      <ellipse cx="76" cy="118" rx="64" ry="7" fill="#08162d" stroke="none" opacity=".2" />
      {level ? (
        <>
          {[0,1,2].map((i) => (
            <g key={i} transform={`translate(${13 + i * 40} ${85 - i * 24})`}>
              <rect width="40" height={30 + i * 24} rx="4" fill={i <= step ? "#ccff33" : "#84baff"} />
              <path d="M8 8h24" stroke="white" strokeLinecap="round" />
            </g>
          ))}
          <g transform={`translate(${33 + step * 40} ${64 - step * 22}) scale(.83)`}><FeltBall /></g>
          <path d="M44 14v21M34 25h20m-35 6v13m-7-6h14" strokeLinecap="round" />
        </>
      ) : (
        <>
          <g transform="rotate(-12 70 67)">
            <rect x="31" y="23" width="86" height="86" rx="18" fill="#08162d" />
            <rect x="25" y="18" width="86" height="86" rx="18" fill="#e7f3ff" />
            <Icon x="40" y="33" size="56" strokeWidth="1.7" color="#08162d" />
          </g>
          <g transform="translate(113 93) rotate(35)"><FeltBall /></g>
        </>
      )}
    </svg>
  );
}
