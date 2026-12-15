import Link from "next/link";
import { ArrowUpRight } from "lucide-react";
import { CourtKit } from "@/components/HomeEntryCards";

export default function NotFound() {
  return (
    <div className="bg-[#1344cc] text-white [--accent:white]">
      <CourtKit />
      <div className="mx-auto grid min-h-[60vh] max-w-[77.5rem] items-center px-5 py-12 sm:grid-cols-2">
        <svg viewBox="0 0 330 198" fill="none" aria-hidden className="mx-auto w-full max-w-lg sm:order-last">
          <path d="M-30 182 217 61l136 39-245 119zM56 153l134 31M29 180l276-94" stroke="white" strokeWidth="2" opacity=".55" />
          <path d="M4 17Q55 55 85 150Q143 30 236 44" stroke="#fff" strokeWidth="3" strokeLinecap="round" strokeDasharray="3 10" />
          <ellipse cx="86" cy="153" rx="37" ry="7" fill="#07152d" opacity=".35" />
          <use href="#ball" transform="translate(88 130) scale(1.5)" />
          <use href="#ball" transform="translate(249 57) rotate(27) scale(3.5)" />
        </svg>
        <div>
          <p className="font-display text-5xl font-extrabold md:text-7xl">
            404<br /><span className="text-[var(--volt)]">Out of court.</span>
          </p>
          <h1 className="my-5 text-xl font-semibold">We couldn’t find that page.</h1>
          <div className="flex flex-wrap items-center gap-2 font-semibold">
            <Link className="inline-flex items-center gap-2 rounded-full bg-[var(--volt)] px-5 py-3 text-[#0a1628]" href="/">
              Back to home <ArrowUpRight size={18} aria-hidden />
            </Link>
            <Link className="p-3 underline underline-offset-4" href="/rackets">Browse rackets</Link>
          </div>
        </div>
      </div>
    </div>
  );
}
