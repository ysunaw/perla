export type HandwrittenFontId =
  | "over-the-rainbow"
  | "reenie-beanie"
  | "dawning-of-a-new-day"
  | "cedarville-cursive"
  | "homemade-apple";

export interface HandwrittenFontOption {
  id: HandwrittenFontId;
  name: string;
  tagline: string;
  description: string;
  cssFamily: string;
  /** Optical size multiplier relative to Over the Rainbow (1.0) so all 5 fonts stay visually balanced. */
  scale: number;
  /** Preview size inside the Settings picker cards */
  previewPx: number;
  isDefault?: boolean;
  swatchBg: string;
  swatchInk: string;
}

export const DEFAULT_HANDWRITTEN_FONT_ID: HandwrittenFontId =
  "over-the-rainbow";

export const HANDWRITTEN_FONT_STORAGE_KEY = "perla:v2:handwritten-font";

export const HANDWRITTEN_FONT_OPTIONS: HandwrittenFontOption[] = [
  {
    id: "over-the-rainbow",
    name: "Over the Rainbow",
    tagline: "Casual Slanted Notebook Script",
    description:
      "Relaxed, natural slanted ballpoint pen with organic letter connections — true everyday journal ink.",
    cssFamily: "'Over the Rainbow', cursive",
    scale: 1,
    previewPx: 21,
    isDefault: true,
    swatchBg: "#F8DFD6",
    swatchInk: "#8C3616",
  },
  {
    id: "reenie-beanie",
    name: "Reenie Beanie",
    tagline: "Authentic Biro / Ballpoint Pen",
    description:
      "Thin, breezy everyday ballpoint scribble-print with understated Moleskine margin character.",
    cssFamily: "'Reenie Beanie', cursive",
    scale: 1.32,
    previewPx: 29,
    swatchBg: "#FFF2C2",
    swatchInk: "#6E4D0D",
  },
  {
    id: "dawning-of-a-new-day",
    name: "Dawning of a New Day",
    tagline: "Delicate Flowing Ballpoint Script",
    description:
      "Slender, airy connected cursive with graceful human rhythm — like a handwritten European postcard.",
    cssFamily: "'Dawning of a New Day', cursive",
    scale: 1.3,
    previewPx: 28,
    swatchBg: "#FFE1EE",
    swatchInk: "#871E4F",
  },
  {
    id: "cedarville-cursive",
    name: "Cedarville Cursive",
    tagline: "Unpretentious Daily Cursive",
    description:
      "Soft, genuine everyday cursive without heavy calligraphy flourishes. Warm, quiet, and personal.",
    cssFamily: "'Cedarville Cursive', cursive",
    scale: 1.08,
    previewPx: 23,
    swatchBg: "#E7F6D5",
    swatchInk: "#2E5418",
  },
  {
    id: "homemade-apple",
    name: "Homemade Apple",
    tagline: "Warm Organic Ink Cursive",
    description:
      "Expressive, hand-inked cursive with natural baseline bounce and cozy scrapbook charm.",
    cssFamily: "'Homemade Apple', cursive",
    scale: 0.85,
    previewPx: 18,
    swatchBg: "#FFE7D4",
    swatchInk: "#8F4112",
  },
];

export const HANDWRITTEN_FONT_MAP: Record<
  HandwrittenFontId,
  HandwrittenFontOption
> = Object.fromEntries(
  HANDWRITTEN_FONT_OPTIONS.map((opt) => [opt.id, opt])
) as Record<HandwrittenFontId, HandwrittenFontOption>;

export function isHandwrittenFontId(
  value: unknown
): value is HandwrittenFontId {
  return (
    typeof value === "string" &&
    Object.prototype.hasOwnProperty.call(HANDWRITTEN_FONT_MAP, value)
  );
}

export function loadSavedHandwrittenFont(): HandwrittenFontId {
  if (typeof window === "undefined") return DEFAULT_HANDWRITTEN_FONT_ID;
  try {
    const raw = window.localStorage.getItem(HANDWRITTEN_FONT_STORAGE_KEY);
    if (isHandwrittenFontId(raw)) return raw;
  } catch {
    // Ignore privacy-mode storage errors
  }
  return DEFAULT_HANDWRITTEN_FONT_ID;
}

export function saveHandwrittenFont(id: HandwrittenFontId): void {
  if (typeof window === "undefined") return;
  try {
    window.localStorage.setItem(HANDWRITTEN_FONT_STORAGE_KEY, id);
  } catch {
    // Ignore storage quota errors
  }
}

export function applyHandwrittenFontToDocument(id: HandwrittenFontId): void {
  if (typeof document === "undefined") return;
  document.documentElement.dataset.perlaFont = id;
}
