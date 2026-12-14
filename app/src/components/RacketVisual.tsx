import React, { useId } from "react";
import type { FaceMaterial, Shape, Surface } from "@engine/types";

interface BrandPalette {
  rimA: string;
  rimB: string;
  faceA: string;
  faceB: string;
  accent: string;
  accent2: string;
}

// Brand-appropriate colourway families (2–3 tones each); hashed deterministically per racket id
const BRAND_FAMILIES: Record<string, BrandPalette[]> = {
  nox: [
    { rimA: "#DC2626", rimB: "#1E293B", faceA: "#161E2E", faceB: "#253147", accent: "#F87171", accent2: "#FCA5A5" },
    { rimA: "#94A3B8", rimB: "#0F172A", faceA: "#141C2B", faceB: "#263348", accent: "#EF4444", accent2: "#E2E8F0" },
    { rimA: "#2563EB", rimB: "#111827", faceA: "#111A2E", faceB: "#1D2E4E", accent: "#60A5FA", accent2: "#F87171" },
    { rimA: "#D97706", rimB: "#18181B", faceA: "#19181D", faceB: "#2D2930", accent: "#FBBF24", accent2: "#FB7185" },
  ],
  bullpadel: [
    { rimA: "#F97316", rimB: "#0F172A", faceA: "#131B2E", faceB: "#252D42", accent: "#FB923C", accent2: "#FDE047" },
    { rimA: "#0EA5E9", rimB: "#0F172A", faceA: "#0E1B2B", faceB: "#1A324C", accent: "#38BDF8", accent2: "#FB923C" },
    { rimA: "#EAB308", rimB: "#18181B", faceA: "#17171C", faceB: "#2A2932", accent: "#FACC15", accent2: "#94A3B8" },
    { rimA: "#E11D48", rimB: "#111827", faceA: "#1A1422", faceB: "#2D213A", accent: "#FB7185", accent2: "#FDBA74" },
  ],
  adidas: [
    { rimA: "#84CC16", rimB: "#111827", faceA: "#111827", faceB: "#222E42", accent: "#BEF264", accent2: "#38BDF8" },
    { rimA: "#F97316", rimB: "#111827", faceA: "#141824", faceB: "#262D40", accent: "#FB923C", accent2: "#BEF264" },
    { rimA: "#06B6D4", rimB: "#0F172A", faceA: "#0F1D2C", faceB: "#1D344C", accent: "#22D3EE", accent2: "#A3E635" },
    { rimA: "#EF4444", rimB: "#18181B", faceA: "#181820", faceB: "#2C2C3A", accent: "#F87171", accent2: "#E2E8F0" },
  ],
  head: [
    { rimA: "#2563EB", rimB: "#0EA5E9", faceA: "#0E1A30", faceB: "#1A2E52", accent: "#38BDF8", accent2: "#C4F82A" },
    { rimA: "#4F46E5", rimB: "#0F172A", faceA: "#141730", faceB: "#242A52", accent: "#818CF8", accent2: "#22D3EE" },
    { rimA: "#0D9488", rimB: "#0F172A", faceA: "#0E2024", faceB: "#18373E", accent: "#2DD4BF", accent2: "#FDE047" },
    { rimA: "#E11D48", rimB: "#1E293B", faceA: "#1A1626", faceB: "#2D243E", accent: "#FB7185", accent2: "#38BDF8" },
  ],
  babolat: [
    { rimA: "#E11D48", rimB: "#FACC15", faceA: "#161B2A", faceB: "#272F45", accent: "#FDE047", accent2: "#FB7185" },
    { rimA: "#0284C7", rimB: "#0F172A", faceA: "#0F1E30", faceB: "#1D3652", accent: "#38BDF8", accent2: "#FDE047" },
    { rimA: "#F59E0B", rimB: "#18181B", faceA: "#1A181C", faceB: "#2F2B32", accent: "#FBBF24", accent2: "#F87171" },
  ],
  siux: [
    { rimA: "#D97706", rimB: "#1C1917", faceA: "#1B191C", faceB: "#2F2B30", accent: "#FBBF24", accent2: "#FB923C" },
    { rimA: "#10B981", rimB: "#111827", faceA: "#0F1E22", faceB: "#1B353B", accent: "#34D399", accent2: "#FBBF24" },
    { rimA: "#C026D3", rimB: "#18181B", faceA: "#1D1526", faceB: "#322240", accent: "#E879F9", accent2: "#FBBF24" },
  ],
  starvie: [
    { rimA: "#10B981", rimB: "#0F172A", faceA: "#0E1D24", faceB: "#1A333E", accent: "#34D399", accent2: "#60A5FA" },
    { rimA: "#2563EB", rimB: "#0F172A", faceA: "#101B30", faceB: "#1D3054", accent: "#60A5FA", accent2: "#34D399" },
    { rimA: "#F43F5E", rimB: "#111827", faceA: "#1D1520", faceB: "#332237", accent: "#FB7185", accent2: "#34D399" },
  ],
  wilson: [
    { rimA: "#EF4444", rimB: "#18181B", faceA: "#18181F", faceB: "#2B2B36", accent: "#FCA5A5", accent2: "#E2E8F0" },
    { rimA: "#F59E0B", rimB: "#18181B", faceA: "#1C191B", faceB: "#312B2F", accent: "#FCD34D", accent2: "#F87171" },
    { rimA: "#14B8A6", rimB: "#111827", faceA: "#0F1E24", faceB: "#1C353E", accent: "#5EEAD4", accent2: "#F87171" },
  ],
  dunlop: [
    { rimA: "#FACC15", rimB: "#111827", faceA: "#151722", faceB: "#272A3D", accent: "#FDE047", accent2: "#38BDF8" },
    { rimA: "#EF4444", rimB: "#0F172A", faceA: "#171622", faceB: "#2A273B", accent: "#F87171", accent2: "#FDE047" },
  ],
  oxdog: [
    { rimA: "#84CC16", rimB: "#090D16", faceA: "#121722", faceB: "#212A3D", accent: "#CCFF33", accent2: "#F97316" },
    { rimA: "#38BDF8", rimB: "#090D16", faceA: "#0F1926", faceB: "#1C2E45", accent: "#7DD3FC", accent2: "#CCFF33" },
  ],
  lok: [
    { rimA: "#A855F7", rimB: "#111827", faceA: "#191529", faceB: "#2D2547", accent: "#C084FC", accent2: "#CCFF33" },
    { rimA: "#22C55E", rimB: "#111827", faceA: "#111F1E", faceB: "#1F3634", accent: "#4ADE80", accent2: "#C084FC" },
  ],
  kombat: [
    { rimA: "#D97706", rimB: "#14171F", faceA: "#181B24", faceB: "#2C303F", accent: "#F59E0B", accent2: "#94A3B8" },
    { rimA: "#65A30D", rimB: "#14171F", faceA: "#141C1A", faceB: "#23322E", accent: "#A3E635", accent2: "#F59E0B" },
  ],
};

const FALLBACK_PALETTES: BrandPalette[] = [
  { rimA: "#3B82F6", rimB: "#0F172A", faceA: "#121C30", faceB: "#20304F", accent: "#60A5FA", accent2: "#CCFF33" },
  { rimA: "#10B981", rimB: "#0F172A", faceA: "#102026", faceB: "#1B353F", accent: "#34D399", accent2: "#7DD3FC" },
  { rimA: "#8B5CF6", rimB: "#111827", faceA: "#19172E", faceB: "#2A264A", accent: "#A78BFA", accent2: "#F472B6" },
  { rimA: "#F59E0B", rimB: "#18181B", faceA: "#1E1B1A", faceB: "#332E2B", accent: "#FCD34D", accent2: "#FB923C" },
  { rimA: "#EC4899", rimB: "#111827", faceA: "#221626", faceB: "#38223E", accent: "#F472B6", accent2: "#38BDF8" },
  { rimA: "#06B6D4", rimB: "#0F172A", faceA: "#0E1D2B", faceB: "#1A3248", accent: "#22D3EE", accent2: "#A3E635" },
];

function fnv1a(str: string): number {
  let h = 2166136261;
  for (let i = 0; i < str.length; i++) {
    h ^= str.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return Math.abs(h);
}

function paletteForRacket(brand: string, seedKey: string): {
  palette: BrandPalette;
  motifVariant: 0 | 1 | 2;
  holeVariant: 0 | 1 | 2;
} {
  const hash = fnv1a(seedKey);
  const brandLower = brand.toLowerCase().trim();
  let family: BrandPalette[] | null = null;
  for (const [k, list] of Object.entries(BRAND_FAMILIES)) {
    if (brandLower.includes(k)) {
      family = list;
      break;
    }
  }
  const palette = family
    ? family[hash % family.length]
    : FALLBACK_PALETTES[hash % FALLBACK_PALETTES.length];

  return {
    palette,
    motifVariant: ((hash >>> 3) % 3) as 0 | 1 | 2,
    holeVariant: ((hash >>> 6) % 3) as 0 | 1 | 2,
  };
}

// Geometrically distinct outer contours (viewBox 0 0 180 250)
const HEAD_PATHS: Record<Shape, { outer: string; inner: string; throat: string }> = {
  round: {
    outer:
      "M90 16 C134 16 164 46 164 90 C164 130 137 158 106 165 L103 188 L77 188 L74 165 C43 158 16 130 16 90 C16 46 46 16 90 16 Z",
    inner:
      "M90 25 C129 25 155 51 155 90 C155 125 131 150 101 156 L99 162 L81 162 L79 156 C49 150 25 125 25 90 C25 51 51 25 90 25 Z",
    throat: "M77 162 L90 185 L103 162 Z",
  },
  teardrop: {
    outer:
      "M90 14 C131 14 160 40 160 82 C160 123 135 154 106 167 L103 188 L77 188 L74 167 C45 154 20 123 20 82 C20 40 49 14 90 14 Z",
    inner:
      "M90 23 C126 23 151 46 151 82 C151 119 128 147 101 158 L98 164 L82 164 L79 158 C52 147 29 119 29 82 C29 46 54 23 90 23 Z",
    throat: "M78 163 L90 186 L102 163 Z",
  },
  hybrid: {
    outer:
      "M90 14 C136 14 163 39 161 84 C159 124 136 154 106 166 L103 188 L77 188 L74 166 C44 154 21 124 19 84 C17 39 44 14 90 14 Z",
    inner:
      "M90 23 C130 23 154 45 152 84 C150 119 129 146 101 157 L98 163 L82 163 L79 157 C51 146 30 119 28 84 C26 45 50 23 90 23 Z",
    throat: "M78 162 L90 186 L102 162 Z",
  },
  diamond: {
    outer:
      "M90 13 C129 13 157 26 163 54 C168 80 148 134 107 167 L103 188 L77 188 L73 167 C32 134 12 80 17 54 C23 26 51 13 90 13 Z",
    inner:
      "M90 22 C125 22 149 33 154 56 C158 78 140 128 102 158 L98 164 L82 164 L78 158 C40 128 22 78 26 56 C31 33 55 22 90 22 Z",
    throat: "M78 163 L90 186 L102 163 Z",
  },
};

function holesForShape(shape: Shape, variant: 0 | 1 | 2): [number, number][] {
  let rows: { y: number; xs: number[] }[];

  if (shape === "diamond") {
    rows =
      variant === 0
        ? [
            { y: 40, xs: [60, 75, 105, 120] },
            { y: 54, xs: [46, 61, 76, 104, 119, 134] },
            { y: 69, xs: [42, 57, 72, 108, 123, 138] },
            { y: 84, xs: [48, 63, 78, 102, 117, 132] },
            { y: 99, xs: [56, 71, 109, 124] },
            { y: 114, xs: [64, 79, 101, 116] },
            { y: 129, xs: [74, 106] },
          ]
        : variant === 1
          ? [
              // Wider twin-wing drilling
              { y: 38, xs: [54, 70, 110, 126] },
              { y: 53, xs: [42, 58, 74, 106, 122, 138] },
              { y: 68, xs: [46, 62, 118, 134] },
              { y: 83, xs: [48, 64, 116, 132] },
              { y: 98, xs: [54, 70, 110, 126] },
              { y: 113, xs: [62, 78, 102, 118] },
              { y: 128, xs: [70, 90, 110] },
            ]
          : [
              // Compact sweet-spot V-matrix
              { y: 42, xs: [64, 90, 116] },
              { y: 56, xs: [50, 68, 90, 112, 130] },
              { y: 71, xs: [44, 62, 118, 136] },
              { y: 86, xs: [50, 68, 112, 130] },
              { y: 101, xs: [58, 74, 106, 122] },
              { y: 116, xs: [66, 90, 114] },
              { y: 131, xs: [76, 104] },
            ];
  } else if (shape === "round") {
    rows =
      variant === 0
        ? [
            { y: 44, xs: [64, 78, 102, 116] },
            { y: 59, xs: [50, 64, 78, 102, 116, 130] },
            { y: 74, xs: [42, 56, 70, 110, 124, 138] },
            { y: 90, xs: [40, 54, 68, 112, 126, 140] },
            { y: 106, xs: [44, 58, 72, 108, 122, 136] },
            { y: 121, xs: [54, 68, 112, 126] },
            { y: 135, xs: [68, 112] },
          ]
        : variant === 1
          ? [
              // Concentric circular feel
              { y: 42, xs: [70, 90, 110] },
              { y: 56, xs: [52, 70, 110, 128] },
              { y: 72, xs: [42, 60, 120, 138] },
              { y: 90, xs: [38, 56, 124, 142] },
              { y: 108, xs: [44, 62, 118, 136] },
              { y: 123, xs: [56, 74, 106, 124] },
              { y: 137, xs: [72, 90, 108] },
            ]
          : [
              // Dense precision grid
              { y: 46, xs: [60, 76, 104, 120] },
              { y: 61, xs: [48, 64, 80, 100, 116, 132] },
              { y: 76, xs: [44, 60, 120, 136] },
              { y: 92, xs: [44, 60, 120, 136] },
              { y: 108, xs: [50, 66, 114, 130] },
              { y: 123, xs: [62, 78, 102, 118] },
            ];
  } else {
    // teardrop & hybrid
    rows =
      variant === 0
        ? [
            { y: 40, xs: [64, 78, 102, 116] },
            { y: 55, xs: [50, 64, 78, 102, 116, 130] },
            { y: 70, xs: [44, 58, 72, 108, 122, 136] },
            { y: 85, xs: [44, 58, 72, 108, 122, 136] },
            { y: 100, xs: [50, 64, 78, 102, 116, 130] },
            { y: 115, xs: [58, 72, 108, 122] },
            { y: 130, xs: [68, 112] },
          ]
        : variant === 1
          ? [
              { y: 38, xs: [60, 90, 120] },
              { y: 53, xs: [48, 66, 114, 132] },
              { y: 68, xs: [42, 60, 76, 104, 120, 138] },
              { y: 84, xs: [44, 62, 118, 136] },
              { y: 100, xs: [50, 68, 112, 130] },
              { y: 116, xs: [60, 78, 102, 120] },
              { y: 131, xs: [74, 106] },
            ]
          : [
              { y: 42, xs: [58, 74, 106, 122] },
              { y: 57, xs: [46, 64, 116, 134] },
              { y: 72, xs: [42, 60, 120, 138] },
              { y: 88, xs: [46, 64, 116, 134] },
              { y: 103, xs: [54, 70, 110, 126] },
              { y: 118, xs: [62, 90, 118] },
              { y: 132, xs: [72, 108] },
            ];
  }

  const out: [number, number][] = [];
  for (const row of rows) {
    for (const x of row.xs) out.push([x, row.y]);
  }
  return out;
}

export function racketGeometry(shape: Shape, holeVariant: 0 | 1 | 2 = 0) {
  const paths = HEAD_PATHS[shape];
  // Round caps turn zero-length strokes into dots. Two paths cover the whole
  // matrix and its highlights without hydrating three nodes per hole.
  const holes = holesForShape(shape, holeVariant).map(([x, y]) => `M${x} ${y}h0`).join("");
  return { paths, holes };
}

export interface RacketVisualProps {
  id?: string;
  brand: string;
  model: string;
  shape: Shape | null;
  surface?: Surface | null;
  face?: FaceMaterial | null;
  imageUrl?: string | null;
  size?: "sm" | "md" | "lg" | "hero";
  className?: string;
}

const SIZE_DIMS = {
  sm: { w: 72, h: 100 },
  md: { w: 120, h: 168 },
  lg: { w: 184, h: 256 },
  hero: { w: 240, h: 334 },
};

export function RacketVisual({
  id,
  brand,
  model,
  shape,
  surface = null,
  face = null,
  imageUrl = null,
  size = "md",
  className = "",
}: RacketVisualProps) {
  const uid = useId().replace(/:/g, "");
  const showSourceImage =
    Boolean(imageUrl) && process.env.NEXT_PUBLIC_SOURCE_IMAGES === "1";

  const dims = SIZE_DIMS[size];

  if (showSourceImage && imageUrl) {
    return (
      <div
        className={`relative flex items-center justify-center overflow-hidden rounded-2xl bg-[var(--bg-subtle)] ${className}`}
        style={{ width: dims.w, height: dims.h }}
      >
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          src={imageUrl}
          alt={`${brand} ${model} padel racket`}
          width={dims.w}
          height={dims.h}
          className="h-full w-full object-contain p-2"
        />
      </div>
    );
  }

  if (!shape) {
    return (
      <svg
        viewBox="0 0 180 250"
        width={dims.w}
        height={dims.h}
        role="img"
        aria-label={`${brand} ${model} — shape not published`}
        className={`select-none ${className}`}
      >
        {/* Neutral ghost handle */}
        <rect
          x="79"
          y="184"
          width="22"
          height="54"
          rx="4"
          className="fill-slate-200/70 stroke-slate-400/70 dark:fill-slate-800/70 dark:stroke-slate-600/80"
          strokeWidth="1.5"
        />
        <rect
          x="76.5"
          y="234"
          width="27"
          height="9"
          rx="3.5"
          className="fill-slate-300/70 stroke-slate-400/70 dark:fill-slate-800 dark:stroke-slate-600/80"
          strokeWidth="1.2"
        />
        {/* Neutral dashed outline */}
        <path
          d={HEAD_PATHS.teardrop.outer}
          className="fill-slate-200/45 stroke-slate-400/80 dark:fill-slate-800/45 dark:stroke-slate-500/80"
          strokeWidth="2.5"
          strokeDasharray="6 5"
          strokeLinejoin="round"
        />
        <path
          d={HEAD_PATHS.teardrop.throat}
          className="fill-[var(--bg-elevated)] stroke-slate-400/60 dark:stroke-slate-600/80"
          strokeWidth="1.4"
          strokeLinejoin="round"
        />
        {/* Small "?" badge */}
        <g>
          <circle
            cx="90"
            cy="90"
            r="20"
            className="fill-[var(--bg-elevated)] stroke-slate-400/80 dark:stroke-slate-500/80"
            strokeWidth="1.8"
          />
          <text
            x="90"
            y="98"
            textAnchor="middle"
            className="fill-slate-600 dark:fill-slate-300"
            fontSize="24"
            fontWeight="700"
            fontFamily="var(--font-display-stack)"
          >
            ?
          </text>
        </g>
      </svg>
    );
  }

  const seedKey = id || `${brand}|${model}`;
  const { palette: pal, motifVariant, holeVariant } = paletteForRacket(brand, seedKey);
  const { paths, holes } = racketGeometry(shape, holeVariant);
  const isCarbon = face === "carbon" || face === "aluminised_carbon";
  const isAlum = face === "aluminised_carbon";
  const monogram = brand
    .replace(/[^A-Za-z0-9]/g, "")
    .slice(0, 3)
    .toUpperCase();

  return (
    <svg
      viewBox="0 0 180 250"
      width={dims.w}
      height={dims.h}
      role="img"
      aria-label={`${brand} ${model} — ${shape} shape racket silhouette`}
      className={`select-none drop-shadow-[0_14px_24px_rgba(7,13,25,0.28)] ${className}`}
    >
      <defs>
        <linearGradient id={`rim-${uid}`} x1="0%" y1="0%" x2="100%" y2="100%">
          <stop offset="0%" stopColor={pal.rimA} />
          <stop offset="52%" stopColor={pal.rimB} />
          <stop offset="100%" stopColor={pal.accent} />
        </linearGradient>

        <linearGradient id={`face-${uid}`} x1="12%" y1="0%" x2="88%" y2="100%">
          <stop offset="0%" stopColor={isAlum ? "#2F3E58" : pal.faceB} />
          <stop offset="55%" stopColor={pal.faceA} />
          <stop offset="100%" stopColor="#080E1B" />
        </linearGradient>

        <linearGradient id={`sheen-${uid}`} x1="0%" y1="0%" x2="100%" y2="85%">
          <stop offset="0%" stopColor="#FFFFFF" stopOpacity="0.22" />
          <stop offset="38%" stopColor="#FFFFFF" stopOpacity="0.04" />
          <stop offset="100%" stopColor="#FFFFFF" stopOpacity="0" />
        </linearGradient>

        <linearGradient id={`handle-${uid}`} x1="0%" y1="0%" x2="100%" y2="0%">
          <stop offset="0%" stopColor="#1E293B" />
          <stop offset="50%" stopColor="#0F172A" />
          <stop offset="100%" stopColor="#334155" />
        </linearGradient>

        <pattern id={`carbon-${uid}`} width="8" height="8" patternUnits="userSpaceOnUse">
          <rect width="4" height="4" fill="#FFFFFF" fillOpacity="0.045" />
          <rect x="4" y="4" width="4" height="4" fill="#FFFFFF" fillOpacity="0.045" />
          <rect x="4" width="4" height="4" fill="#000000" fillOpacity="0.09" />
        </pattern>

        <pattern id={`rough3d-${uid}`} width="12" height="12" patternUnits="userSpaceOnUse">
          <path
            d="M0 6 L6 0 L12 6 L6 12 Z"
            fill="none"
            stroke="#FFFFFF"
            strokeOpacity="0.11"
            strokeWidth="0.9"
          />
        </pattern>

        <pattern id={`sand-${uid}`} width="10" height="10" patternUnits="userSpaceOnUse">
          <circle cx="2" cy="2.5" r="0.7" fill="#FFFFFF" fillOpacity="0.15" />
          <circle cx="7" cy="1.8" r="0.55" fill="#FFFFFF" fillOpacity="0.11" />
          <circle cx="4.8" cy="6.2" r="0.75" fill="#FFFFFF" fillOpacity="0.14" />
          <circle cx="8.6" cy="8.1" r="0.6" fill="#FFFFFF" fillOpacity="0.12" />
          <circle cx="1.6" cy="8.4" r="0.5" fill="#FFFFFF" fillOpacity="0.1" />
        </pattern>

        <clipPath id={`face-clip-${uid}`}>
          <path d={paths.inner} />
        </clipPath>
      </defs>

      {/* Handle & butt cap */}
      <g>
        <rect
          x="79"
          y="184"
          width="22"
          height="54"
          rx="4"
          fill={`url(#handle-${uid})`}
          stroke="#475569"
          strokeOpacity="0.4"
          strokeWidth="1"
        />
        <path
          d="M79 194 L101 190 M79 202 L101 198 M79 210 L101 206 M79 218 L101 214 M79 226 L101 222"
          stroke="#94A3B8"
          strokeOpacity="0.34"
          strokeWidth="1.2"
        />
        <rect x="77.5" y="182" width="25" height="6" rx="2" fill={pal.accent} />
        <rect
          x="76.5"
          y="234"
          width="27"
          height="9"
          rx="3.5"
          fill="#0F172A"
          stroke={pal.accent2}
          strokeOpacity="0.65"
          strokeWidth="1"
        />
      </g>

      {/* Outer frame rim */}
      <path d={paths.outer} fill={`url(#rim-${uid})`} />

      {/* Face base */}
      <path d={paths.inner} fill={`url(#face-${uid})`} />

      {/* Clipped face layers: carbon weave, deterministic graphic motif, surface texture, sheen */}
      <g clipPath={`url(#face-clip-${uid})`}>
        {isCarbon && <rect x="14" y="12" width="152" height="160" fill={`url(#carbon-${uid})`} />}

        {motifVariant === 0 && (
          <>
            <path
              d="M20 128 L90 76 L160 128"
              fill="none"
              stroke={pal.accent}
              strokeOpacity="0.3"
              strokeWidth="9"
              strokeLinecap="round"
            />
            <path
              d="M26 140 L90 92 L154 140"
              fill="none"
              stroke={pal.accent2}
              strokeOpacity="0.22"
              strokeWidth="3.5"
              strokeLinecap="round"
            />
          </>
        )}

        {motifVariant === 1 && (
          <>
            <path
              d="M14 54 L166 118"
              stroke={pal.accent}
              strokeOpacity="0.28"
              strokeWidth="14"
            />
            <path
              d="M14 72 L166 136"
              stroke={pal.accent2}
              strokeOpacity="0.25"
              strokeWidth="3.5"
            />
          </>
        )}

        {motifVariant === 2 && (
          <>
            <circle
              cx="90"
              cy="84"
              r="42"
              fill="none"
              stroke={pal.accent}
              strokeOpacity="0.24"
              strokeWidth="6"
            />
            <circle
              cx="90"
              cy="84"
              r="54"
              fill="none"
              stroke={pal.accent2}
              strokeOpacity="0.18"
              strokeWidth="2"
              strokeDasharray="10 8"
            />
          </>
        )}

        {surface === "rough_3d" && (
          <rect x="14" y="12" width="152" height="160" fill={`url(#rough3d-${uid})`} />
        )}
        {surface === "rough_sand" && (
          <rect x="14" y="12" width="152" height="160" fill={`url(#sand-${uid})`} />
        )}

        {/* Specular highlight */}
        <path d="M18 14 L118 14 L62 162 L18 162 Z" fill={`url(#sheen-${uid})`} />
      </g>

      {/* Subtle inner bevel line */}
      <path
        d={paths.inner}
        fill="none"
        stroke="#FFFFFF"
        strokeOpacity="0.16"
        strokeWidth="1.2"
      />

      {/* Open heart / throat cutout */}
      <path
        d={paths.throat}
        className="fill-[var(--bg-elevated)]"
        stroke={pal.accent}
        strokeOpacity="0.5"
        strokeWidth="1.4"
        strokeLinejoin="round"
      />

      {/* Centre brand monogram emblem */}
      <g>
        <rect
          x="77"
          y="78"
          width="26"
          height="14"
          rx="4"
          fill="#090F1C"
          fillOpacity="0.74"
          stroke={pal.accent}
          strokeOpacity="0.6"
          strokeWidth="0.9"
        />
        <text
          x="90"
          y="87.8"
          textAnchor="middle"
          fill="#F8FAFC"
          fontSize="7.4"
          fontWeight="700"
          letterSpacing="0.9"
          fontFamily="var(--font-mono-stack)"
        >
          {monogram || "RB"}
        </text>
      </g>

      <g fill="none" strokeLinecap="round">
        <path d={holes} transform="translate(0 .6)" stroke="#FFFFFF" strokeOpacity="0.13" strokeWidth="5.4" />
        <path d={holes} stroke="#050914" strokeWidth="5.2" />
      </g>
    </svg>
  );
}
