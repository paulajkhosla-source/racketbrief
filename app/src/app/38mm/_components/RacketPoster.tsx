import React from "react";
import { HANDLE_PATH, HEAD_PATHS, HOLES } from "../_lib/shapes";

/** Static, server-rendered stand-in for the 3D model: a layered SVG of the unbranded teardrop. */
export function RacketPoster({ className }: { className?: string }) {
  const layers = Array.from({ length: 12 }, (_, i) => 12 - i);
  return (
    <svg viewBox="-40 -10 480 1010" className={className} role="presentation" focusable="false">
      <defs>
        <path id="r38-head" d={HEAD_PATHS.teardrop} />
        <path id="r38-handle" d={HANDLE_PATH} />
        <clipPath id="r38-face">
          <path d={HEAD_PATHS.teardrop} transform="translate(200 315) scale(0.89) translate(-200 -315)" />
        </clipPath>
        <pattern id="r38-weave" width="8" height="8" patternUnits="userSpaceOnUse" patternTransform="rotate(45)">
          <rect width="8" height="8" fill="#24282F" />
          <rect width="4" height="8" fill="#FFFFFF" opacity="0.045" />
        </pattern>
      </defs>
      {layers.map((n) => (
        <g key={n} transform={`translate(${n * 2.4} ${n * 1.4})`} fill={n % 2 ? "#2A2E35" : "#343942"}>
          <use href="#r38-head" />
          <use href="#r38-handle" />
        </g>
      ))}
      <use href="#r38-head" fill="#454B56" stroke="#FF4D00" strokeWidth="3" />
      <path d={HEAD_PATHS.teardrop} transform="translate(200 315) scale(0.89) translate(-200 -315)" fill="url(#r38-weave)" />
      <g clipPath="url(#r38-face)" fill="#0B0C0E">
        {HOLES.map(([x, y]) => (
          <circle key={`${x}-${y}`} cx={x} cy={y} r="7.5" />
        ))}
      </g>
      <use href="#r38-handle" fill="#121317" />
      <g stroke="#FF4D00" strokeWidth="3" opacity="0.85">
        {Array.from({ length: 14 }, (_, i) => 652 + i * 20).map((y) => (
          <line key={y} x1="168" y1={y} x2="232" y2={y + 16} />
        ))}
      </g>
    </svg>
  );
}
