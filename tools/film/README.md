# Homepage loop

## Floodlights welcome, v2

The home page uses the five-second `welcome-{p,w}-v2` files in
`app/public/films/`. Each crop has an AVIF poster with a WebP fallback,
an AV1 WebM and a silent H.264 MP4. The portrait crop is 640 × 800 and
the wide crop is 1280 × 720. The player and poster share the 48rem
breakpoint in `app/src/components/filmSources.ts`.

The animation sources and masters live in the separate local `motion/`
workspace. On that machine, see `motion/hero5/STORYBOARD.md` and run
`node hero5/verify5.mjs ../app/public/films` from `motion/` with its
masters present. To check selection, poster paint, reduced motion and
playback in the app, run `npm run test:e2e -- e2e/motion.spec.ts` from `app/`.

## Earlier light v1 render

The Python tools here target the original `light-{p,w}-v1` files.

Copy RacketBrief’s original silent recording `r5-shapes-and-how-we-rank.mp4`
from `tiktoks/assets/` to the ignored `tools/film/src/` directory. Its SHA-256 is
`4e6d8cd6d7d700278b515aa299da7402d6ebc485238576a8485f9370937dbc92`.
Only the teardrop diagram in frame zero enters the film. The render crops
out the card, extracts the contour and face, then adds depth, a moving
light, grip, court and orbiting ball. All motion is periodic over 144 frames.
Frame 144 would duplicate frame zero, so it is excluded.

Use Python 3.13.5, NumPy 2.5.5, opencv-python-headless 5.1.0.95 and
FFmpeg/ffprobe 7.1.6 with libvpx, libx264, libaom and libwebp. From the root run

```sh
python3 tools/film/render.py
python3 tools/film/qa.py
```

The render writes eight files under `app/public/films/`. Intermediates,
contact sheets and stream reports stay in `screenshots-review/stage3/film/`.
QA checks dimensions, decimal byte limits, a single video stream, frame
counts, frame rates, first-frame poster similarity and the loop boundary.
Review the contact sheets and playback in both crops after encoding.

## Playback settings

The home page reads two environment variables at build time. By default
eligible phones and desktop browsers play the silent loop. Set
`FILM_MOBILE_AUTOPLAY=false` to require a tap below 48rem or
`FILM_POSTER_ONLY=true` to omit playback everywhere. Rebuild to change these
settings. The latter takes precedence.
