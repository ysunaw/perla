"use client";

import React, { useId } from "react";

interface PerlaLogoProps {
  className?: string;
  size?: number;
}

/**
 * Jewel-toned abstracted minimalist oyster shell emblem:
 * Sculptural scalloped oyster silhouette in rich iris-to-orchid gradient
 * with an iridescent nacre hollow and gleaming cradled pearl.
 */
export function PerlaLogo({ className = "", size = 38 }: PerlaLogoProps) {
  const uid = useId().replace(/:/g, "");
  const shellId = `abs-shell-${uid}`;
  const nacreId = `abs-nacre-${uid}`;
  const pearlId = `abs-pearl-${uid}`;

  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 64 64"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className={className}
      aria-label="PERLA abstracted oyster shell emblem"
    >
      <defs>
        <linearGradient
          id={shellId}
          x1="8"
          y1="8"
          x2="56"
          y2="56"
          gradientUnits="userSpaceOnUse"
        >
          <stop offset="0%" style={{ stopColor: "var(--perla-logo-a, #7652FF)" }} />
          <stop offset="52%" style={{ stopColor: "var(--perla-logo-b, #B06BF7)" }} />
          <stop offset="100%" style={{ stopColor: "var(--perla-logo-c, #F272B4)" }} />
        </linearGradient>
        <linearGradient
          id={nacreId}
          x1="16"
          y1="16"
          x2="48"
          y2="50"
          gradientUnits="userSpaceOnUse"
        >
          <stop offset="0%" stopColor="#FFFFFF" stopOpacity="0.92" />
          <stop offset="55%" stopColor="#F8E7FF" stopOpacity="0.78" />
          <stop offset="100%" stopColor="#D4F0FF" stopOpacity="0.72" />
        </linearGradient>
        <radialGradient id={pearlId} cx="34%" cy="28%" r="72%">
          <stop offset="0%" stopColor="#FFFFFF" />
          <stop offset="45%" stopColor="#FFF0F8" />
          <stop offset="80%" stopColor="#E4D2FF" />
          <stop offset="100%" stopColor="#BFE7FF" />
        </radialGradient>
      </defs>

      {/* Organic scalloped oyster shell silhouette */}
      <path
        d="M32 56C25.5 56 21.8 52.8 18.8 47.4C14.2 44.5 9.2 38.6 8.6 30.8C8 22.8 12.6 16.4 18.4 13.8C21.8 9.2 26.8 7.5 32 7.5C37.2 7.5 42.2 9.2 45.6 13.8C51.4 16.4 56 22.8 55.4 30.8C54.8 38.6 49.8 44.5 45.2 47.4C42.2 52.8 38.5 56 32 56Z"
        fill={`url(#${shellId})`}
        stroke="#24113B"
        strokeWidth="2"
        strokeLinejoin="round"
      />

      {/* Inner iridescent nacre cavity */}
      <path
        d="M32 50C24.5 50 16.5 42.2 16 32.2C15.5 23.6 22.6 16.6 32 16.6C41.4 16.6 48.5 23.6 48 32.2C47.5 42.2 39.5 50 32 50Z"
        fill={`url(#${nacreId})`}
      />

      {/* Abstract minimalist radiating ribs */}
      <path
        d="M32 49V18"
        stroke="#6D4AFF"
        strokeWidth="1.2"
        strokeLinecap="round"
        opacity="0.28"
      />
      <path
        d="M29.5 48C24.5 41.2 21.3 31.8 22 20.8"
        stroke="#6D4AFF"
        strokeWidth="1.2"
        strokeLinecap="round"
        opacity="0.24"
      />
      <path
        d="M34.5 48C39.5 41.2 42.7 31.8 42 20.8"
        stroke="#E45A9D"
        strokeWidth="1.2"
        strokeLinecap="round"
        opacity="0.24"
      />

      {/* Gleaming cradled pearl */}
      <circle
        cx="32"
        cy="36.2"
        r="8.2"
        fill={`url(#${pearlId})`}
        stroke="#24113B"
        strokeWidth="1.75"
      />
      <circle cx="29.2" cy="33.5" r="2.2" fill="#FFFFFF" />
    </svg>
  );
}
