import type { Shape } from "@engine/types";

/**
 * Head outlines for the unbranded 38MM shape model, in a 400 × 1000 box (head 20–610, handle below).
 * These are drawings of generic shapes, not any brand's racket.
 */
export const HEAD_PATHS: Record<Shape, string> = {
  round:
    "M200 30 C310 30 375 115 375 245 C375 360 320 450 268 520 C255 545 250 575 250 610 L150 610 C150 575 145 545 132 520 C80 450 25 360 25 245 C25 115 90 30 200 30 Z",
  teardrop:
    "M200 20 C305 20 372 100 372 215 C372 330 330 420 282 500 C262 534 252 560 250 610 L150 610 C148 560 138 534 118 500 C70 420 28 330 28 215 C28 100 95 20 200 20 Z",
  hybrid:
    "M200 22 C300 22 374 95 374 220 C374 340 326 432 276 508 C259 538 251 566 250 610 L150 610 C149 566 141 538 124 508 C74 432 26 340 26 220 C26 95 100 22 200 22 Z",
  diamond:
    "M200 20 C262 20 330 62 360 140 L380 212 C370 322 322 420 276 500 C260 530 252 565 250 610 L150 610 C148 565 140 530 124 500 C78 420 30 322 20 212 L40 140 C70 62 138 20 200 20 Z",
};

export const HANDLE_PATH = "M150 610 L250 610 L240 640 L232 640 L232 930 L244 936 L244 964 L156 964 L156 936 L168 930 L168 640 L160 640 Z";

/** Drill-hole centres for the teardrop face (generic pattern). */
export const HOLES: Array<[number, number]> = (
  [
    [110, 5],
    [145, 7],
    [180, 7],
    [215, 9],
    [250, 9],
    [285, 9],
    [320, 7],
    [355, 7],
    [390, 7],
    [425, 5],
    [460, 5],
    [495, 3],
  ] as const
).flatMap(([y, n]) => Array.from({ length: n }, (_, i) => [200 + (i - (n - 1) / 2) * 30, y] as [number, number]));

export const SHAPE_ORDER: Shape[] = ["round", "teardrop", "hybrid", "diamond"];
