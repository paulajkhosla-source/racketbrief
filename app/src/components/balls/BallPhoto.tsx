"use client";

import { useRef } from "react";
import { useNearby } from "../useNearby";
import styles from "./balls.module.css";

/** Keep the existing catalogue WebPs and reserve the same space for missing photos. */
export function BallPhoto({ src, alt, cutout, priority = false, largeSrc }: {
  src: string | null;
  alt: string;
  cutout?: boolean;
  priority?: boolean;
  largeSrc?: string;
}) {
  if (!src) {
    return (
      <div className="grid size-full place-items-center" role="img" aria-label={`${alt} — photo not available`}>
        <span className="block aspect-square w-1/3 rounded-full bg-[var(--volt)] shadow-inner" aria-hidden="true" />
      </div>
    );
  }
  const image = (
    // eslint-disable-next-line @next/next/no-img-element -- local catalogue WebPs are already resized
    <img src={src} alt={alt} width="400" height="400" loading={priority ? "eager" : "lazy"} fetchPriority={priority ? "high" : "low"}
      className={styles.photo} data-cutout={cutout} />
  );
  if (!priority) return <NearbyPhoto>{image}</NearbyPhoto>;
  if (!largeSrc) return image;
  return (
    <picture className="contents">
      <source srcSet={largeSrc} media="(min-width: 48rem)" />
      {image}
    </picture>
  );
}

function NearbyPhoto({ children }: { children: React.ReactNode }) {
  const box = useRef<HTMLSpanElement>(null);
  const nearby = useNearby(box);
  return (
    <span ref={box} className="absolute inset-0">
      {nearby ? children : <noscript>{children}</noscript>}
    </span>
  );
}
