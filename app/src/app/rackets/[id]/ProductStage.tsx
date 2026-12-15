"use client";

import { preload } from "react-dom";
import Link from "next/link";
import { useLayoutEffect, useRef, useState } from "react";
import { ArrowLeft, ExternalLink, Maximize2, X } from "lucide-react";
import { RacketPhoto } from "@/components/RacketPhoto";
import type { CompareEntry } from "@/lib/compareEntry";
import { formatImageCredit } from "@/lib/photo";
import styles from "./detail.module.css";

export function ProductStage({ entry, credit, source }: {
  entry: CompareEntry;
  credit?: string;
  source?: string | null;
}) {
  const viewer = useRef<HTMLDialogElement>(null);
  const [enlarged, setEnlarged] = useState(false);
  const canvas = useRef<HTMLDivElement>(null);
  useLayoutEffect(() => {
    if (enlarged && canvas.current) {
      const box = canvas.current;
      box.scrollLeft = (box.scrollWidth - box.clientWidth) / 2;
    }
  }, [enlarged]);
  const { photo, brand, model } = entry;
  // React emits a high-priority image hint ahead of the script queue.
  if (photo) preload(photo.src400, { as: "image", media: "(max-width: 28rem)", fetchPriority: "high" });
  return (
    <div className={styles.stage}>
      <Link href="/rackets" prefetch={false} className={styles.back}>
        <ArrowLeft size={18} aria-hidden /><span className="sr-only min-[36rem]:not-sr-only">All rackets</span>
      </Link>
      {photo?.cutout && (
        <div className={styles.graphics} aria-hidden="true">
          <span style={{ fontSize: `${Math.min(46, 143 / brand.length)}cqw` }}>{brand}</span>
        </div>
      )}
      <div className={styles.product}>
        <RacketPhoto {...entry} bare priority variant="detail" />
      </div>
      {photo && (
        <>
          <div className={styles.credit}>
            {source ? (
              <a href={source} target="_blank" rel="noopener noreferrer">
                {formatImageCredit(credit ?? "")} <ExternalLink size={12} aria-hidden />
              </a>
            ) : formatImageCredit(credit ?? "")}
          </div>
          <button type="button" aria-label="Enlarge product photo" className={styles.expand}
            onClick={() => { setEnlarged(true); viewer.current?.showModal(); }}>
            <Maximize2 size={18} aria-hidden />
          </button>
          <dialog ref={viewer} aria-label={`${brand} ${model} photo`} onClose={() => setEnlarged(false)}>
            <button type="button" aria-label="Close photo" onClick={() => viewer.current?.close()}>
              <X size={22} aria-hidden />
            </button>
            {enlarged && (
              <div ref={canvas} className={styles.canvas} tabIndex={0} role="region" aria-label="Enlarged photo">
                {/* eslint-disable-next-line @next/next/no-img-element -- Load the original only when the viewer opens. */}
                <img src={photo.src800} alt={`${brand} ${model} padel racket`} width="800" height="800" />
              </div>
            )}
          </dialog>
        </>
      )}
    </div>
  );
}
