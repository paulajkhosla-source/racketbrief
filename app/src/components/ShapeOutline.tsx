import type { Shape } from "@engine/types";
import { racketGeometry } from "./RacketVisual";

/** Same scale and drilling as RacketVisual, without a brand or model treatment. */
export function ShapeOutline({ shape }: { shape: Shape }) {
  const { paths, holes } = racketGeometry(shape);
  return (
    <svg aria-hidden="true" viewBox="0 0 180 250" fill="none" strokeLinejoin="round">
      <path d="M90 0V250M0 90H180" stroke="#94b7de" strokeWidth=".6" strokeDasharray="2 3" opacity=".6" />
      <rect x="79" y="184" width="22" height="54" rx="4" fill="#12223a" stroke="#b5c8df" />
      <path d="M79 198l22-5m-22 13 22-5m-22 13 22-5m-22 13 22-5m-22 13 22-5" stroke="#839bb7" />
      <rect x="76.5" y="234" width="27" height="9" rx="3" fill="#233956" stroke="currentColor" />
      <path d={paths.outer} fill="#243955" stroke="currentColor" strokeWidth="2" />
      <path d={paths.inner} fill="#12233c" stroke="#b5c8df" />
      <path d={paths.throat} fill="#060e1a" stroke="#b5c8df" />
      <path d={holes} stroke="#93acc9" strokeWidth="5" strokeLinecap="round" />
    </svg>
  );
}
