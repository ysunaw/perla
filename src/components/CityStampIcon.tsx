"use client";

import React from "react";
import {
  parseCustomStamp,
  parseSafeSvgNodes,
  SafeSvgNode,
} from "@/lib/cityStamp";

export type GeneralizedStampId =
  | "oyster"
  | "passport"
  | "camera"
  | "suitcase"
  | "coffee"
  | "postcard"
  | "sun-cloud"
  | "paper-plane"
  | "blossom"
  | "moon-star"
  | "mountain";

export type LegacyCityStampId =
  | "shiba"
  | "pearl-ball"
  | "azulejo"
  | "hanok-moon"
  | "cactus-sun"
  | "croissant"
  | "matcha-bowl"
  | "big-apple"
  | "teacup"
  | "gelato";

export type CityStampId = GeneralizedStampId | LegacyCityStampId;

export interface CityStampMeta {
  id: GeneralizedStampId;
  label: string;
  vibeHint: string;
}

/**
 * Generalized cute journaling stickers for the manual City Stamp picker.
 * Every sticker works effortlessly with any destination or travel mood.
 */
export const CITY_STAMP_OPTIONS: CityStampMeta[] = [
  { id: "oyster", label: "Oyster Pearl", vibeHint: "Perla classic" },
  { id: "passport", label: "Passport", vibeHint: "World wanderer" },
  { id: "camera", label: "Film Cam", vibeHint: "Photo diary" },
  { id: "suitcase", label: "Trunk", vibeHint: "Weekend getaway" },
  { id: "coffee", label: "Café Cup", vibeHint: "Slow mornings" },
  { id: "postcard", label: "Air Mail", vibeHint: "Love letters" },
  { id: "sun-cloud", label: "Sunny Day", vibeHint: "Warm & breezy" },
  { id: "paper-plane", label: "Jetset", vibeHint: "Window seat" },
  { id: "blossom", label: "Daisy", vibeHint: "Spring & gardens" },
  { id: "moon-star", label: "Night Owl", vibeHint: "Late-night vibes" },
  { id: "mountain", label: "Alps Peak", vibeHint: "Nature & peaks" },
];

const LEGACY_STAMP_LABELS: Record<LegacyCityStampId, string> = {
  shiba: "Tokyo Shiba Inu",
  "pearl-ball": "Poké Pearl",
  azulejo: "Lisbon Azulejo Tile",
  "hanok-moon": "Seoul Hanok Moon",
  "cactus-sun": "CDMX Talavera Cactus",
  croissant: "Paris Croissant",
  "matcha-bowl": "Kyoto Matcha Bowl",
  "big-apple": "NYC Blush Apple",
  teacup: "London Teacup",
  gelato: "Italian Gelato",
};

const GENERALIZED_ID_SET = new Set<string>(CITY_STAMP_OPTIONS.map((s) => s.id));
const LEGACY_ID_SET = new Set<string>(Object.keys(LEGACY_STAMP_LABELS));

export function isGeneralizedStampId(value?: string): value is GeneralizedStampId {
  return Boolean(value && GENERALIZED_ID_SET.has(value));
}

export function isCityStampId(value?: string): value is CityStampId {
  return Boolean(
    value && (GENERALIZED_ID_SET.has(value) || LEGACY_ID_SET.has(value))
  );
}

/**
 * Infers a charming, city-personalized built-in stamp from destination or project name.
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

/**
 * Returns a human-friendly tooltip describing the city stamp (works for AI stamps & built-in stickers).
 */
export function getCityStampDescription(
  stamp: string | undefined,
  destination?: string,
  name?: string
): string {
  const custom = parseCustomStamp(stamp);
  if (custom) {
    return custom.motif
      ? `${custom.label} — ${custom.motif}`
      : `${custom.label} (${custom.city})`;
  }
  const id = resolveCityStampId(stamp, destination, name);
  const gen = CITY_STAMP_OPTIONS.find((s) => s.id === id);
  if (gen) return `${gen.label} sticker`;
  if (id in LEGACY_STAMP_LABELS) {
    return `${LEGACY_STAMP_LABELS[id as LegacyCityStampId]} stamp`;
  }
  return "City stamp";
}

function renderSafeSvgNodes(
  nodes: SafeSvgNode[],
  keyPrefix = "n"
): React.ReactNode[] {
  return nodes.map((node, idx) => {
    const key = `${keyPrefix}-${idx}`;
    const children =
      node.children.length > 0
        ? renderSafeSvgNodes(node.children, key)
        : undefined;
    return React.createElement(node.tag, { ...node.attrs, key }, children);
  });
}

/**
 * Cute mystery sparkle envelope icon representing the "AI Surprise" city stamp mode.
 */
export function SurpriseStampBadge({
  size = 28,
  className = "",
}: {
  size?: number;
  className?: string;
}) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 48 48"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className={className}
      aria-label="Surprise me city stamp"
    >
      {/* Scalloped postage backing */}
      <rect
        x="8"
        y="9"
        width="32"
        height="30"
        rx="7"
        fill="#F3EAFA"
        stroke="#493366"
        strokeWidth="1.6"
        strokeDasharray="3 2"
      />
      {/* Cute glowing 4-point AI star */}
      <path
        d="M24 13C25 19.6 26.9 21.5 33.5 22.5C26.9 23.5 25 25.4 24 32C23 25.4 21.1 23.5 14.5 22.5C21.1 21.5 23 19.6 24 13Z"
        fill="#F9DE8B"
        stroke="#493366"
        strokeWidth="1.5"
        strokeLinejoin="round"
      />
      {/* Tiny twin sparkles */}
      <path
        d="M34.5 11.5L35.2 13.7L37.4 14.4L35.2 15.1L34.5 17.3L33.8 15.1L31.6 14.4L33.8 13.7L34.5 11.5Z"
        fill="#F4A8C4"
        stroke="#493366"
        strokeWidth="1"
        strokeLinejoin="round"
      />
      <circle cx="14.2" cy="32.2" r="2.1" fill="#D4EBF9" stroke="#493366" strokeWidth="1.1" />
      <circle cx="33.5" cy="31.5" r="1.5" fill="#BFE0A4" />
    </svg>
  );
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
 * Supports AI-generated unique city stamps (`ai-stamp:...`), generalized cute
 * stickers, and legacy city-specific stamps.
 */
export function CityStampIcon({
  stamp,
  destination,
  name,
  size = 28,
  className = "",
}: CityStampIconProps) {
  // 0a. Special surprise placeholder mode
  if (stamp === "surprise") {
    return <SurpriseStampBadge size={size} className={className} />;
  }

  // 0b. Custom AI-generated unique city stamp (strictly sanitized React SVG nodes)
  const customStamp = parseCustomStamp(stamp);
  if (customStamp) {
    const nodes = parseSafeSvgNodes(customStamp.svg);
    if (nodes.length > 0) {
      return (
        <svg
          width={size}
          height={size}
          viewBox="0 0 48 48"
          fill="none"
          xmlns="http://www.w3.org/2000/svg"
          className={className}
          aria-label={`${customStamp.label} — ${customStamp.city} stamp`}
        >
          {renderSafeSvgNodes(nodes, "ai")}
        </svg>
      );
    }
  }

  const id = resolveCityStampId(stamp, destination, name);

  switch (id) {
    /* ==================== GENERALIZED CUTE STICKERS ==================== */

    /* 1. PASSPORT — Cute pastel travel passport book with tiny star emblem */
    case "passport":
      return (
        <svg
          width={size}
          height={size}
          viewBox="0 0 48 48"
          fill="none"
          xmlns="http://www.w3.org/2000/svg"
          className={className}
          aria-label="Passport cute sticker"
        >
          {/* Peeking cream boarding pass ticket */}
          <path
            d="M20 11L32.5 7.8C33.7 7.5 34.9 8.2 35.2 9.4L37.5 18.5L21 21L20 11Z"
            fill="#F9DE8B"
            stroke="#493366"
            strokeWidth="1.5"
            strokeLinejoin="round"
          />
          {/* Passport cover */}
          <rect
            x="10.5"
            y="12.5"
            width="24"
            height="29"
            rx="4.2"
            fill="#C9B7F5"
            stroke="#493366"
            strokeWidth="1.7"
          />
          {/* Spine accent line */}
          <line x1="14.5" y1="13" x2="14.5" y2="41" stroke="#493366" strokeWidth="1.2" opacity="0.45" />
          {/* Cute pastel globe / pearl crest */}
          <circle cx="24" cy="25.5" r="5.5" fill="#FFFDF9" stroke="#493366" strokeWidth="1.4" />
          <ellipse cx="24" cy="25.5" rx="2.6" ry="5.5" stroke="#493366" strokeWidth="1.1" />
          <line x1="18.6" y1="25.5" x2="29.4" y2="25.5" stroke="#493366" strokeWidth="1.1" />
          {/* Foil label bars */}
          <line x1="19.5" y1="35" x2="28.5" y2="35" stroke="#493366" strokeWidth="1.5" strokeLinecap="round" />
          {/* Cute mini blush heart sticker */}
          <circle cx="34.5" cy="34.5" r="4.5" fill="#F7D6E4" stroke="#493366" strokeWidth="1.4" />
          <circle cx="34.5" cy="34.5" r="1.5" fill="#F4A8C4" />
        </svg>
      );

    /* 2. FILM CAM — Adorable retro blush point-and-shoot camera */
    case "camera":
      return (
        <svg
          width={size}
          height={size}
          viewBox="0 0 48 48"
          fill="none"
          xmlns="http://www.w3.org/2000/svg"
          className={className}
          aria-label="Film Camera cute sticker"
        >
          {/* Shutter button */}
          <rect x="13" y="12" width="5.5" height="3.5" rx="1.5" fill="#F9DE8B" stroke="#493366" strokeWidth="1.4" />
          {/* Top viewfinder hump */}
          <path
            d="M21 15.5L23 11.5H29L31 15.5"
            fill="#F7D6E4"
            stroke="#493366"
            strokeWidth="1.5"
            strokeLinejoin="round"
          />
          {/* Camera body */}
          <rect
            x="8.5"
            y="15.5"
            width="31"
            height="22.5"
            rx="5.5"
            fill="#FFF8F0"
            stroke="#493366"
            strokeWidth="1.7"
          />
          {/* Pastel blush stripe */}
          <path
            d="M9.3 24H38.7V32.5C38.7 35.1 36.6 37.2 34 37.2H14C11.4 37.2 9.3 35.1 9.3 32.5V24Z"
            fill="#F7D6E4"
          />
          <line x1="9" y1="24" x2="39" y2="24" stroke="#493366" strokeWidth="1.2" opacity="0.5" />
          {/* Camera lens */}
          <circle cx="24" cy="26.8" r="7.2" fill="#DFD2F7" stroke="#493366" strokeWidth="1.6" />
          <circle cx="24" cy="26.8" r="4.1" fill="#493366" />
          <circle cx="22.4" cy="25.2" r="1.4" fill="#FFFFFF" />
          <circle cx="25.8" cy="28.3" r="0.7" fill="#F7D6E4" />
          {/* Flash window */}
          <rect x="31.5" y="18.2" width="4.2" height="3" rx="1" fill="#F9DE8B" stroke="#493366" strokeWidth="1.2" />
          {/* Tiny sparkle */}
          <path
            d="M38.5 8.5L39.2 10.7L41.4 11.4L39.2 12.1L38.5 14.3L37.8 12.1L35.6 11.4L37.8 10.7L38.5 8.5Z"
            fill="#F9DE8B"
            stroke="#493366"
            strokeWidth="1"
            strokeLinejoin="round"
          />
        </svg>
      );

    /* 3. SUITCASE — Vintage pastel travel trunk with tiny stickers */
    case "suitcase":
      return (
        <svg
          width={size}
          height={size}
          viewBox="0 0 48 48"
          fill="none"
          xmlns="http://www.w3.org/2000/svg"
          className={className}
          aria-label="Travel Trunk cute sticker"
        >
          {/* Handle */}
          <path
            d="M18.5 16V12.5C18.5 10.8 19.8 9.5 21.5 9.5H26.5C28.2 9.5 29.5 10.8 29.5 12.5V16"
            stroke="#493366"
            strokeWidth="1.8"
            strokeLinecap="round"
          />
          {/* Suitcase body */}
          <rect
            x="9"
            y="16"
            width="30"
            height="22.5"
            rx="5"
            fill="#F9D59E"
            stroke="#493366"
            strokeWidth="1.7"
          />
          {/* Leather straps */}
          <rect x="14.5" y="16" width="3.5" height="22.5" fill="#F4B792" stroke="#493366" strokeWidth="1.3" />
          <rect x="30" y="16" width="3.5" height="22.5" fill="#F4B792" stroke="#493366" strokeWidth="1.3" />
          {/* Little stickers plastered on suitcase */}
          <circle cx="24" cy="24.5" r="3.4" fill="#D4EBF9" stroke="#493366" strokeWidth="1.2" />
          <rect
            x="21.5"
            y="30"
            width="5.2"
            height="4"
            rx="1"
            transform="rotate(-8 21.5 30)"
            fill="#F7D6E4"
            stroke="#493366"
            strokeWidth="1.1"
          />
          {/* Little luggage feet */}
          <rect x="13" y="38.5" width="3.5" height="2.4" rx="1" fill="#493366" />
          <rect x="31.5" y="38.5" width="3.5" height="2.4" rx="1" fill="#493366" />
          {/* Cute hanging tag */}
          <circle cx="35.5" cy="14" r="2.6" fill="#BFE0A4" stroke="#493366" strokeWidth="1.2" />
        </svg>
      );

    /* 4. CAFÉ CUP — Cozy steaming pastel coffee cup with latte heart */
    case "coffee":
      return (
        <svg
          width={size}
          height={size}
          viewBox="0 0 48 48"
          fill="none"
          xmlns="http://www.w3.org/2000/svg"
          className={className}
          aria-label="Café Latte cute sticker"
        >
          {/* Steam wisps */}
          <path d="M18.5 14.5C18.5 12 20.8 12 20.8 9.5" stroke="#A993C4" strokeWidth="1.6" strokeLinecap="round" />
          <path d="M25.5 14C25.5 11.5 27.8 11.5 27.8 9" stroke="#A993C4" strokeWidth="1.6" strokeLinecap="round" />
          {/* Handle */}
          <path
            d="M33 21.5H35.8C38.1 21.5 39.8 23.2 39.8 25.5C39.8 27.8 38.1 29.5 35.8 29.5H32.2"
            stroke="#493366"
            strokeWidth="1.8"
            strokeLinecap="round"
          />
          {/* Ceramic mug body */}
          <path
            d="M11 19H33.5V28C33.5 34.2 28.8 38 22.25 38C15.7 38 11 34.2 11 28V19Z"
            fill="#FFFDF9"
            stroke="#493366"
            strokeWidth="1.7"
            strokeLinejoin="round"
          />
          {/* Cozy pastel sleeve */}
          <path
            d="M11.6 24.5H32.9V28C32.9 31.2 31.5 33.6 29.4 35.2H15.1C13 33.6 11.6 31.2 11.6 28V24.5Z"
            fill="#F4C79B"
          />
          {/* Cute heart badge on mug */}
          <path
            d="M22.25 32.8C22.25 32.8 18.2 30.2 18.2 27.6C18.2 26.2 19.3 25.2 20.6 25.2C21.4 25.2 22 25.7 22.25 26.3C22.5 25.7 23.1 25.2 23.9 25.2C25.2 25.2 26.3 26.2 26.3 27.6C26.3 30.2 22.25 32.8 22.25 32.8Z"
            fill="#F4A8C4"
            stroke="#493366"
            strokeWidth="1.2"
            strokeLinejoin="round"
          />
          {/* Rim */}
          <ellipse cx="22.25" cy="19" rx="11.25" ry="2.6" fill="#E8C29B" stroke="#493366" strokeWidth="1.5" />
        </svg>
      );

    /* 5. POSTCARD / AIR MAIL — Cream love-letter envelope with heart seal */
    case "postcard":
      return (
        <svg
          width={size}
          height={size}
          viewBox="0 0 48 48"
          fill="none"
          xmlns="http://www.w3.org/2000/svg"
          className={className}
          aria-label="Air Mail Postcard cute sticker"
        >
          {/* Envelope body */}
          <rect
            x="7.5"
            y="12.5"
            width="33"
            height="23"
            rx="4"
            fill="#FFFDF9"
            stroke="#493366"
            strokeWidth="1.7"
          />
          {/* Top pastel airmail stripe */}
          <line x1="11.5" y1="16" x2="17" y2="16" stroke="#F4A8C4" strokeWidth="2.2" strokeLinecap="round" />
          <line x1="20" y1="16" x2="25.5" y2="16" stroke="#9BBCE6" strokeWidth="2.2" strokeLinecap="round" />
          <line x1="28.5" y1="16" x2="34" y2="16" stroke="#F4A8C4" strokeWidth="2.2" strokeLinecap="round" />
          {/* Envelope flap */}
          <path
            d="M8.5 14.5L24 25.8L39.5 14.5"
            stroke="#493366"
            strokeWidth="1.6"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
          {/* Bottom corner creases */}
          <path d="M9 34L18.5 25.5" stroke="#493366" strokeWidth="1.2" opacity="0.45" strokeLinecap="round" />
          <path d="M39 34L29.5 25.5" stroke="#493366" strokeWidth="1.2" opacity="0.45" strokeLinecap="round" />
          {/* Pastel wax heart seal */}
          <circle cx="24" cy="25.8" r="5" fill="#F7D6E4" stroke="#493366" strokeWidth="1.4" />
          <path
            d="M24 28.4C24 28.4 21.4 26.8 21.4 25.1C21.4 24.2 22.1 23.6 22.9 23.6C23.4 23.6 23.8 23.9 24 24.3C24.2 23.9 24.6 23.6 25.1 23.6C25.9 23.6 26.6 24.2 26.6 25.1C26.6 26.8 24 28.4 24 28.4Z"
            fill="#F4A8C4"
            stroke="#493366"
            strokeWidth="1"
            strokeLinejoin="round"
          />
        </svg>
      );

    /* 6. SUN & CLOUD — Smiling butter sun peeking behind a fluffy cloud */
    case "sun-cloud":
      return (
        <svg
          width={size}
          height={size}
          viewBox="0 0 48 48"
          fill="none"
          xmlns="http://www.w3.org/2000/svg"
          className={className}
          aria-label="Sunny Day cute sticker"
        >
          {/* Sun rays */}
          <line x1="29.5" y1="7.5" x2="29.5" y2="10.5" stroke="#493366" strokeWidth="1.6" strokeLinecap="round" />
          <line x1="39.5" y1="17.5" x2="42.5" y2="17.5" stroke="#493366" strokeWidth="1.6" strokeLinecap="round" />
          <line x1="36.8" y1="10.2" x2="38.8" y2="8.2" stroke="#493366" strokeWidth="1.6" strokeLinecap="round" />
          <line x1="22.2" y1="10.2" x2="20.2" y2="8.2" stroke="#493366" strokeWidth="1.6" strokeLinecap="round" />
          {/* Warm pastel sun */}
          <circle cx="29.5" cy="18.5" r="8" fill="#F9DE8B" stroke="#493366" strokeWidth="1.6" />
          {/* Fluffy sky-tinted cloud */}
          <path
            d="M14.5 36.5H32.5C36.1 36.5 39 33.8 39 30.3C39 27.1 36.6 24.5 33.4 24.2C32.4 20.4 29 17.8 24.8 17.8C20.5 17.8 17 20.7 16.2 24.7C12.6 24.9 9.8 27.6 9.8 31C9.8 34.1 11.9 36.5 14.5 36.5Z"
            fill="#EBF7FE"
            stroke="#493366"
            strokeWidth="1.7"
            strokeLinejoin="round"
          />
          {/* Cute kawaii cloud face */}
          <circle cx="20.8" cy="29.5" r="1.2" fill="#35234B" />
          <circle cx="27.8" cy="29.5" r="1.2" fill="#35234B" />
          <ellipse cx="18.2" cy="31.5" rx="1.8" ry="1.1" fill="#F7D6E4" />
          <ellipse cx="30.4" cy="31.5" rx="1.8" ry="1.1" fill="#F7D6E4" />
          <path d="M22.8 31.4C23.6 32.4 25 32.4 25.8 31.4" stroke="#493366" strokeWidth="1.2" strokeLinecap="round" />
        </svg>
      );

    /* 7. PAPER PLANE — Dreamy pastel jetset paper plane with sparkle trail */
    case "paper-plane":
      return (
        <svg
          width={size}
          height={size}
          viewBox="0 0 48 48"
          fill="none"
          xmlns="http://www.w3.org/2000/svg"
          className={className}
          aria-label="Window Seat Paper Plane cute sticker"
        >
          {/* Dotted flight trail */}
          <path
            d="M8.5 36.5C13 36.5 15 32.5 18 30.5"
            stroke="#A993C4"
            strokeWidth="1.6"
            strokeLinecap="round"
            strokeDasharray="2.2 3.2"
          />
          {/* Paper plane main wing */}
          <path
            d="M9.5 21.5L39.5 10.5L31 36.5L22.5 28.5L9.5 21.5Z"
            fill="#D4EBF9"
            stroke="#493366"
            strokeWidth="1.7"
            strokeLinejoin="round"
          />
          {/* Inner shaded fold */}
          <path
            d="M39.5 10.5L22.5 28.5L24.5 35.5L28 31.8"
            fill="#9BBCE6"
            stroke="#493366"
            strokeWidth="1.5"
            strokeLinejoin="round"
          />
          {/* Tiny stars */}
          <path
            d="M14 10L14.8 12.2L17 13L14.8 13.8L14 16L13.2 13.8L11 13L13.2 12.2L14 10Z"
            fill="#F9DE8B"
            stroke="#493366"
            strokeWidth="1"
            strokeLinejoin="round"
          />
          <circle cx="38.5" cy="27.5" r="2" fill="#F7D6E4" stroke="#493366" strokeWidth="1.1" />
        </svg>
      );

    /* 8. BLOSSOM / DAISY — Plump kawaii smiling pastel flower */
    case "blossom":
      return (
        <svg
          width={size}
          height={size}
          viewBox="0 0 48 48"
          fill="none"
          xmlns="http://www.w3.org/2000/svg"
          className={className}
          aria-label="Daisy Blossom cute sticker"
        >
          {/* 5 plump pastel petals */}
          <circle cx="24" cy="14" r="7" fill="#F7D6E4" stroke="#493366" strokeWidth="1.6" />
          <circle cx="33.5" cy="20.8" r="7" fill="#DFD2F7" stroke="#493366" strokeWidth="1.6" />
          <circle cx="29.8" cy="31.8" r="7" fill="#F7D6E4" stroke="#493366" strokeWidth="1.6" />
          <circle cx="18.2" cy="31.8" r="7" fill="#DFD2F7" stroke="#493366" strokeWidth="1.6" />
          <circle cx="14.5" cy="20.8" r="7" fill="#F7D6E4" stroke="#493366" strokeWidth="1.6" />
          {/* Sunny smiling flower center */}
          <circle cx="24" cy="24" r="7.5" fill="#F9DE8B" stroke="#493366" strokeWidth="1.6" />
          <circle cx="21.5" cy="23.2" r="1.1" fill="#35234B" />
          <circle cx="26.5" cy="23.2" r="1.1" fill="#35234B" />
          <ellipse cx="19.6" cy="25.2" rx="1.4" ry="0.9" fill="#F4A8C4" />
          <ellipse cx="28.4" cy="25.2" rx="1.4" ry="0.9" fill="#F4A8C4" />
          <path d="M22.4 25.6C23.2 26.6 24.8 26.6 25.6 25.6" stroke="#493366" strokeWidth="1.2" strokeLinecap="round" />
        </svg>
      );

    /* 9. NIGHT OWL — Dreamy crescent moon & twinkling lavender star */
    case "moon-star":
      return (
        <svg
          width={size}
          height={size}
          viewBox="0 0 48 48"
          fill="none"
          xmlns="http://www.w3.org/2000/svg"
          className={className}
          aria-label="Night Owl Moon cute sticker"
        >
          {/* Soft lavender night halo */}
          <circle cx="24" cy="24" r="16.5" fill="#F3EAFA" stroke="#493366" strokeWidth="1.5" />
          {/* Plump butter crescent moon */}
          <path
            d="M27.8 11.5C21.8 12.2 17.5 17.6 18.2 23.6C18.9 29.6 24.3 33.9 30.3 33.2C32.4 33 34.3 32.1 35.8 30.8C32.4 36.2 25.4 38.4 19.6 35.6C13.4 32.6 10.8 25.2 13.8 19C16.2 13.8 22 10.8 27.8 11.5Z"
            fill="#F9DE8B"
            stroke="#493366"
            strokeWidth="1.6"
            strokeLinejoin="round"
          />
          {/* Twinkling pastel star */}
          <path
            d="M31.5 15L32.6 18.2L35.8 19.3L32.6 20.4L31.5 23.6L30.4 20.4L27.2 19.3L30.4 18.2L31.5 15Z"
            fill="#F7D6E4"
            stroke="#493366"
            strokeWidth="1.2"
            strokeLinejoin="round"
          />
          <circle cx="27" cy="27" r="1.6" fill="#D4EBF9" />
        </svg>
      );

    /* 10. MOUNTAIN — Cozy pastel alpine peak with pine tree & sun */
    case "mountain":
      return (
        <svg
          width={size}
          height={size}
          viewBox="0 0 48 48"
          fill="none"
          xmlns="http://www.w3.org/2000/svg"
          className={className}
          aria-label="Alps Peak cute sticker"
        >
          {/* Warm blush sunrise */}
          <circle cx="34.5" cy="14" r="4.5" fill="#F9DE8B" stroke="#493366" strokeWidth="1.4" />
          {/* Back peak */}
          <path
            d="M19 37L30.5 18.5L41 37H19Z"
            fill="#DFD2F7"
            stroke="#493366"
            strokeWidth="1.6"
            strokeLinejoin="round"
          />
          {/* Front main mountain */}
          <path
            d="M7 37L20 13.5L33 37H7Z"
            fill="#D4EBF9"
            stroke="#493366"
            strokeWidth="1.7"
            strokeLinejoin="round"
          />
          {/* Snow cap */}
          <path
            d="M15.8 21.2L20 13.5L24.2 21.2L21.8 19.8L20 21.8L18.2 19.8L15.8 21.2Z"
            fill="#FFFDF9"
            stroke="#493366"
            strokeWidth="1.3"
            strokeLinejoin="round"
          />
          {/* Tiny sage pine tree */}
          <path
            d="M32 37L36 27.5L40 37H32Z"
            fill="#BFE0A4"
            stroke="#493366"
            strokeWidth="1.4"
            strokeLinejoin="round"
          />
          <line x1="36" y1="37" x2="36" y2="39.5" stroke="#493366" strokeWidth="1.6" strokeLinecap="round" />
        </svg>
      );

    /* ==================== LEGACY CITY-SPECIFIC STAMPS ==================== */

    /* TOKYO — Cutesy Shiba Inu with rosy cheeks & bandana */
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
          <path
            d="M11 20L10 9.5C10 8.5 11.1 8 11.9 8.6L20.5 14.5"
            fill="#F4C79B"
            stroke="#493366"
            strokeWidth="1.7"
            strokeLinejoin="round"
          />
          <path d="M13 17.5L12.5 11.5L17.5 15" fill="#F7D6E4" />
          <path
            d="M37 20L38 9.5C38 8.5 36.9 8 36.1 8.6L27.5 14.5"
            fill="#F4C79B"
            stroke="#493366"
            strokeWidth="1.7"
            strokeLinejoin="round"
          />
          <path d="M35 17.5L35.5 11.5L30.5 15" fill="#F7D6E4" />
          <path
            d="M9 26.5C9 18 15.5 13 24 13C32.5 13 39 18 39 26.5C39 34.5 32.5 39.5 24 39.5C15.5 39.5 9 34.5 9 26.5Z"
            fill="#F4C79B"
            stroke="#493366"
            strokeWidth="1.7"
          />
          <path
            d="M10.5 28.5C12.2 24.5 16.5 24.8 19.5 27C21.2 24.5 26.8 24.5 28.5 27C31.5 24.8 35.8 24.5 37.5 28.5C36.6 34.6 31.2 38.6 24 38.6C16.8 38.6 11.4 34.6 10.5 28.5Z"
            fill="#FFF8F0"
          />
          <ellipse cx="18.2" cy="20.4" rx="1.7" ry="1.1" fill="#FFF8F0" />
          <ellipse cx="29.8" cy="20.4" rx="1.7" ry="1.1" fill="#FFF8F0" />
          <circle cx="18.2" cy="24.8" r="1.7" fill="#35234B" />
          <circle cx="29.8" cy="24.8" r="1.7" fill="#35234B" />
          <circle cx="17.7" cy="24.2" r="0.55" fill="#FFFFFF" />
          <circle cx="29.3" cy="24.2" r="0.55" fill="#FFFFFF" />
          <ellipse cx="14.2" cy="28.6" rx="2.4" ry="1.4" fill="#F5B8D0" opacity="0.85" />
          <ellipse cx="33.8" cy="28.6" rx="2.4" ry="1.4" fill="#F5B8D0" opacity="0.85" />
          <ellipse cx="24" cy="27.8" rx="2" ry="1.4" fill="#493366" />
          <path
            d="M21.2 30.8C22 32 23.4 31.8 24 30.6C24.6 31.8 26 32 26.8 30.8"
            stroke="#493366"
            strokeWidth="1.5"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
          <path
            d="M19.5 38.5L24 41.8L28.5 38.5"
            fill="#DFD2F7"
            stroke="#493366"
            strokeWidth="1.4"
            strokeLinejoin="round"
          />
        </svg>
      );

    /* TOKYO ALT — Dreamy Pastel Poké-Pearl Charm */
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
          <path
            d="M8 24C8 15.16 15.16 8 24 8C32.84 8 40 15.16 40 24H8Z"
            fill="#E3C6F5"
            stroke="#493366"
            strokeWidth="1.7"
          />
          <path
            d="M14 15.5C16.2 12.8 19.6 11.4 23 11.4"
            stroke="#FFFFFF"
            strokeWidth="2.2"
            strokeLinecap="round"
            opacity="0.85"
          />
          <path
            d="M8 24H40C40 32.84 32.84 40 24 40C15.16 40 8 32.84 8 24Z"
            fill="#FFFDF9"
            stroke="#493366"
            strokeWidth="1.7"
          />
          <line x1="8.5" y1="24" x2="39.5" y2="24" stroke="#493366" strokeWidth="2.2" />
          <circle cx="24" cy="24" r="6.2" fill="#FFFFFF" stroke="#493366" strokeWidth="1.8" />
          <circle cx="24" cy="24" r="3.2" fill="#F6D5E4" stroke="#493366" strokeWidth="1.2" />
          <circle cx="23" cy="23" r="0.9" fill="#FFFFFF" />
          <path
            d="M38 10L38.9 12.6L41.5 13.5L38.9 14.4L38 17L37.1 14.4L34.5 13.5L37.1 12.6L38 10Z"
            fill="#FBF1C7"
            stroke="#493366"
            strokeWidth="1"
            strokeLinejoin="round"
          />
        </svg>
      );

    /* LISBON — Portuguese Azulejo Decorative Tile */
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
          <path d="M11 16.5C14 16.5 16.5 14 16.5 11" stroke="#5D8CC2" strokeWidth="1.4" strokeLinecap="round" />
          <path d="M37 16.5C34 16.5 31.5 14 31.5 11" stroke="#5D8CC2" strokeWidth="1.4" strokeLinecap="round" />
          <path d="M11 31.5C14 31.5 16.5 34 16.5 37" stroke="#5D8CC2" strokeWidth="1.4" strokeLinecap="round" />
          <path d="M37 31.5C34 31.5 31.5 34 31.5 37" stroke="#5D8CC2" strokeWidth="1.4" strokeLinecap="round" />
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
          <circle cx="17.5" cy="17.5" r="1.5" fill="#F2D179" />
          <circle cx="30.5" cy="17.5" r="1.5" fill="#F2D179" />
          <circle cx="17.5" cy="30.5" r="1.5" fill="#F2D179" />
          <circle cx="30.5" cy="30.5" r="1.5" fill="#F2D179" />
          <circle cx="24" cy="24" r="3" fill="#FFFFFF" stroke="#493366" strokeWidth="1.3" />
          <circle cx="24" cy="24" r="1.2" fill="#8466D6" />
        </svg>
      );

    /* SEOUL — Curved Hanok Eave & Pastel Moon */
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
          <circle cx="24" cy="24" r="17" fill="#F3EAFA" stroke="#493366" strokeWidth="1.5" />
          <path
            d="M30.5 13.2C27.6 13.8 25.8 16.6 26.5 19.4C27.1 21.8 29.4 23.4 31.9 23.1C29.8 24.6 26.9 24.3 25.1 22.4C23 20.2 23.1 16.6 25.4 14.5C26.9 13.2 28.8 12.8 30.5 13.2Z"
            fill="#F9DE8B"
            stroke="#493366"
            strokeWidth="1.2"
            strokeLinejoin="round"
          />
          <circle cx="16.5" cy="16.5" r="1.6" fill="#F6B8D2" />
          <circle cx="19.5" cy="14" r="1" fill="#D5C3EC" />
          <path
            d="M9.5 29C14.5 28.2 19 25.2 24 21.8C29 25.2 33.5 28.2 38.5 29L35.5 31.8H12.5L9.5 29Z"
            fill="#A98CE0"
            stroke="#493366"
            strokeWidth="1.5"
            strokeLinejoin="round"
          />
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

    /* CDMX / MEXICO — Cute Pastel Talavera Cactus Pot */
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
          <circle cx="24" cy="11" r="2.8" fill="#F4A8C7" stroke="#493366" strokeWidth="1.2" />
          <circle cx="24" cy="11" r="1" fill="#FBF1C7" />
          <circle cx="22" cy="21" r="1" fill="#35234B" />
          <circle cx="26" cy="21" r="1" fill="#35234B" />
          <path d="M22.8 23.2C23.5 23.9 24.5 23.9 25.2 23.2" stroke="#493366" strokeWidth="1.1" strokeLinecap="round" />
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
          <circle cx="21" cy="35" r="1.2" fill="#FFF8F0" />
          <circle cx="24" cy="35" r="1.2" fill="#DFD2F7" />
          <circle cx="27" cy="35" r="1.2" fill="#FFF8F0" />
        </svg>
      );

    /* KYOTO — Ceramic Matcha Bowl */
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
          <path d="M19 14C19 11.5 21 11.5 21 9" stroke="#A993C4" strokeWidth="1.5" strokeLinecap="round" />
          <path d="M27 14C27 11.5 29 11.5 29 9" stroke="#A993C4" strokeWidth="1.5" strokeLinecap="round" />
          <ellipse cx="24" cy="21" rx="14.5" ry="4.8" fill="#C6E3A6" stroke="#493366" strokeWidth="1.6" />
          <path d="M17.5 21C20 19.6 24 22.2 29.5 20.6" stroke="#FFFFFF" strokeWidth="1.4" strokeLinecap="round" opacity="0.8" />
          <path
            d="M9.5 21.5C9.5 31.5 15.4 37.8 24 37.8C32.6 37.8 38.5 31.5 38.5 21.5C35.2 24.4 29.9 25.8 24 25.8C18.1 25.8 12.8 24.4 9.5 21.5Z"
            fill="#EAE0FA"
            stroke="#493366"
            strokeWidth="1.6"
            strokeLinejoin="round"
          />
          <rect x="18.5" y="37.5" width="11" height="2.6" rx="1.3" fill="#D5C3EC" stroke="#493366" strokeWidth="1.3" />
          <circle cx="24" cy="31.5" r="2.2" fill="#F6D5E4" />
        </svg>
      );

    /* PARIS — Cute Flaky Butter Croissant */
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
          <path d="M18.5 17.5C17.2 21.5 17.2 26 18.8 30.2" stroke="#493366" strokeWidth="1.5" strokeLinecap="round" />
          <path d="M29.5 17.5C30.8 21.5 30.8 26 29.2 30.2" stroke="#493366" strokeWidth="1.5" strokeLinecap="round" />
          <path d="M13 21.8C12.8 24.8 13.4 27.6 14.8 30" stroke="#493366" strokeWidth="1.3" strokeLinecap="round" />
          <path d="M35 21.8C35.2 24.8 34.6 27.6 33.2 30" stroke="#493366" strokeWidth="1.3" strokeLinecap="round" />
          <path d="M24 9L24.8 11.3L27 12L24.8 12.7L24 15L23.2 12.7L21 12L23.2 11.3L24 9Z" fill="#DFD2F7" stroke="#493366" strokeWidth="1" />
        </svg>
      );

    /* NEW YORK — Cute Pastel Blush Big Apple */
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

    /* LONDON — Cute Porcelain Teacup */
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
          <path d="M33.5 21.5H36C38.2 21.5 39.8 23.2 39.8 25.3C39.8 27.4 38.2 29 36 29H32.5" stroke="#493366" strokeWidth="1.7" strokeLinecap="round" />
          <path
            d="M11.5 19.5H34V27C34 32.8 29.3 36.5 22.75 36.5C16.2 36.5 11.5 32.8 11.5 27V19.5Z"
            fill="#D4EBF9"
            stroke="#493366"
            strokeWidth="1.7"
            strokeLinejoin="round"
          />
          <ellipse cx="22.8" cy="38.2" rx="13.5" ry="2.5" fill="#F5F0FB" stroke="#493366" strokeWidth="1.5" />
          <circle cx="22.8" cy="27.2" r="2.2" fill="#F6D5E4" />
        </svg>
      );

    /* ITALY — Two-Scoop Pastel Gelato Cone */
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
          <circle cx="27.5" cy="17.5" r="6.5" fill="#DCECC9" stroke="#493366" strokeWidth="1.6" />
          <circle cx="20.5" cy="19" r="7" fill="#F6D5E4" stroke="#493366" strokeWidth="1.6" />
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

    /* DEFAULT — Abstracted Oyster Shell & Pearl */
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
