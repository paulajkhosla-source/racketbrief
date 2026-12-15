"use client";

import { useEffect, useRef, useState } from "react";
import { Pause, Play } from "lucide-react";
import { portraitFilm, wideFilm, wideQuery } from "./filmSources";

type Connection = EventTarget & { saveData?: boolean; effectiveType?: string };
type Props = { mobileAutoplay: boolean };

export function FilmPlayback({ mobileAutoplay }: Props) {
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
    if (!window.IntersectionObserver) return;

    const fallback = video.canPlayType('video/mp4; codecs="avc1.64001f"') ? "mp4" : null;
    let format: "webm" | "mp4" | null = null;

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
      format = format === "webm" ? fallback : null;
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
        video.src = `${wide.matches ? wideFilm : portraitFilm}.${format}`;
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
      // AV1 Main, 8-bit. The phone and wide encodes use levels 3.0 and 3.1.
      const av1 = wide.matches ? "av01.0.05M.08" : "av01.0.04M.08";
      format = video.canPlayType(`video/webm; codecs="${av1}"`) ? "webm" : fallback;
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
    // The poster spans the full composition. The video is clipped to the
    // action, which would skew the 50% visibility threshold on each crop.
    observer.observe(poster);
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
  }, [mobileAutoplay]);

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
          className="no-print absolute top-4 left-4 z-10 flex min-h-11 w-11 cursor-pointer items-center justify-center gap-2 rounded-full border border-white/40 bg-[#050e1d]/85 text-xs font-bold text-white hover:bg-[#050e1d] motion-reduce:hidden md:top-auto md:right-6 md:bottom-6 md:left-auto md:w-24"
          onClick={() => toggle.current?.()}
        >
          {playing ? <Pause size={15} fill="currentColor" aria-hidden="true" /> : <Play size={15} fill="currentColor" aria-hidden="true" />}
          <span className="sr-only md:not-sr-only md:min-w-9 md:text-left">
            {playing ? "Pause" : "Play"} <span className="sr-only">film</span>
          </span>
        </button>
      )}
    </>
  );
}
