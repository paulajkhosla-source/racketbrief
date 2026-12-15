import {
  ArrowUpRight, BicepsFlexed, CalendarDays, CircleDashed, CircleHelp,
  Crosshair, Feather, HeartPulse, Infinity as InfinityIcon, MoveUpRight,
  Scale, ShieldCheck, Sparkles, Target, Trophy, Weight, Zap,
} from "lucide-react";

const symbols = {
  weight: [Feather, Scale, Weight, CircleHelp],
  arm: [BicepsFlexed, HeartPulse, ShieldCheck],
  frustration: [MoveUpRight, Zap, Weight, Crosshair, HeartPulse, ArrowUpRight],
  spin: [CircleDashed, Scale],
  level: [Sparkles, Target, Trophy],
  frequency: [CalendarDays, CalendarDays, CalendarDays],
};

// Match the outlined artwork on the four entry cards. These are navigational
// cues, never substitutes for product photography or published specifications.
export function QuizArt({ step, index }: {
  step: keyof typeof symbols | "budget" | "side";
  index: number;
}) {
  if (step === "side") {
    return (
      <svg viewBox="0 0 140 95" fill="none" aria-hidden="true">
        <g stroke="#07162c" strokeWidth="2.5" strokeLinejoin="round">
          <path d="M7 84 25 16h90l18 68v5H7z" fill="#07162c" />
          <path d="M7 84 25 16h90l18 68z" fill="#1941bc" />
          <path d="M10 81 26 18h88l16 63z" fill="#356bfe" stroke="none" />
          <path d="M21 32h98M12 69h116M70 29v44" stroke="white" strokeWidth="2" />
          <path d="M14 47h112v-8H14z" fill="#07162c" />
          <path d="M13 40h114" stroke="white" strokeWidth="2" />
          {[41, 99].map((x, i) => (index === i || index === 2) && (
            <g key={x} transform={`translate(${x} 52)`}>
              <ellipse cy="16" rx="11" ry="3" fill="#07162c" opacity=".5" stroke="none" />
              <path d="M0 15C-4 9-15 0-15-8a15 15 0 0 1 30 0C15 0 4 9 0 15Z" fill="#caff31" />
              <circle cy="-8" r="6" fill="white" />
            </g>
          ))}
        </g>
      </svg>
    );
  }
  if (step === "budget" && index !== 3) {
    return (
      <svg viewBox="0 0 140 95" fill="none" aria-hidden="true">
        <ellipse cx="70" cy="82" rx="45" ry="5" fill="#08162d" opacity=".2" />
        <g stroke="#08162d" strokeWidth="2.5" strokeLinejoin="round">
          {Array.from({ length: index + 1 }, (_, i) => (
            <g key={i} transform={`translate(${index ? 87 : 70} ${72 - i * 14})`}>
              <rect x="-24" y="-13" width="48" height="20" rx="9" fill="#ff8c35" />
              <ellipse cy="-9" rx="24" ry="7" fill="#ffd443" />
              <path d="M0 0v5m8-6v5m8-6v5" strokeWidth="1.6" />
            </g>
          ))}
          <g transform={`translate(${index ? 55 : 70} ${index ? 54 : 46}) rotate(-15)`}>
            <circle r="27" cx="3" cy="2" fill="#08162d" />
            <circle r="27" fill="#ffcf2d" />
            <circle r="21" fill="#ffe678" strokeWidth="1.4" />
            <path d="M8 -8C8 -17-8 -16-7-7L-5 6Q-4 10-9 12H9M-10 0H4" strokeWidth="4" strokeLinecap="round" />
            <path d="M-24 0A24 24 0 0 1 -4-24" stroke="white" strokeLinecap="round" />
          </g>
          <path d="M105 9v12m-6-6h12m-85 7v8m-4-4h8" strokeLinecap="round" />
        </g>
      </svg>
    );
  }
  const Icon = step === "budget" ? InfinityIcon : symbols[step][index];
  return (
    <svg viewBox="0 0 140 95" aria-hidden="true">
      <ellipse cx="70" cy="82" rx="41" ry="4" fill="#08162d" opacity=".18" />
      <g transform="rotate(-9 70 46)">
        <circle cx="72" cy="47" r="32" fill="#08162d" />
        <circle cx="69" cy="44" r="32" fill="white" stroke="#08162d" strokeWidth="3" />
        <Icon x="47" y="22" size={44} color="#08162d" />
      </g>
      {Array.from({ length: step === "frequency" ? index + 1 : 1 }, (_, i) => (
        <g key={i} transform={`translate(${94 - i * 24} 67)`}>
          <circle r="13" fill="#ccff33" stroke="#08162d" strokeWidth="2" />
          <path d="M-12-2Q-1-2-4-12M12 1Q1 0 3 12" stroke="white" strokeWidth="2.5" fill="none" />
        </g>
      ))}
    </svg>
  );
}
