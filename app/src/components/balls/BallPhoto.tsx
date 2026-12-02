import React from "react";

/** Real product photo with its credit handled by the page; a plain ball mark when there is no photo. */
export function BallPhoto({ src, alt, cutout, className = "h-20 w-20" }: { src: string | null; alt: string; cutout?: boolean; className?: string }) {
  if (!src) {
    return (
      <div className={`${className} flex items-center justify-center rounded-2xl bg-[var(--bg-subtle)]`} aria-label={`${alt}: no photo`}>
        <span className="block h-1/2 w-1/2 rounded-full bg-[var(--volt)] shadow-inner" aria-hidden="true" />
      </div>
    );
  }
  return (
    // eslint-disable-next-line @next/next/no-img-element
    <img src={src} alt={alt} loading="lazy" className={`${className} rounded-2xl object-contain ${cutout ? "" : "bg-[#f6f5f2]"}`} />
  );
}
