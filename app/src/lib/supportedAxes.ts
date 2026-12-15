import type { Axis } from "@engine/engine";
import type { Racket } from "@engine/types";

type Evidence = Partial<Record<keyof Racket["specs"], { value: unknown }>>;

// Neutral values used to rank incomplete records aren't published evidence.
// Require the corresponding geometry, surface or material for a displayed score.
export function supportsAxis(axis: Axis, s: Evidence): boolean {
  switch (axis) {
    case "power":
    case "control":
      return s.shape?.value != null;
    case "manoeuvrability":
      return s.balance?.value != null || s.weightMin?.value != null || s.weightMax?.value != null;
    case "comfort":
      return s.face?.value != null || s.core?.value != null || s.statedFeel?.value != null;
    case "grip":
      return s.surface?.value != null;
  }
}

export function supportedAxes<T extends { axis: Axis }>(axes: readonly T[], specs: Evidence) {
  return axes.filter(({ axis }) => supportsAxis(axis, specs));
}
