import Link from "next/link";
import { preload } from "react-dom";
import { ArrowDown, ArrowUpRight } from "lucide-react";
import { FilmPlayback } from "./FilmPlayback";
import { portraitFilm, wideFilm, wideQuery } from "./filmSources";

import styles from "./FilmHero.module.css";

function FilmPoster() {
  // React doesn't auto-preload <picture>. Hint only the matching AVIF crop
  // so browsers never fetch both formats or both orientations for first paint.
  const hint = { as: "image", type: "image/avif", fetchPriority: "high" } as const;
  preload(`${portraitFilm}.avif`, { ...hint, media: `not all and ${wideQuery}` });
  preload(`${wideFilm}.avif`, { ...hint, media: wideQuery });
  return (
    <picture className="absolute inset-0">
      <source media={wideQuery} type="image/avif" srcSet={`${wideFilm}.avif`} width={1280} height={720} />
      <source media={wideQuery} type="image/webp" srcSet={`${wideFilm}.webp`} width={1280} height={720} />
      <source type="image/avif" srcSet={`${portraitFilm}.avif`} />
      <img
        src={`${portraitFilm}.webp`}
        width={640}
        height={800}
        alt=""
        fetchPriority="high"
        loading="eager"
        className="block h-full w-full object-contain object-top"
      />
    </picture>
  );
}

// This page is static. Both switches are evaluated at build time only.
export function FilmHero({ count }: { count: number }) {
  const posterOnly = process.env.FILM_POSTER_ONLY === "true";
  const mobileAutoplay = process.env.FILM_MOBILE_AUTOPLAY !== "false";

  return (
    <section
      data-testid="film-hero"
      aria-labelledby="film-heading"
      className={`rb-film ${styles.hero}`}
    >
      <div className={styles.frame}>
        <div className={styles.media}>
          <FilmPoster />
          {!posterOnly && <FilmPlayback mobileAutoplay={mobileAutoplay} />}
        </div>
        <div className={styles.copy}>
          <p className="mb-2.5 flex items-center gap-2.5 text-[.6875rem] font-bold uppercase tracking-[.17em] md:mb-6 md:gap-3 md:text-xs">
            <span aria-hidden="true" className="h-0.5 w-7 bg-[var(--volt)] md:w-9" />
            Welcome to RacketBrief
          </p>
          <h1 id="film-heading">
            Find your<br />
            <span className="text-[var(--volt)]">padel racket.</span>
          </h1>
          <div className={styles.actions}>
            {/* eslint-disable-next-line @next/next/no-html-link-for-pages -- Native same-page anchor works before hydration. */}
            <a href="/#find-options" className={styles.primary}>
              Find my racket <ArrowDown size={18} aria-hidden="true" />
            </a>
            <Link href="/rackets" prefetch={false} className="hover:underline">
              <span>Browse <span className="hidden min-[375px]:inline">{count} </span>rackets</span>
              <ArrowUpRight size={16} aria-hidden="true" />
            </Link>
          </div>
        </div>
      </div>
    </section>
  );
}
