"use client";

import { useEffect, useState, type RefObject } from "react";

// Native lazy loading can request an entire grid while the lead photo paints.
// Keep the server-rendered space, and stop observing once the image is needed.
export function useNearby(box: RefObject<Element | null>, distance = 300) {
  const [nearby, setNearby] = useState(false);
  useEffect(() => {
    const target = box.current;
    if (!target || !window.IntersectionObserver) {
      const frame = requestAnimationFrame(() => setNearby(true));
      return () => cancelAnimationFrame(frame);
    }
    const observer = new IntersectionObserver(([item]) => {
      if (item.isIntersecting) {
        setNearby(true);
        observer.disconnect();
      }
    }, { rootMargin: `${distance}px` });
    observer.observe(target);
    return () => observer.disconnect();
  }, [box, distance]);
  return nearby;
}
