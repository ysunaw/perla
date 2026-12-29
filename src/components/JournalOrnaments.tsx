"use client";

import React from "react";

/**
 * Hand-drawn ink underline SVG matching the Home Page folder cards.
 */
export function HandDrawnUnderline({
  color,
  delayMs = 0,
  className = "mt-1 h-[6px] w-full max-w-[200px]",
}: {
  color: string;
  delayMs?: number;
  className?: string;
}) {
  return (
    <svg
      viewBox="0 0 180 8"
      fill="none"
      preserveAspectRatio="none"
      className={className}
      aria-hidden="true"
    >
      <path
        d="M1.5 5.2C32 2.2 66 6.4 102 3.8C132 1.8 158 5.4 178.5 3.6"
        stroke={color}
        strokeOpacity="0.7"
        strokeWidth="1.65"
        strokeLinecap="round"
        className="perla-ink-draw"
        style={delayMs ? { animationDelay: `${delayMs}ms` } : undefined}
      />
    </svg>
  );
}

/**
 * Flat 2D die-cut paper sticker doodle for stationery corners.
 */
export function StationeryDoodle({
  variant = 0,
  fill = "#FFF1B8",
  size = 18,
  className = "",
}: {
  variant?: 0 | 1 | 2;
  fill?: string;
  size?: number;
  className?: string;
}) {
  if (variant === 0) {
    return (
      <svg
        width={size}
        height={size}
        viewBox="0 0 26 26"
        fill="none"
        className={`perla-cutout-sticker pointer-events-none select-none ${className}`}
        aria-hidden="true"
      >
        <path
          d="M13 3.2L15.5 9.6L22.2 10.1L17 14.5L18.6 21.2L13 17.6L7.4 21.1L9 14.4L3.9 10L10.5 9.6L13 3.2Z"
          fill="#FFFDF9"
          stroke="#FFFDF9"
          strokeWidth="4.2"
          strokeLinejoin="round"
        />
        <path
          d="M13 3.2L15.5 9.6L22.2 10.1L17 14.5L18.6 21.2L13 17.6L7.4 21.1L9 14.4L3.9 10L10.5 9.6L13 3.2Z"
          fill={fill}
          stroke="#26163E"
          strokeWidth="1.45"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
      </svg>
    );
  }
  if (variant === 1) {
    return (
      <svg
        width={size}
        height={size}
        viewBox="0 0 26 26"
        fill="none"
        className={`perla-cutout-sticker pointer-events-none select-none ${className}`}
        aria-hidden="true"
      >
        <path
          d="M13.1 20.8C13.1 20.8 5.1 15.8 5.1 10.3C5.1 7.6 7.3 5.7 9.8 5.7C11.4 5.7 12.6 6.6 13.1 7.9C13.7 6.6 14.8 5.7 16.4 5.7C18.9 5.7 20.9 7.6 20.9 10.3C20.9 15.8 13.1 20.8 13.1 20.8Z"
          fill="#FFFDF9"
          stroke="#FFFDF9"
          strokeWidth="4.2"
          strokeLinejoin="round"
        />
        <path
          d="M13.1 20.8C13.1 20.8 5.1 15.8 5.1 10.3C5.1 7.6 7.3 5.7 9.8 5.7C11.4 5.7 12.6 6.6 13.1 7.9C13.7 6.6 14.8 5.7 16.4 5.7C18.9 5.7 20.9 7.6 20.9 10.3C20.9 15.8 13.1 20.8 13.1 20.8Z"
          fill={fill}
          stroke="#26163E"
          strokeWidth="1.45"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
      </svg>
    );
  }
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 26 26"
      fill="none"
      className={`perla-cutout-sticker pointer-events-none select-none ${className}`}
      aria-hidden="true"
    >
      <path
        d="M12.5 3.4C13 8.9 14.5 10.3 20 10.8C14.5 11.4 13 12.9 12.5 18.4C11.9 12.9 10.5 11.4 5 10.8C10.5 10.3 11.9 8.9 12.5 3.4Z"
        fill="#FFFDF9"
        stroke="#FFFDF9"
        strokeWidth="4"
        strokeLinejoin="round"
      />
      <path
        d="M12.5 3.4C13 8.9 14.5 10.3 20 10.8C14.5 11.4 13 12.9 12.5 18.4C11.9 12.9 10.5 11.4 5 10.8C10.5 10.3 11.9 8.9 12.5 3.4Z"
        fill={fill}
        stroke="#26163E"
        strokeWidth="1.4"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <path
        d="M19.4 16.4V20.8M17.2 18.6H21.6"
        stroke="#26163E"
        strokeWidth="1.35"
        strokeLinecap="round"
      />
    </svg>
  );
}

/**
 * Consistent stationery swatch hex colors for Pearl categories (used in JournalSelect & ink badges).
 */
export function getCategorySwatchColor(category: string): string {
  const c = category.toLowerCase();
  if (c.includes("coffee") || c.includes("tea")) return "#6BBF59";
  if (c.includes("dining") || c.includes("food")) return "#F28B5A";
  if (c.includes("nightlife")) return "#E866A2";
  if (c.includes("architecture")) return "#4AAEE3";
  if (c.includes("culture") || c.includes("art")) return "#8E6DFF";
  if (c.includes("nature") || c.includes("park")) return "#4CA67D";
  if (c.includes("shopping") || c.includes("craft")) return "#D99B1C";
  return "#C98E32";
}

/**
 * Flat 2D stationery badge styles for Pearl categories (coherent with Home Page ink stamps).
 */
export function getCategoryStampStyle(category: string): string {
  const c = category.toLowerCase();
  if (c.includes("coffee") || c.includes("tea"))
    return "border-matcha-ink/35 bg-matcha-soft/80 text-matcha-ink";
  if (c.includes("dining") || c.includes("food"))
    return "border-peach-ink/35 bg-peach-soft/85 text-peach-ink";
  if (c.includes("nightlife"))
    return "border-rose-ink/35 bg-rose-soft/85 text-rose-ink";
  if (c.includes("architecture"))
    return "border-sky-ink/35 bg-sky-soft/85 text-sky-ink";
  if (c.includes("culture") || c.includes("art"))
    return "border-plum/30 bg-lilac-200/80 text-plum";
  if (c.includes("nature") || c.includes("park"))
    return "border-matcha-ink/35 bg-[#DDF4E8] text-[#1D523E]";
  if (c.includes("shopping") || c.includes("craft"))
    return "border-butter-ink/35 bg-butter-soft/90 text-butter-ink";
  return "border-butter-ink/35 bg-butter-soft/85 text-butter-ink";
}
