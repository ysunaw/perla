"use client";

import React from "react";

interface StickerProps {
  className?: string;
  size?: number;
}

/**
 * Cute early-2000s puffy die-cut glossy star sticker with white vinyl border
 * and subtle specular sheen.
 */
export function Y2KStarSticker({ className = "", size = 28 }: StickerProps) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 40 40"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className={`pointer-events-none select-none drop-shadow-[0_2px_4px_rgba(38,22,62,0.18)] ${className}`}
      aria-hidden="true"
    >
      {/* Die-cut white vinyl sticker halo */}
      <path
        d="M20 3.5L24.5 13.6L35.5 14.9L27.2 22.3L29.5 33.2L20 27.6L10.5 33.2L12.8 22.3L4.5 14.9L15.5 13.6L20 3.5Z"
        fill="#FFFDF9"
        stroke="#FFFDF9"
        strokeWidth="4.2"
        strokeLinejoin="round"
      />
      {/* Puffy butter-iridescent fill */}
      <path
        d="M20 5.4L24 14.3L33.7 15.5L26.4 22L28.4 31.6L20 26.6L11.6 31.6L13.6 22L6.3 15.5L16 14.3L20 5.4Z"
        fill="url(#y2k-star-grad)"
        stroke="#26163E"
        strokeWidth="1.5"
        strokeLinejoin="round"
      />
      {/* Glossy Y2K specular bubble highlight */}
      <ellipse
        cx="17.8"
        cy="14.5"
        rx="2.6"
        ry="1.3"
        transform="rotate(-22 17.8 14.5)"
        fill="#FFFFFF"
        fillOpacity="0.88"
      />
      {/* Cute tiny kawaii eyes */}
      <circle cx="17.4" cy="20" r="1.1" fill="#26163E" />
      <circle cx="22.6" cy="20" r="1.1" fill="#26163E" />
      <path
        d="M19 21.6C19.6 22.3 20.4 22.3 21 21.6"
        stroke="#26163E"
        strokeWidth="1.1"
        strokeLinecap="round"
      />
      <defs>
        <linearGradient id="y2k-star-grad" x1="8" y1="6" x2="32" y2="33" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#FFF5B8" />
          <stop offset="55%" stopColor="#FFD97D" />
          <stop offset="100%" stopColor="#FFB8D4" />
        </linearGradient>
      </defs>
    </svg>
  );
}

/**
 * Glossy Y2K 4-point holographic twin sparkle sticker.
 */
export function Y2KSparkleSticker({ className = "", size = 26 }: StickerProps) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 36 36"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className={`pointer-events-none select-none drop-shadow-[0_2px_4px_rgba(38,22,62,0.16)] ${className}`}
      aria-hidden="true"
    >
      <path
        d="M16 4C16.8 11.4 18.6 13.2 26 14C18.6 14.8 16.8 16.6 16 24C15.2 16.6 13.4 14.8 6 14C13.4 13.2 15.2 11.4 16 4Z"
        fill="#FFFDF9"
        stroke="#FFFDF9"
        strokeWidth="4"
        strokeLinejoin="round"
      />
      <path
        d="M16 5.5C16.7 11.8 18.2 13.3 24.5 14C18.2 14.7 16.7 16.2 16 22.5C15.3 16.2 13.8 14.7 7.5 14C13.8 13.3 15.3 11.8 16 5.5Z"
        fill="url(#y2k-sparkle-grad)"
        stroke="#26163E"
        strokeWidth="1.4"
        strokeLinejoin="round"
      />
      <path
        d="M27.5 21C27.9 24.2 28.8 25.1 32 25.5C28.8 25.9 27.9 26.8 27.5 30C27.1 26.8 26.2 25.9 23 25.5C26.2 25.1 27.1 24.2 27.5 21Z"
        fill="#FFF3B8"
        stroke="#26163E"
        strokeWidth="1.2"
        strokeLinejoin="round"
      />
      <defs>
        <linearGradient id="y2k-sparkle-grad" x1="8" y1="6" x2="25" y2="23" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#D6ECFF" />
          <stop offset="50%" stopColor="#E4C8FF" />
          <stop offset="100%" stopColor="#FFC8E4" />
        </linearGradient>
      </defs>
    </svg>
  );
}

/**
 * Cute puffy pastel Y2K heart / flower vinyl sticker.
 */
export function Y2KHeartSticker({ className = "", size = 24 }: StickerProps) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 36 36"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className={`pointer-events-none select-none drop-shadow-[0_2px_4px_rgba(38,22,62,0.16)] ${className}`}
      aria-hidden="true"
    >
      <path
        d="M18 30.5C18 30.5 6.5 23.2 6.5 14.3C6.5 10.2 9.7 7.2 13.4 7.2C15.7 7.2 17.2 8.4 18 9.8C18.8 8.4 20.3 7.2 22.6 7.2C26.3 7.2 29.5 10.2 29.5 14.3C29.5 23.2 18 30.5 18 30.5Z"
        fill="#FFFDF9"
        stroke="#FFFDF9"
        strokeWidth="4"
        strokeLinejoin="round"
      />
      <path
        d="M18 29.2C18 29.2 7.6 22.4 7.6 14.4C7.6 10.8 10.4 8.2 13.6 8.2C15.7 8.2 17.2 9.4 18 10.9C18.8 9.4 20.3 8.2 22.4 8.2C25.6 8.2 28.4 10.8 28.4 14.4C28.4 22.4 18 29.2 18 29.2Z"
        fill="url(#y2k-heart-grad)"
        stroke="#26163E"
        strokeWidth="1.5"
        strokeLinejoin="round"
      />
      <ellipse
        cx="13.2"
        cy="12.8"
        rx="2.3"
        ry="1.2"
        transform="rotate(-30 13.2 12.8)"
        fill="#FFFFFF"
        fillOpacity="0.86"
      />
      <defs>
        <linearGradient id="y2k-heart-grad" x1="8" y1="8" x2="28" y2="29" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#FFC2E0" />
          <stop offset="55%" stopColor="#F586BA" />
          <stop offset="100%" stopColor="#C9A2FF" />
        </linearGradient>
      </defs>
    </svg>
  );
}

/**
 * Subtle retro passport / airmail circular postmark stamp.
 */
export function RetroPostmarkStamp({
  label = "PERLA POST",
  sub = "JOURNAL",
  className = "",
}: {
  label?: string;
  sub?: string;
  className?: string;
}) {
  return (
    <div
      aria-hidden="true"
      className={`pointer-events-none inline-flex h-14 w-14 select-none flex-col items-center justify-center rounded-full border-[1.5px] border-dashed border-lavender/45 bg-paper-cream/70 text-center font-mono text-[7.5px] font-bold uppercase tracking-[0.12em] text-lavender-700/75 shadow-inner ${className}`}
    >
      <span className="leading-none">{label.split(" ")[0]}</span>
      <span className="my-0.5 h-px w-8 bg-lavender/35" />
      <span className="text-[7px] leading-none opacity-85">{sub}</span>
    </div>
  );
}
