import type { Profile } from "@engine/engine";

const choices = [
  { value: "any", label: "Show women's models" },
  { value: "women", label: "Women's only" },
  { value: "junior", label: "Junior" },
] as const;

export function FinderAudience({ profile, onChange }: {
  profile: Profile;
  onChange: (next: Profile) => void;
}) {
  return (
    <div role="group" aria-label="Racket range" className="flex flex-wrap gap-1">
      {choices.map(({ value, label }) => {
        const active = profile.audience === value;
        return (
          <button
            key={value}
            type="button"
            aria-pressed={active}
            onClick={() => onChange({ ...profile, audience: active ? undefined : value })}
            className="min-h-10 cursor-pointer rounded-full border border-[var(--border-strong)] px-2 text-xs font-semibold hover:border-[var(--ink)] aria-pressed:bg-[var(--ink)] aria-pressed:text-[var(--bg)] sm:px-3"
          >
            {label}
          </button>
        );
      })}
    </div>
  );
}
