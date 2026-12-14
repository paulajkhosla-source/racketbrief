"use client";

import { useEffect, useRef, type ReactNode } from "react";
import styles from "./ShapeStory.module.css";

/** Enhance the server-rendered chapters only while motion and visibility tracking are available. */
export function ShapeSequence({ children }: { children: ReactNode }) {
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!window.IntersectionObserver) return;
    const story = ref.current!;
    const rows = Array.from(story.querySelectorAll("article"));
    const reduced = matchMedia("(prefers-reduced-motion: reduce)");
    let observer: IntersectionObserver | undefined;

    function select(row: HTMLElement | null) {
      for (const item of rows) {
        item.parentElement!.toggleAttribute("data-current", item === row);
      }
    }

    function focus(event: FocusEvent) {
      if (event.target instanceof Element) select(event.target.closest("article"));
    }

    function observe() {
      observer?.disconnect();
      // A one-pixel band at 55% of the viewport. Percentage root margins are
      // relative to width in some browsers, so calculate vertical insets in px.
      const line = Math.round(window.innerHeight * 0.55);
      const bottom = window.innerHeight - line - 1;
      observer = new IntersectionObserver((entries) => {
        const hit = entries.find((entry) => entry.isIntersecting);
        if (hit) select(hit.target as HTMLElement);
      }, { rootMargin: `-${line}px 0px -${bottom}px` });
      rows.forEach((row) => observer!.observe(row));
    }

    function stop() {
      observer?.disconnect();
      window.removeEventListener("resize", observe);
      story.removeEventListener("focusin", focus);
      select(null);
    }

    function update() {
      if (reduced.matches) return stop();
      select(rows.find((row) => row.contains(document.activeElement)) ?? rows[0]);
      story.addEventListener("focusin", focus);
      window.addEventListener("resize", observe);
      observe();
    }

    update();
    reduced.addEventListener("change", update);
    return () => {
      reduced.removeEventListener("change", update);
      stop();
    };
  }, []);

  return <div ref={ref} className={styles.sequence}>{children}</div>;
}
