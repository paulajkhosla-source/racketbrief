import type { ReactNode } from "react";
import { CalendarDays } from "lucide-react";
import { Breadcrumbs, type Crumb } from "./Breadcrumbs";
import styles from "./GuideBand.module.css";

export function GuideBand({ title, crumbs, checked, art, children }: {
  title: ReactNode;
  crumbs: Crumb[];
  checked?: string;
  art: ReactNode;
  children?: ReactNode;
}) {
  return (
    <div className={styles.band}>
      <div className={styles.wrap}>
        <div className={styles.trail}>
          <Breadcrumbs crumbs={crumbs} />
          {checked && <span className="inline-flex items-center gap-1.5 text-xs font-medium">
            <CalendarDays size={14} aria-hidden="true" /> Prices checked {checked}
          </span>}
        </div>
        <h1>{title}</h1>
        <div className={styles.art} aria-hidden="true">{art}</div>
        {children && <div className={styles.facts}>{children}</div>}
      </div>
    </div>
  );
}

/** The same ball motif marks court positions in the guide and the ball catalogue. */
export function FeltBall() {
  return (
    <g stroke="#08162d" strokeWidth="2.5">
      <circle r="22" fill="#ccff33" />
      <path d="M-20 -3a20 20 0 0 0 40 5q-19 17-40-5Z" stroke="none" fill="#a0c818" />
      <path d="M-20-4Q-3-2-5-20M20 2Q2-1 4 20" fill="none" stroke="white" strokeWidth="3.5" />
      <path d="M-16-10l4-4" strokeLinecap="round" stroke="white" />
    </g>
  );
}

export function BallTrail() {
  return (
    <svg viewBox="0 0 150 134" fill="none" aria-hidden="true">
      <path d="M14 37Q12 75 43 110Q49 56 99 35" stroke="white" strokeWidth="3" strokeLinecap="round" strokeDasharray="2 9" />
      <ellipse cx="46" cy="114" rx="27" ry="5" fill="#07152d" opacity=".37" />
      <g transform="translate(47 96) scale(.68)"><FeltBall /></g>
      <g transform="translate(103 49) rotate(30) scale(1.68)"><FeltBall /></g>
      <path d="M116 91v22m-11-11h22m-35 11v12m-6-6h12" stroke="white" strokeWidth="3" strokeLinecap="round" />
    </svg>
  );
}
