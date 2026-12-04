"use client";

import React from "react";

export type CityStampId =
  | "shiba"
  | "pearl-ball"
  | "azulejo"
  | "hanok-moon"
  | "cactus-sun"
  | "croissant"
  | "matcha-bowl"
  | "big-apple"
  | "teacup"
  | "gelato"
  | "oyster";

export interface CityStampMeta {
  id: CityStampId;
  label: string;
  cityHint: string;
}

export const CITY_STAMP_OPTIONS: CityStampMeta[] = [
  { id: "shiba", label: "Shiba Inu", cityHint: "Tokyo" },
  { id: "pearl-ball", label: "Poké Pearl", cityHint: "Tokyo / Japan" },
  { id: "azulejo", label: "Azulejo Tile", cityHint: "Lisbon" },
  { id: "hanok-moon", label: "Hanok Moon", cityHint: "Seoul" },
  { id: "cactus-sun", label: "Talavera Cactus", cityHint: "CDMX" },
  { id: "matcha-bowl", label: "Matcha Bowl", cityHint: "Kyoto" },
  { id: "croissant", label: "Croissant", cityHint: "Paris" },
  { id: "big-apple", label: "Blush Apple", cityHint: "New York" },
  { id: "teacup", label: "Tea & Cloud", cityHint: "London" },
  { id: "gelato", label: "Gelato", cityHint: "Italy" },
  { id: "oyster", label: "Oyster Pearl", cityHint: "Anywhere" },
];

const STAMP_ID_SET = new Set<string>(CITY_STAMP_OPTIONS.map((s) => s.id));

export function isCityStampId(value?: string): value is CityStampId {
  return Boolean(value && STAMP_ID_SET.has(value));
}

/**
 * Infers a charming, city-personalized stamp from destination or project name.
 */
export function inferCityStampId(
  destination?: string,
  name?: string
): CityStampId {
  const text = `${destination || ""} ${name || ""}`.toLowerCase();

  if (/pokemon|pokémon|akihabara|pikachu/.test(text)) return "pearl-ball";
  if (/kyoto|uji|nara|matcha/.test(text)) return "matcha-bowl";
  if (/tokyo|shibuya|shinjuku|osaka|japan|harajuku/.test(text)) return "shiba";
  if (/lisbon|lisboa|porto|portugal|alfama|azulejo|tile/.test(text))
    return "azulejo";
  if (/seoul|busan|korea|seongsu|euljiro|hannam|hanok/.test(text))
    return "hanok-moon";
  if (/mexico|cdmx|oaxaca|roma norte|condesa|mezcal|taco/.test(text))
    return "cactus-sun";
  if (/paris|lyon|france|marais|croissant/.test(text)) return "croissant";
  if (/new york|nyc|brooklyn|manhattan|soho/.test(text)) return "big-apple";
  if (/london|uk|england|shoreditch|edinburgh/.test(text)) return "teacup";
  if (/rome|roma|milan|florence|venice|italy|naples|amalfi|gelato/.test(text))
    return "gelato";

  return "oyster";
}

export function resolveCityStampId(
  stamp: string | undefined,
  destination?: string,
  name?: string
): CityStampId {
  if (isCityStampId(stamp)) return stamp;
  return inferCityStampId(destination, name);
}

interface CityStampIconProps {
  stamp?: string;
  destination?: string;
  name?: string;
  size?: number;
  className?: string;
}

/**
 * Bespoke, muted-pastel cutesy SVG city stamps harmonized with PERLA's
 * lavender stationery aesthetic (#493366 soft plum ink + pastel tints).
 */
export function CityStampIcon({
  stamp,
  destination,
  name,
  size = 28,
  className = "",
}: CityStampIconProps) {
  const id = resolveCityStampId(stamp, destination, name);

  switch (id) {
    /* 1. TOKYO — Cutesy Shiba Inu with rosy cheeks & tiny sakura blossom */
    case "shiba":
      return (
        <svg
          width={size}
          height={size}
          viewBox="0 0 48 48"
          fill="none"
          xmlns="http://www.w3.org/2000/svg"
          className={className}
          aria-label="Tokyo Shiba Inu stamp"
        >
          {/* Left & right perky triangular ears */}
          <path
            d="M11 20L10 9.5C10 8.5 11.1 8 11.9 8.6L20.5 14.5"
            fill="#F4C79B"
            stroke="#493366"
            strokeWidth="1.7"
            strokeLinejoin="round"
          />
          <path
            d="M13 17.5L12.5 11.5L17.5 15"
            fill="#F7D6E4"
          />
          <path
            d="M37 20L38 9.5C38 8.5 36.9 8 36.1 8.6L27.5 14.5"
            fill="#F4C79B"
            stroke="#493366"
            strokeWidth="1.7"
            strokeLinejoin="round"
          />
          <path
            d="M35 17.5L35.5 11.5L30.5 15"
            fill="#F7D6E4"
          />
          {/* Plump Shiba head */}
          <path
            d="M9 26.5C9 18 15.5 13 24 13C32.5 13 39 18 39 26.5C39 34.5 32.5 39.5 24 39.5C15.5 39.5 9 34.5 9 26.5Z"
            fill="#F4C79B"
            stroke="#493366"
            strokeWidth="1.7"
          />
          {/* Soft cream Shiba cheek & muzzle mask */}
          <path
            d="M10.5 28.5C12.2 24.5 16.5 24.8 19.5 27C21.2 24.5 26.8 24.5 28.5 27C31.5 24.8 35.8 24.5 37.5 28.5C36.6 34.6 31.2 38.6 24 38.6C16.8 38.6 11.4 34.6 10.5 28.5Z"
            fill="#FFF8F0"
          />
          {/* Cute cream eyebrow dots */}
          <ellipse cx="18.2" cy="20.4" rx="1.7" ry="1.1" fill="#FFF8F0" />
          <ellipse cx="29.8" cy="20.4" rx="1.7" ry="1.1" fill="#FFF8F0" />
          {/* Happy button eyes */}
          <circle cx="18.2" cy="24.8" r="1.7" fill="#35234B" />
          <circle cx="29.8" cy="24.8" r="1.7" fill="#35234B" />
          <circle cx="17.7" cy="24.2" r="0.55" fill="#FFFFFF" />
          <circle cx="29.3" cy="24.2" r="0.55" fill="#FFFFFF" />
          {/* Rosy pastel cheeks */}
          <ellipse cx="14.2" cy="28.6" rx="2.4" ry="1.4" fill="#F5B8D0" opacity="0.85" />
          <ellipse cx="33.8" cy="28.6" rx="2.4" ry="1.4" fill="#F5B8D0" opacity="0.85" />
          {/* Tiny nose & w-smile */}
          <ellipse cx="24" cy="27.8" rx="2" ry="1.4" fill="#493366" />
          <path
            d="M21.2 30.8C22 32 23.4 31.8 24 30.6C24.6 31.8 26 32 26.8 30.8"
            stroke="#493366"
            strokeWidth="1.5"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
          {/* Little lavender-blush bandana knot at chin */}
          <path
            d="M19.5 38.5L24 41.8L28.5 38.5"
            fill="#DFD2F7"
            stroke="#493366"
            strokeWidth="1.4"
            strokeLinejoin="round"
          />
        </svg>
      );

    /* 2. TOKYO ALT — Dreamy Pastel Poké-Pearl Charm */
    case "pearl-ball":
      return (
        <svg
          width={size}
          height={size}
          viewBox="0 0 48 48"
          fill="none"
          xmlns="http://www.w3.org/2000/svg"
          className={className}
          aria-label="Pastel Poké Pearl stamp"
        >
          {/* Top lavender-blush dome */}
          <path
            d="M8 24C8 15.16 15.16 8 24 8C32.84 8 40 15.16 40 24H8Z"
            fill="#E3C6F5"
            stroke="#493366"
            strokeWidth="1.7"
          />
          {/* Cute pastel pink sheen arc */}
          <path
            d="M14 15.5C16.2 12.8 19.6 11.4 23 11.4"
            stroke="#FFFFFF"
            strokeWidth="2.2"
            strokeLinecap="round"
            opacity="0.85"
          />
          {/* Bottom milk-white hemisphere */}
          <path
            d="M8 24H40C40 32.84 32.84 40 24 40C15.16 40 8 32.84 8 24Z"
            fill="#FFFDF9"
            stroke="#493366"
            strokeWidth="1.7"
          />
          {/* Center band */}
          <line x1="8.5" y1="24" x2="39.5" y2="24" stroke="#493366" strokeWidth="2.2" />
          {/* Center pearl button */}
          <circle cx="24" cy="24" r="6.2" fill="#FFFFFF" stroke="#493366" strokeWidth="1.8" />
          <circle cx="24" cy="24" r="3.2" fill="#F6D5E4" stroke="#493366" strokeWidth="1.2" />
          <circle cx="23" cy="23" r="0.9" fill="#FFFFFF" />
          {/* Tiny cute sparkle */}
          <path
            d="M38 10L38.9 12.6L41.5 13.5L38.9 14.4L38 17L37.1 14.4L34.5 13.5L37.1 12.6L38 10Z"
            fill="#FBF1C7"
            stroke="#493366"
            strokeWidth="1"
            strokeLinejoin="round"
          />
        </svg>
      );

    /* 3. LISBON — Portuguese Azulejo Decorative Tile */
    case "azulejo":
      return (
        <svg
          width={size}
          height={size}
          viewBox="0 0 48 48"
          fill="none"
          xmlns="http://www.w3.org/2000/svg"
          className={className}
          aria-label="Lisbon Azulejo tile stamp"
        >
          {/* Glazed ceramic tile base */}
          <rect
            x="7.5"
            y="7.5"
            width="33"
            height="33"
            rx="6"
            fill="#F7FBFF"
            stroke="#493366"
            strokeWidth="1.7"
          />
          {/* Inner framed cobalt-periwinkle border */}
          <rect
            x="11"
            y="11"
            width="26"
            height="26"
            rx="3.5"
            fill="#E5F1FC"
            stroke="#5D8CC2"
            strokeWidth="1.2"
          />
          {/* Corner quarter-rosettes */}
          <path d="M11 16.5C14 16.5 16.5 14 16.5 11" stroke="#5D8CC2" strokeWidth="1.4" strokeLinecap="round" />
          <path d="M37 16.5C34 16.5 31.5 14 31.5 11" stroke="#5D8CC2" strokeWidth="1.4" strokeLinecap="round" />
          <path d="M11 31.5C14 31.5 16.5 34 16.5 37" stroke="#5D8CC2" strokeWidth="1.4" strokeLinecap="round" />
          <path d="M37 31.5C34 31.5 31.5 34 31.5 37" stroke="#5D8CC2" strokeWidth="1.4" strokeLinecap="round" />
          {/* Four azulejo floral petals */}
          <path
            d="M24 13.5C26.4 16.4 26.4 20.6 24 23.5C21.6 20.6 21.6 16.4 24 13.5Z"
            fill="#7AA4D6"
            stroke="#493366"
            strokeWidth="1.15"
          />
          <path
            d="M24 34.5C26.4 31.6 26.4 27.4 24 24.5C21.6 27.4 21.6 31.6 24 34.5Z"
            fill="#7AA4D6"
            stroke="#493366"
            strokeWidth="1.15"
          />
          <path
            d="M13.5 24C16.4 21.6 20.6 21.6 23.5 24C20.6 26.4 16.4 26.4 13.5 24Z"
            fill="#9BBCE6"
            stroke="#493366"
            strokeWidth="1.15"
          />
          <path
            d="M34.5 24C31.6 21.6 27.4 21.6 24.5 24C27.4 26.4 31.6 26.4 34.5 24Z"
            fill="#9BBCE6"
            stroke="#493366"
            strokeWidth="1.15"
          />
          {/* Diagonal sunny butter dots */}
          <circle cx="17.5" cy="17.5" r="1.5" fill="#F2D179" />
          <circle cx="30.5" cy="17.5" r="1.5" fill="#F2D179" />
          <circle cx="17.5" cy="30.5" r="1.5" fill="#F2D179" />
          <circle cx="30.5" cy="30.5" r="1.5" fill="#F2D179" />
          {/* Center diamond jewel */}
          <circle cx="24" cy="24" r="3" fill="#FFFFFF" stroke="#493366" strokeWidth="1.3" />
          <circle cx="24" cy="24" r="1.2" fill="#8466D6" />
        </svg>
      );

    /* 4. SEOUL — Curved Hanok Eave & Pastel Moon */
    case "hanok-moon":
      return (
        <svg
          width={size}
          height={size}
          viewBox="0 0 48 48"
          fill="none"
          xmlns="http://www.w3.org/2000/svg"
          className={className}
          aria-label="Seoul Hanok and Moon stamp"
        >
          {/* Dreamy pastel night circle */}
          <circle cx="24" cy="24" r="17" fill="#F3EAFA" stroke="#493366" strokeWidth="1.5" />
          {/* Soft butter crescent moon */}
          <path
            d="M30.5 13.2C27.6 13.8 25.8 16.6 26.5 19.4C27.1 21.8 29.4 23.4 31.9 23.1C29.8 24.6 26.9 24.3 25.1 22.4C23 20.2 23.1 16.6 25.4 14.5C26.9 13.2 28.8 12.8 30.5 13.2Z"
            fill="#F9DE8B"
            stroke="#493366"
            strokeWidth="1.2"
            strokeLinejoin="round"
          />
          {/* Little floating blossom petal */}
          <circle cx="16.5" cy="16.5" r="1.6" fill="#F6B8D2" />
          <circle cx="19.5" cy="14" r="1" fill="#D5C3EC" />
          {/* Graceful upturned Korean Hanok roof */}
          <path
            d="M9.5 29C14.5 28.2 19 25.2 24 21.8C29 25.2 33.5 28.2 38.5 29L35.5 31.8H12.5L9.5 29Z"
            fill="#A98CE0"
            stroke="#493366"
            strokeWidth="1.5"
            strokeLinejoin="round"
          />
          {/* Hanok warm wooden base & lattice window */}
          <rect
            x="14.5"
            y="31.8"
            width="19"
            height="7.7"
            rx="1.5"
            fill="#FFF7EE"
            stroke="#493366"
            strokeWidth="1.5"
          />
          <rect
            x="20.5"
            y="33.8"
            width="7"
            height="5.7"
            fill="#F7D6E4"
            stroke="#493366"
            strokeWidth="1.2"
          />
          <line x1="24" y1="33.8" x2="24" y2="39.5" stroke="#493366" strokeWidth="1" />
        </svg>
      );

    /* 5. CDMX / MEXICO — Cute Pastel Talavera Cactus Pot */
    case "cactus-sun":
      return (
        <svg
          width={size}
          height={size}
          viewBox="0 0 48 48"
          fill="none"
          xmlns="http://www.w3.org/2000/svg"
          className={className}
          aria-label="Mexico City cactus pot stamp"
        >
          {/* Plump sage cactus body */}
          <rect
            x="19"
            y="12"
            width="10"
            height="19"
            rx="5"
            fill="#BFE0A4"
            stroke="#493366"
            strokeWidth="1.6"
          />
          {/* Left & right cactus arms */}
          <path
            d="M19 22H15.5C13.8 22 12.5 20.7 12.5 19V16.5C12.5 15.1 13.6 14 15 14C16.4 14 17.5 15.1 17.5 16.5V18.5"
            fill="#BFE0A4"
            stroke="#493366"
            strokeWidth="1.6"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
          <path
            d="M29 24H32.5C34.2 24 35.5 22.7 35.5 21V18.5C35.5 17.1 34.4 16 33 16C31.6 16 30.5 17.1 30.5 18.5V20.5"
            fill="#BFE0A4"
            stroke="#493366"
            strokeWidth="1.6"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
          {/* Cute pink blossom on top of cactus */}
          <circle cx="24" cy="11" r="2.8" fill="#F4A8C7" stroke="#493366" strokeWidth="1.2" />
          <circle cx="24" cy="11" r="1" fill="#FBF1C7" />
          {/* Cute smiling cactus face */}
          <circle cx="22" cy="21" r="1" fill="#35234B" />
          <circle cx="26" cy="21" r="1" fill="#35234B" />
          <path d="M22.8 23.2C23.5 23.9 24.5 23.9 25.2 23.2" stroke="#493366" strokeWidth="1.1" strokeLinecap="round" />
          {/* Warm pastel terracotta pot */}
          <path
            d="M15.5 29.5H32.5L30.2 39.5C30 40.3 29.3 40.8 28.5 40.8H19.5C18.7 40.8 18 40.3 17.8 39.5L15.5 29.5Z"
            fill="#F4B792"
            stroke="#493366"
            strokeWidth="1.6"
            strokeLinejoin="round"
          />
          <rect
            x="14"
            y="27"
            width="20"
            height="3.6"
            rx="1.8"
            fill="#F9CFAF"
            stroke="#493366"
            strokeWidth="1.5"
          />
          {/* Decorative pastel tile dots on pot */}
          <circle cx="21" cy="35" r="1.2" fill="#FFF8F0" />
          <circle cx="24" cy="35" r="1.2" fill="#DFD2F7" />
          <circle cx="27" cy="35" r="1.2" fill="#FFF8F0" />
        </svg>
      );

    /* 6. KYOTO — Ceramic Matcha Bowl */
    case "matcha-bowl":
      return (
        <svg
          width={size}
          height={size}
          viewBox="0 0 48 48"
          fill="none"
          xmlns="http://www.w3.org/2000/svg"
          className={className}
          aria-label="Kyoto Matcha Bowl stamp"
        >
          {/* Gentle steam curls */}
          <path d="M19 14C19 11.5 21 11.5 21 9" stroke="#A993C4" strokeWidth="1.5" strokeLinecap="round" />
          <path d="M27 14C27 11.5 29 11.5 29 9" stroke="#A993C4" strokeWidth="1.5" strokeLinecap="round" />
          {/* Frothy matcha top */}
          <ellipse cx="24" cy="21" rx="14.5" ry="4.8" fill="#C6E3A6" stroke="#493366" strokeWidth="1.6" />
          {/* Matcha foam swirl */}
          <path d="M17.5 21C20 19.6 24 22.2 29.5 20.6" stroke="#FFFFFF" strokeWidth="1.4" strokeLinecap="round" opacity="0.8" />
          {/* Ceramic lavender-cream chawan bowl */}
          <path
            d="M9.5 21.5C9.5 31.5 15.4 37.8 24 37.8C32.6 37.8 38.5 31.5 38.5 21.5C35.2 24.4 29.9 25.8 24 25.8C18.1 25.8 12.8 24.4 9.5 21.5Z"
            fill="#EAE0FA"
            stroke="#493366"
            strokeWidth="1.6"
            strokeLinejoin="round"
          />
          <rect x="18.5" y="37.5" width="11" height="2.6" rx="1.3" fill="#D5C3EC" stroke="#493366" strokeWidth="1.3" />
          {/* Tiny sakura motif on bowl */}
          <circle cx="24" cy="31.5" r="2.2" fill="#F6D5E4" />
        </svg>
      );

    /* 7. PARIS — Cute Flaky Butter Croissant */
    case "croissant":
      return (
        <svg
          width={size}
          height={size}
          viewBox="0 0 48 48"
          fill="none"
          xmlns="http://www.w3.org/2000/svg"
          className={className}
          aria-label="Paris Croissant stamp"
        >
          <path
            d="M10.5 30.5C8.5 25.2 12 16.5 24 16.5C36 16.5 39.5 25.2 37.5 30.5C36.4 33.4 32.8 34.4 30.5 32.2C28.8 30.5 27.1 29.4 24 29.4C20.9 29.4 19.2 30.5 17.5 32.2C15.2 34.4 11.6 33.4 10.5 30.5Z"
            fill="#F9D59E"
            stroke="#493366"
            strokeWidth="1.7"
            strokeLinejoin="round"
          />
          {/* Croissant layered folds */}
          <path d="M18.5 17.5C17.2 21.5 17.2 26 18.8 30.2" stroke="#493366" strokeWidth="1.5" strokeLinecap="round" />
          <path d="M29.5 17.5C30.8 21.5 30.8 26 29.2 30.2" stroke="#493366" strokeWidth="1.5" strokeLinecap="round" />
          <path d="M13 21.8C12.8 24.8 13.4 27.6 14.8 30" stroke="#493366" strokeWidth="1.3" strokeLinecap="round" />
          <path d="M35 21.8C35.2 24.8 34.6 27.6 33.2 30" stroke="#493366" strokeWidth="1.3" strokeLinecap="round" />
          {/* Little sparkle */}
          <path d="M24 9L24.8 11.3L27 12L24.8 12.7L24 15L23.2 12.7L21 12L23.2 11.3L24 9Z" fill="#DFD2F7" stroke="#493366" strokeWidth="1" />
        </svg>
      );

    /* 8. NEW YORK — Cute Pastel Blush Big Apple */
    case "big-apple":
      return (
        <svg
          width={size}
          height={size}
          viewBox="0 0 48 48"
          fill="none"
          xmlns="http://www.w3.org/2000/svg"
          className={className}
          aria-label="New York Big Apple stamp"
        >
          <path d="M24 16V10.5" stroke="#493366" strokeWidth="1.8" strokeLinecap="round" />
          <path
            d="M24.5 13C26.5 9.5 31 9.5 32.5 12C29.8 14.5 26.8 14.8 24.5 13Z"
            fill="#C6E3A6"
            stroke="#493366"
            strokeWidth="1.4"
            strokeLinejoin="round"
          />
          <path
            d="M24 17.2C20.5 14.6 12.5 16 12.5 24.5C12.5 32.8 17.5 39 21.5 39C23 39 23.5 38.2 24 38.2C24.5 38.2 25 39 26.5 39C30.5 39 35.5 32.8 35.5 24.5C35.5 16 27.5 14.6 24 17.2Z"
            fill="#F4A8C4"
            stroke="#493366"
            strokeWidth="1.7"
            strokeLinejoin="round"
          />
          <path d="M16.8 22.5C16.8 20.4 18 19 19.6 18.6" stroke="#FFFFFF" strokeWidth="2" strokeLinecap="round" opacity="0.85" />
        </svg>
      );

    /* 9. LONDON — Cute Porcelain Teacup & Cloud */
    case "teacup":
      return (
        <svg
          width={size}
          height={size}
          viewBox="0 0 48 48"
          fill="none"
          xmlns="http://www.w3.org/2000/svg"
          className={className}
          aria-label="London Teacup stamp"
        >
          <path d="M19 15C19 12.8 21 12.8 21 10.5" stroke="#A993C4" strokeWidth="1.5" strokeLinecap="round" />
          <path d="M25 14.5C25 12.3 27 12.3 27 10" stroke="#A993C4" strokeWidth="1.5" strokeLinecap="round" />
          {/* Handle */}
          <path d="M33.5 21.5H36C38.2 21.5 39.8 23.2 39.8 25.3C39.8 27.4 38.2 29 36 29H32.5" stroke="#493366" strokeWidth="1.7" strokeLinecap="round" />
          {/* Cup body */}
          <path
            d="M11.5 19.5H34V27C34 32.8 29.3 36.5 22.75 36.5C16.2 36.5 11.5 32.8 11.5 27V19.5Z"
            fill="#D4EBF9"
            stroke="#493366"
            strokeWidth="1.7"
            strokeLinejoin="round"
          />
          {/* Saucer */}
          <ellipse cx="22.8" cy="38.2" rx="13.5" ry="2.5" fill="#F5F0FB" stroke="#493366" strokeWidth="1.5" />
          {/* Little heart on cup */}
          <circle cx="22.8" cy="27.2" r="2.2" fill="#F6D5E4" />
        </svg>
      );

    /* 10. ITALY — Two-Scoop Pastel Gelato Cone */
    case "gelato":
      return (
        <svg
          width={size}
          height={size}
          viewBox="0 0 48 48"
          fill="none"
          xmlns="http://www.w3.org/2000/svg"
          className={className}
          aria-label="Italy Gelato stamp"
        >
          {/* Pistachio back scoop */}
          <circle cx="27.5" cy="17.5" r="6.5" fill="#DCECC9" stroke="#493366" strokeWidth="1.6" />
          {/* Rose berry front scoop */}
          <circle cx="20.5" cy="19" r="7" fill="#F6D5E4" stroke="#493366" strokeWidth="1.6" />
          {/* Waffle cone */}
          <path
            d="M15.5 24.5H32.5L24 41.5L15.5 24.5Z"
            fill="#F9D59E"
            stroke="#493366"
            strokeWidth="1.6"
            strokeLinejoin="round"
          />
          <line x1="18.5" y1="29.5" x2="29.5" y2="29.5" stroke="#493366" strokeWidth="1.1" opacity="0.45" />
          <line x1="21" y1="34.5" x2="27" y2="34.5" stroke="#493366" strokeWidth="1.1" opacity="0.45" />
        </svg>
      );

    /* 11. DEFAULT — Abstracted Oyster Shell & Pearl */
    case "oyster":
    default:
      return (
        <svg
          width={size}
          height={size}
          viewBox="0 0 64 64"
          fill="none"
          xmlns="http://www.w3.org/2000/svg"
          className={className}
          aria-label="PERLA abstracted oyster shell charm"
        >
          <path
            d="M32 56C25.5 56 21.8 52.8 18.8 47.4C14.2 44.5 9.2 38.6 8.6 30.8C8 22.8 12.6 16.4 18.4 13.8C21.8 9.2 26.8 7.5 32 7.5C37.2 7.5 42.2 9.2 45.6 13.8C51.4 16.4 56 22.8 55.4 30.8C54.8 38.6 49.8 44.5 45.2 47.4C42.2 52.8 38.5 56 32 56Z"
            fill="#DFD2F7"
            stroke="#493366"
            strokeWidth="2.2"
            strokeLinejoin="round"
          />
          <path
            d="M32 50C25 50 17 42.2 16.5 32.2C16 23.8 22.8 16.8 32 16.8C41.2 16.8 48 23.8 47.5 32.2C47 42.2 39 50 32 50Z"
            fill="#FFFFFF"
            fillOpacity="0.72"
          />
          <circle cx="32" cy="36.5" r="8" fill="#FFFFFF" stroke="#493366" strokeWidth="1.9" />
          <circle cx="29.3" cy="33.8" r="2.1" fill="#F6D5E4" />
        </svg>
      );
  }
}
