import Link from "next/link";
import { ArrowDown, ArrowUpRight } from "lucide-react";
import { FilmPlayback } from "./FilmPlayback";

const wide = "(min-width: 48rem)";

function FilmPoster() {
  return (
    <picture className="absolute inset-0">
      <source media={wide} type="image/avif" srcSet="/films/light-w-v1.avif" width={1280} height={720} />
      <source media={wide} type="image/webp" srcSet="/films/light-w-v1.webp" width={1280} height={720} />
      <source type="image/avif" srcSet="/films/light-p-v1.avif" />
      <img
        src="/films/light-p-v1.webp"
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
      className="rb-film mx-auto max-w-[39rem] sm:px-6 sm:pt-6 md:max-w-6xl"
    >
      <div className="relative isolate grid w-full items-end overflow-hidden bg-[#050e1d] text-white sm:rounded-[2rem] md:items-center">
        {/* Keep both media boxes identical even when enlarged text needs more height. */}
        <div className="relative col-start-1 row-start-1 aspect-4/5 w-full self-start md:aspect-video">
          <FilmPoster />
          {!posterOnly && <FilmPlayback wideQuery={wide} mobileAutoplay={mobileAutoplay} />}
        </div>
        <div className="relative col-start-1 row-start-1 w-full px-[6%] mt-[64%] pb-6 sm:pb-10 md:mt-0 md:w-[59%] md:py-9">
          <p className="mb-5 hidden items-center gap-2.5 text-[11px] font-bold uppercase tracking-[0.16em] text-white md:flex lg:mb-7">
            <span className="size-2 rounded-full bg-[var(--volt)]" aria-hidden="true" />
            Independent UK padel guide
          </p>
          <h1 id="film-heading" className="font-display text-[clamp(2rem,10.5vw,4.5rem)] leading-[0.96] font-extrabold tracking-[-0.045em] md:text-[clamp(2.5rem,5.8vw,4.25rem)]">
            Find the right <br />
            padel racket in <br />
            <span className="text-[var(--volt)]">plain English.</span>
          </h1>
          <p className="mt-3 max-w-sm text-sm leading-snug text-slate-200 sm:mt-5 sm:text-base lg:text-lg">
            What to buy in the UK, why it fits, and what you give up.
          </p>
          <div className="mt-4 flex flex-wrap items-center gap-x-2 gap-y-2 min-[350px]:gap-x-4 text-sm sm:mt-7 lg:gap-x-6 lg:text-base">
            <a
              href="/#find-options"
              className="inline-flex min-h-11 items-center gap-2 rounded-full bg-[var(--volt)] px-3 py-3 font-bold min-[350px]:px-4 text-[var(--volt-ink)] transition hover:bg-[var(--volt-hover)] lg:px-6 sm:py-4"
            >
              Find my racket <ArrowDown className="size-4" aria-hidden="true" />
            </a>
            <Link href="/rackets" prefetch={false} className="inline-flex min-h-11 items-center gap-1 font-semibold hover:underline">
              Browse <span className="hidden min-[380px]:inline">{count}</span> rackets
              <ArrowUpRight className="hidden size-4 min-[350px]:inline" aria-hidden="true" />
            </Link>
          </div>
        </div>
      </div>
    </section>
  );
}
