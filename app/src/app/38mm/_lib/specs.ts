import type { Racket } from "../../../../../engine/types";
import { BALANCE_LABEL, FACE_LABEL, SHAPE_LABEL, SURFACE_LABEL } from "../../../lib/format";

export interface SpecCell {
  key: "shape" | "balance" | "weight" | "thickness" | "face" | "surface";
  label: string;
  /** null = not published by any source we read. Shown blank, never guessed. */
  value: string | null;
}

/** Spec callouts for a real catalogue racket. Unknown values stay null. */
export function specCells(r: Racket): SpecCell[] {
  const s = r.specs;
  const wMin = s.weightMin.value;
  const wMax = s.weightMax.value;
  const weight =
    wMin == null && wMax == null ? null : wMin != null && wMax != null && wMin !== wMax ? `${wMin}–${wMax}g` : `${wMin ?? wMax}g`;
  return [
    { key: "shape", label: "Shape", value: s.shape.value ? SHAPE_LABEL[s.shape.value] : null },
    { key: "balance", label: "Balance", value: s.balance.value ? BALANCE_LABEL[s.balance.value] : null },
    { key: "weight", label: "Weight", value: weight },
    { key: "thickness", label: "Thickness", value: s.thicknessMm.value != null ? `${s.thicknessMm.value}mm` : null },
    { key: "face", label: "Face", value: s.face.value ? FACE_LABEL[s.face.value] : null },
    { key: "surface", label: "Surface", value: s.surface.value ? SURFACE_LABEL[s.surface.value] : null },
  ];
}

export const INTRO_KEY = "rb38_intro_seen_v1";
export const INTRO_MS = 5000;

/** The intro plays once, and never under reduced motion. */
export function shouldPlayIntro(opts: { seen: boolean; reducedMotion: boolean }): boolean {
  return !opts.seen && !opts.reducedMotion;
}
