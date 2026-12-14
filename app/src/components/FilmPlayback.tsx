"use client";

import { useEffect, useRef, useState } from "react";
import { Pause, Play } from "lucide-react";

type Connection = EventTarget & { saveData?: boolean; effectiveType?: string };
type Props = { wideQuery: string; mobileAutoplay: boolean };

export function FilmPlayback({ wideQuery, mobileAutoplay }: Props) {
  const ref = useRef<HTMLVideoElement>(null);
  const toggle = useRef<() => void>(undefined);
  const [enabled, setEnabled] = useState(false);
  const [playing, setPlaying] = useState(false);

  useEffect(() => {
    const video = ref.current!;
    const poster = video.parentElement!.querySelector("picture img") as HTMLImageElement;
    const reduced = matchMedia("(prefers-reduced-motion: reduce)");
    const wide = matchMedia(wideQuery);
    const connection = (navigator as Navigator & { connection?: Connection }).connection;
    const mp4 = 'video/mp4; codecs="avc1.64001f"';
    let format = video.canPlayType('video/webm; codecs="vp9"') ? "webm" :
      video.canPlayType(mp4) ? "mp4" : null;
    if (!format || !window.IntersectionObserver) return;

    let visibleRatio = 0;
    let ready = false;
    let disposed = false;
    let intent: "auto" | "play" | "pause" = "auto";
    let generation = 0;
    let frame = 0;
    let idle = 0;

    function detach() {
      generation++;
      video.pause();
      video.style.opacity = "0";
      if (!disposed) setPlaying(false);
      if (video.hasAttribute("src")) {
        video.removeAttribute("src");
        video.load();
      }
    }

    function refused() {
      intent = "pause";
      detach();
    }

    function mediaFailed() {
      if (!video.hasAttribute("src")) return;
      // Only a media failure changes encode. The next request still requires Play.
      format = format === "webm" && video.canPlayType(mp4) ? "mp4" : null;
      refused();
      if (!format) setEnabled(false);
    }

    function sync() {
      const allowed = !reduced.matches && ready && !!format;
      const visible = visibleRatio >= 0.5;
      setEnabled(allowed && visible);
      const save = connection?.saveData || ["slow-2g", "2g", "3g"].includes(connection?.effectiveType ?? "");
      if (!allowed || (intent === "auto" && (save || (!mobileAutoplay && !wide.matches)))) {
        detach();
        return;
      }
      if (!visible || document.hidden || intent === "pause") {
        generation++;
        video.pause();
        return;
      }
      if (!video.paused) return;
      if (!video.hasAttribute("src")) {
        video.muted = true;
        video.src = `/films/light-${wide.matches ? "w" : "p"}-v1.${format}`;
      }
      const attempt = ++generation;
      video.play().catch(() => {
        if (attempt !== generation || disposed) return;
        if (video.error) mediaFailed();
        else refused();
      });
    }

    // Wait for the selected poster to decode and paint, including after a crop change.
    function prepare() {
      ready = false;
      sync();
      const current = ++generation;
      poster.decode().catch(() => {
        // A missing poster must not prevent an explicit retry of the film.
        if (!disposed && current === generation && intent === "auto") intent = "pause";
      }).then(() => {
        if (disposed || current !== generation) return;
        frame = requestAnimationFrame(() => {
          frame = requestAnimationFrame(() => {
            const start = () => {
              if (disposed || current !== generation) return;
              ready = true;
              sync();
            };
            if (window.requestIdleCallback) idle = window.requestIdleCallback(start, { timeout: 1500 });
            else start();
          });
        });
      });
    }

    toggle.current = () => {
      intent = video.paused ? "play" : "pause";
      sync();
    };
    const observer = new IntersectionObserver(([entry]) => {
      visibleRatio = entry.intersectionRatio;
      if (ready) sync();
    }, { threshold: [0, 0.5] });
    observer.observe(video);
    function update() {
      if (ready) sync();
    }
    function resize() {
      if (document.readyState === "complete") prepare();
    }
    reduced.addEventListener("change", update);
    wide.addEventListener("change", resize);
    connection?.addEventListener("change", update);
    document.addEventListener("visibilitychange", update);
    if (document.readyState === "complete") prepare();
    else window.addEventListener("load", prepare, { once: true });
    video.addEventListener("error", mediaFailed);

    return () => {
      disposed = true;
      observer.disconnect();
      cancelAnimationFrame(frame);
      window.cancelIdleCallback?.(idle);
      window.removeEventListener("load", prepare);
      reduced.removeEventListener("change", update);
      wide.removeEventListener("change", resize);
      connection?.removeEventListener("change", update);
      document.removeEventListener("visibilitychange", update);
      video.removeEventListener("error", mediaFailed);
      detach();
    };
  }, [mobileAutoplay, wideQuery]);

  return (
    <>
      <video
        ref={ref}
        aria-hidden="true"
        muted
        playsInline
        loop
        preload="none"
        className="pointer-events-none absolute inset-0 size-full object-contain object-top opacity-0"
        onPlaying={(event) => {
          event.currentTarget.style.opacity = "1";
          setPlaying(true);
        }}
        onPause={() => setPlaying(false)}
      />
      {enabled && (
        <button
          type="button"
          className="no-print absolute top-4 left-4 z-10 flex min-h-11 w-24 cursor-pointer items-center gap-2 rounded-full border border-white/40 bg-[#050e1d]/85 px-4 text-xs font-bold text-white hover:bg-[#050e1d] motion-reduce:hidden md:top-auto md:right-6 md:bottom-6 md:left-auto"
          onClick={() => toggle.current?.()}
        >
          {playing ? <Pause size={15} fill="currentColor" aria-hidden="true" /> : <Play size={15} fill="currentColor" aria-hidden="true" />}
          <span>{playing ? "Pause" : "Play"} <span className="sr-only">film</span></span>
        </button>
      )}
    </>
  );
}
