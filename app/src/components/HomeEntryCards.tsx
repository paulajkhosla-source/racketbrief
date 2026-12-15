import Link from "next/link";
import { ArrowUpRight } from "lucide-react";

const paths = [
  { href: "/find/first", title: "Buying my first racket", colour: "#b9dcff" },
  { href: "/find/upgrade", title: "Ready to upgrade", colour: "#d5fb67" },
  { href: "/find/like", title: "Like my racket", colour: "#ffc9aa" },
  { href: "/upgrade", title: "Upgrade check", colour: "#d4c8ff" },
];

// These illustrations are wayfinding signs. No particular brand or model is depicted.
export function CourtKit() {
  return (
    <svg width="0" height="0" aria-hidden="true" className="absolute">
      <defs>
        <pattern id="holes" width="8" height="8" patternUnits="userSpaceOnUse">
          <circle cx="4" cy="4.6" r="2.1" fill="#ffffff" opacity=".4" />
          <circle cx="4" cy="4" r="2.1" fill="#06152b" />
        </pattern>
        <g id="bat" stroke="#08162d" strokeLinejoin="round">
          <rect x="-6" y="-2" width="12" height="48" rx="3" fill="white" strokeWidth="2.5" />
          <path d="M-6 17l12 4m-12 2 12 4m-12 2 12 4m-12 2 12 4" />
          <rect x="-8" y="41" width="16" height="6" rx="2" fill="#0a1933" />
          <path d="M0-61C-25-61-35-40-29-20Q-26-9-13 3L-7 14H7L13 3Q26-9 29-20C35-40 25-61 0-61Z" fill="#07152d" strokeWidth="4" />
          <path d="M0-61C-25-61-35-40-29-20Q-26-9-13 3L-7 14H7L13 3Q26-9 29-20C35-40 25-61 0-61Z" transform="translate(-3 -2)" fill="currentColor" strokeWidth="2.4" />
          <g transform="translate(-3 -2)" stroke="none">
            <circle cy="-29" r="27" fill="#152f54" />
            <path d="M-26-36Q-12-21 11-5L20-11Q-10-30-21-46Z" fill="currentColor" />
            <circle cy="-29" r="24" fill="url(#holes)" />
            <path d="M-19-49A26 26 0 0 1 9-54" stroke="white" strokeWidth="2" fill="none" />
            <path d="M-9 0Q0 2 9 0L0 10Z" fill="#0a1933" />
          </g>
        </g>
        <radialGradient id="felt" cx=".3" cy=".18" r=".77">
          <stop stopColor="#f9ff97" /><stop offset=".6" stopColor="#d5ff29" /><stop offset="1" stopColor="#a0c818" />
        </radialGradient>
        <g id="ball">
          <circle r="15" fill="url(#felt)" stroke="#091932" strokeWidth="1.8" />
          <path d="M-14-3Q-1-2-4-14M14 1Q1 0 3 14" fill="none" stroke="white" strokeWidth="2.4" />
        </g>
      </defs>
    </svg>
  );
}

export function Illustration({ index }: { index: number }) {
  return (
    <svg viewBox="0 0 200 128" fill="none" aria-hidden="true"
      className="mx-auto w-[95%] max-w-48 motion-safe:transition-transform motion-safe:group-hover:scale-105">
      {index === 0 && (
        <>
          <ellipse cx="91" cy="113" rx="57" ry="5" fill="#164392" opacity=".17" />
          <use href="#bat" transform="translate(95 74) rotate(34)" color="#baff3c" />
          <use href="#ball" transform="translate(133 96) rotate(-25)" />
          <path d="M43 30h14m-7-7v14m-16 8h8m-4-4v8" stroke="#0c2850" strokeWidth="3" strokeLinecap="round" />
        </>
      )}
      {index === 1 && (
        <g transform="translate(106 57) rotate(43)">
          <path d="M-24 0L-15 84L-3 49L5 67L23-2Z" fill="#15376c" />
          <path d="M-13-2L-8 58L2 24L6 46L16-1Z" fill="#5993f9" />
          <path d="M-32 23V-9L0-42L32-9V11M30 26v9m-57 3v21m43-7v12" stroke="#10264a" strokeWidth="3.5" strokeLinecap="round" strokeLinejoin="round" />
          <use href="#ball" transform="rotate(-70) scale(1.55)" />
        </g>
      )}
      {index === 2 && (
        <>
          <ellipse cx="94" cy="113" rx="48" ry="4" fill="#822715" opacity=".18" />
          <use href="#bat" transform="translate(89 71) rotate(-26)" color="#ff784c" />
          <g transform="translate(116 48) rotate(16)" stroke="#111b32" strokeWidth="2.5">
            <path d="M0-12C17-37 50-9 0 25C-50-9-17-37 0-12Z" fill="#0b1832" />
            <path d="M-3-16C14-41 47-13-3 21C-53-13-20-41-3-16Z" fill="#ff604e" />
            <path d="M-21-11q0-7 7-7" stroke="white" strokeLinecap="round" fill="none" />
          </g>
        </>
      )}
      {index === 3 && (
        <>
          <ellipse cx="98" cy="115" rx="62" ry="5" fill="#4a1c91" opacity=".15" />
          <use href="#bat" transform="translate(64 70) rotate(-19) scale(.83)" color="#fafafa" />
          <use href="#bat" transform="translate(130 70) rotate(19) scale(.83)" color="#91abff" />
          <path d="M84 40h27l-8-8m8 22H84l8 8" stroke="#142448" strokeWidth="3.5" strokeLinecap="round" strokeLinejoin="round" />
        </>
      )}
    </svg>
  );
}

export function HomeEntryCards() {
  return (
    <div className="grid grid-cols-2 gap-3 md:grid-cols-4 lg:gap-5">
      <CourtKit />
      {paths.map(({ href, title, colour }, index) => (
        <Link key={href} href={href} prefetch={false}
          data-testid={href === "/upgrade" ? "home-upgrade-link" : undefined}
          style={{ background: colour }}
          className="group relative isolate flex flex-col justify-between overflow-hidden rounded-[1.15rem] pt-2 text-[#08162d] sm:pt-4 lg:rounded-[1.4rem]">
          <span aria-hidden="true" className="absolute -top-12 left-1/4 -z-10 h-36 w-[140%] -rotate-[24deg] border-b-2 border-l-2 border-white/45" />
          <Illustration index={index} />
          <span className="flex flex-1 items-end justify-between gap-1 p-3 pt-2 sm:p-5 md:p-3 lg:px-5 lg:pt-2 lg:pb-5">
            <span className="max-w-[10.5ch] font-display text-[clamp(1rem,4.5vw,1.375rem)] leading-[1.03] font-extrabold tracking-[-.035em] md:text-xl lg:text-[1.7rem]">{title}</span>
            <span className="grid size-7 shrink-0 place-items-center rounded-full bg-white/75 transition-colors group-hover:bg-[#091932] group-hover:text-white lg:size-10">
              <ArrowUpRight className="size-4 lg:size-5" aria-hidden="true" />
            </span>
          </span>
        </Link>
      ))}
    </div>
  );
}
