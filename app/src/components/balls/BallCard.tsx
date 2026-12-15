import Link from "next/link";
import type { ReactNode } from "react";
import type { BallRow } from "@/lib/ballView";
import { BallPhoto } from "./BallPhoto";
import { BallPriceLinks } from "./BallPriceLinks";
import { ScoreChip } from "./ScoreChip";
import styles from "./balls.module.css";

export function BallCard({ row, priority, rank, children }: {
  row: BallRow;
  priority: boolean;
  rank?: number;
  children?: ReactNode;
}) {
  return (
    <li data-testid={children ? "ball-row" : "ball-guide-row"} className={styles.card}>
      <Link href={`/balls/${row.id}`} prefetch={false} className={styles.product}>
        <div className={styles.stage}>
          <BallPhoto src={row.photo} cutout={row.photoCutout} alt="" priority={priority} />
          {rank && <span className={styles.rank} data-leader={rank === 1}>#{rank}</span>}
        </div>
        <span className={styles.meta}>
          {row.type && (row.type === "pressurised" ? "Pressurised" : "Pressureless")}
          {row.approvals.length > 0 && `${row.type ? " · " : ""}${row.approvals.join(", ")}`}
        </span>
        <span className={styles.name}>{row.name}</span>
      </Link>
      <BallPriceLinks offers={row.offers} />
      <ScoreChip name="Speed" score={row.speed} testId="speed-chip" />
      <ScoreChip name="Longevity" score={row.longevity} testId="longevity-chip" />
      {children}
    </li>
  );
}
