export type PearlCategory =
  | "Coffee & Tea"
  | "Dining"
  | "Culture & Art"
  | "Hidden Gem"
  | "Architecture"
  | "Nightlife"
  | "Nature & Parks"
  | "Shopping & Craft";

export interface PearlNearbyRecommendation {
  id: string;
  name: string;
  lat: number;
  lng: number;
  category: PearlCategory | string;
  neighborhood: string;
  estimatedDurationMins: number;
  vibeTags: string[];
  summary: string;
  whyPairWithThis: string;
  distanceNote: string;
  websiteUrl?: string;
}

export interface PearlInsights {
  bestMoment: string;
  insiderTips: string[];
  nearbyRecommendations: PearlNearbyRecommendation[];
  generatedAt: string;
  aiMode: "gemini" | "demo";
}

export interface Pearl {
  id: string;
  name: string;
  lat: number;
  lng: number;
  category: PearlCategory | string;
  neighborhood: string;
  estimatedDurationMins: number;
  vibeTags: string[];
  summary: string;
  sourceNote?: string;
  sourceUrl?: string;
  websiteUrl?: string;
  personalNotes?: string;
  insights?: PearlInsights | null;
  createdAt: string;
}

export type TripPace = "Relaxed" | "Balanced" | "Packed";

export type FocusTag =
  | "Food"
  | "Culture"
  | "Hidden Gems"
  | "Architecture"
  | "Nightlife"
  | "Nature";

export interface ItineraryStop {
  pearlId: string;
  name: string;
  lat: number;
  lng: number;
  neighborhood: string;
  category: string;
  timeBlock: string;
  dwellMins: number;
  transitNote: string;
  tip: string;
}

export interface ItineraryDay {
  dayNumber: number;
  title: string;
  areaFocus: string;
  rationale: string;
  stops: ItineraryStop[];
}

export interface ItineraryPlan {
  tripTitle: string;
  durationDays: number;
  pace: TripPace;
  focusTags: FocusTag[];
  days: ItineraryDay[];
  generatedAt: string;
  aiMode: "gemini" | "demo";
}

export interface TimelyEvent {
  id: string;
  title: string;
  venue: string;
  neighborhood: string;
  category: string; // Exhibition, Pop-Up, Festival, Market, Performance
  dateWindow: string;
  lat: number;
  lng: number;
  summary: string;
  whyTimely: string;
  sourceUrl?: string;
}

export interface TimelyEventsBundle {
  dateSummary: string;
  events: TimelyEvent[];
  researchedAt: string;
  aiMode: "gemini" | "demo";
}

export interface TravelVibeProfile {
  headline: string;
  description: string;
  topTasteTags: string[];
  signatureNeighborhood: string;
}

export interface HiddenPearl {
  id: string;
  name: string;
  lat: number;
  lng: number;
  category: PearlCategory | string;
  neighborhood: string;
  estimatedDurationMins: number;
  vibeTags: string[];
  summary: string;
  whyYouWillLoveIt: string;
  alongTheWayNote?: string;
  websiteUrl?: string;
}

export interface RecommendationBundle {
  vibeProfile: TravelVibeProfile;
  hiddenPearls: HiddenPearl[];
  generatedAt: string;
  aiMode: "gemini" | "demo";
}

export type ProjectAccent =
  | "violet"
  | "magenta"
  | "lime"
  | "tangerine"
  | "cyan"
  | "butter"
  | "sage"
  | "berry"
  | "terracotta"
  | "cobalt";
export type DateMode = "exact" | "flexible";

export interface HotelStay {
  name: string;
  address?: string;
  neighborhood?: string;
  lat: number;
  lng: number;
  notes?: string;
}

export interface ProjectBrief {
  name: string;
  destination: string;
  placesToGo: string;
  dateMode?: DateMode;
  startDate: string;
  endDate: string;
  flexibleDays?: number;
  flexibleWindow?: string;
  hotel?: HotelStay | null;
  instructions: string;
}

export interface ProjectCollaborator {
  userId: string;
  displayName: string;
  email?: string;
  role: "owner" | "editor";
  joinedAt: string;
}

export type CanvasPaperStyle = "lined" | "grid" | "blank";

export type StickyNoteColor = "butter" | "rose" | "lilac" | "matcha" | "sky";

export interface CanvasStickyNote {
  id: string;
  text: string;
  color: StickyNoteColor;
  done?: boolean;
  createdAt: string;
}

export type TravelMode = "walk" | "subway" | "drive";

export interface TransitCanvasNote {
  preferredMode?: TravelMode;
  customNote?: string;
  dismissed?: boolean;
}

export interface ProjectCanvas {
  content: string;
  paperStyle: CanvasPaperStyle;
  stickyNotes: CanvasStickyNote[];
  transitNote?: TransitCanvasNote | null;
  updatedAt: string;
}

export interface TravelProject extends ProjectBrief {
  id: string;
  shareId?: string;
  collaborationEnabled?: boolean;
  ownerId?: string;
  ownerName?: string;
  collaborators?: ProjectCollaborator[];
  version?: number;
  lastEditedBy?: string;
  accent: ProjectAccent;
  emoji: string;
  pearls: Pearl[];
  itinerary: ItineraryPlan | null;
  timelyEvents?: TimelyEventsBundle | null;
  recommendations: RecommendationBundle | null;
  canvas?: ProjectCanvas | null;
  googleMapUrl?: string;
  agentMessages?: AgentChatMessage[];
  createdAt: string;
  updatedAt: string;
}

export function generateShareId(): string {
  const alphabet = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";
  const block = (len: number) =>
    Array.from(
      { length: len },
      () => alphabet[Math.floor(Math.random() * alphabet.length)]
    ).join("");
  return `PERLA-${block(4)}-${block(4)}`;
}

export interface AgentSuggestedPearl {
  name: string;
  lat: number;
  lng: number;
  category: string;
  neighborhood: string;
  estimatedDurationMins: number;
  vibeTags: string[];
  summary: string;
  websiteUrl?: string;
}

export interface AgentChatMessage {
  id: string;
  role: "user" | "assistant";
  content: string;
  suggestedPearls?: AgentSuggestedPearl[];
  autoAddedNames?: string[];
  detectedHotel?: HotelStay | null;
  createdAt: string;
}

export type ActiveTab = "pearls" | "itinerary" | "hidden" | "canvas";

// Vibrant yet harmonious cool editorial route day palette
export const DAY_COLORS = [
  "#6D4AFF", // Day 1: Royal Iris
  "#E45A9D", // Day 2: Berry Orchid
  "#F97E58", // Day 3: Sunset Coral
  "#1DA1DC", // Day 4: Poolside Cyan
  "#5AB868", // Day 5: Fresh Jade
  "#9B5DE5", // Day 6: Ultraviolet
  "#F15BB5", // Day 7: Flamingo Pink
] as const;

export function getDayColor(dayNumber: number): string {
  return DAY_COLORS[(Math.max(1, dayNumber) - 1) % DAY_COLORS.length];
}

// Curated Stationery Journal & Mildliner folder colorways (10 themes)
export const PROJECT_ACCENTS: Record<
  ProjectAccent,
  {
    label: string;
    shortLabel: string;
    bg: string;
    tabBg: string;
    softBg: string;
    text: string;
    border: string;
    hex: string;
    coverBg: string;
    coverHex: string;
    patternClass: string;
    tapeBg: string;
    tapePattern: string;
    inkAccent: string;
    doodleFill: string;
  }
> = {
  violet: {
    label: "Grape Soda",
    shortLabel: "Grape",
    bg: "bg-gradient-to-br from-[#815EFF] to-[#A67BFF]",
    tabBg: "bg-[#815EFF]",
    softBg: "bg-[#F2ECFF]",
    text: "text-white",
    border: "border-[#7251FF]",
    hex: "#815EFF",
    coverBg: "bg-[#EAE2FF]",
    coverHex: "#EAE2FF",
    patternClass: "perla-pattern-polka",
    tapeBg: "bg-[#F5E9B8]/90",
    tapePattern: "perla-tape-stripes",
    inkAccent: "#7251FF",
    doodleFill: "#FFF1B8",
  },
  magenta: {
    label: "Strawberry Milk",
    shortLabel: "Strawberry",
    bg: "bg-gradient-to-br from-[#EE66A2] to-[#F787BA]",
    tabBg: "bg-[#EE66A2]",
    softBg: "bg-[#FFF0F7]",
    text: "text-white",
    border: "border-[#E35694]",
    hex: "#EE66A2",
    coverBg: "bg-[#FFE1EE]",
    coverHex: "#FFE1EE",
    patternClass: "perla-pattern-grid",
    tapeBg: "bg-[#E2D8FF]/90",
    tapePattern: "perla-tape-dots",
    inkAccent: "#D94688",
    doodleFill: "#FFD1E6",
  },
  lime: {
    label: "Matcha Gel-Pen",
    shortLabel: "Matcha",
    bg: "bg-gradient-to-br from-[#8FD464] to-[#B2E482]",
    tabBg: "bg-[#8FD464]",
    softBg: "bg-[#F1FAE6]",
    text: "text-[#1E3B16]",
    border: "border-[#7CC252]",
    hex: "#8FD464",
    coverBg: "bg-[#E3F5C8]",
    coverHex: "#E3F5C8",
    patternClass: "perla-pattern-diag",
    tapeBg: "bg-[#FFE2CC]/90",
    tapePattern: "perla-tape-gingham",
    inkAccent: "#4E8E35",
    doodleFill: "#FFF1B8",
  },
  tangerine: {
    label: "Clementine",
    shortLabel: "Clementine",
    bg: "bg-gradient-to-br from-[#FB8458] to-[#FFA474]",
    tabBg: "bg-[#FB8458]",
    softBg: "bg-[#FFF2EA]",
    text: "text-white",
    border: "border-[#F07548]",
    hex: "#FB8458",
    coverBg: "bg-[#FFE5D3]",
    coverHex: "#FFE5D3",
    patternClass: "perla-pattern-cross",
    tapeBg: "bg-[#D5ECFF]/90",
    tapePattern: "perla-tape-stripes",
    inkAccent: "#D96032",
    doodleFill: "#FFD79E",
  },
  cyan: {
    label: "Cerulean Sticker",
    shortLabel: "Cerulean",
    bg: "bg-gradient-to-br from-[#47B2EA] to-[#74CCF8]",
    tabBg: "bg-[#47B2EA]",
    softBg: "bg-[#EBF7FE]",
    text: "text-white",
    border: "border-[#36A2DC]",
    hex: "#47B2EA",
    coverBg: "bg-[#DBF0FF]",
    coverHex: "#DBF0FF",
    patternClass: "perla-pattern-waves",
    tapeBg: "bg-[#FFE0EE]/90",
    tapePattern: "perla-tape-dots",
    inkAccent: "#2784BA",
    doodleFill: "#FFF1B8",
  },
  butter: {
    label: "Honey Butter",
    shortLabel: "Honey",
    bg: "bg-gradient-to-br from-[#D99B1C] to-[#F2BC46]",
    tabBg: "bg-[#E4A829]",
    softBg: "bg-[#FFF8DD]",
    text: "text-[#3D2905]",
    border: "border-[#CC8F16]",
    hex: "#D99B1C",
    coverBg: "bg-[#FFF2C2]",
    coverHex: "#FFF2C2",
    patternClass: "perla-pattern-polka",
    tapeBg: "bg-[#E3D7FF]/90",
    tapePattern: "perla-tape-gingham",
    inkAccent: "#B37A0E",
    doodleFill: "#FFD79E",
  },
  sage: {
    label: "Eucalyptus Tea",
    shortLabel: "Eucalyptus",
    bg: "bg-gradient-to-br from-[#37917D] to-[#63B8A4]",
    tabBg: "bg-[#37917D]",
    softBg: "bg-[#EBF8F4]",
    text: "text-white",
    border: "border-[#2D7A69]",
    hex: "#37917D",
    coverBg: "bg-[#D9F2E9]",
    coverHex: "#D9F2E9",
    patternClass: "perla-pattern-waves",
    tapeBg: "bg-[#FFF0B8]/90",
    tapePattern: "perla-tape-stripes",
    inkAccent: "#2B7A68",
    doodleFill: "#FFF1B8",
  },
  berry: {
    label: "Plum Fig",
    shortLabel: "Plum Fig",
    bg: "bg-gradient-to-br from-[#A14084] to-[#C665A9]",
    tabBg: "bg-[#A14084]",
    softBg: "bg-[#FBEFF8]",
    text: "text-white",
    border: "border-[#8B3270]",
    hex: "#A14084",
    coverBg: "bg-[#F5DCEF]",
    coverHex: "#F5DCEF",
    patternClass: "perla-pattern-diag",
    tapeBg: "bg-[#F5E9B8]/90",
    tapePattern: "perla-tape-dots",
    inkAccent: "#8F3273",
    doodleFill: "#FFD1E6",
  },
  terracotta: {
    label: "Clay Postcard",
    shortLabel: "Clay",
    bg: "bg-gradient-to-br from-[#C85A40] to-[#E37E63]",
    tabBg: "bg-[#C85A40]",
    softBg: "bg-[#FDF0EC]",
    text: "text-white",
    border: "border-[#B24A32]",
    hex: "#C85A40",
    coverBg: "bg-[#F8DFD6]",
    coverHex: "#F8DFD6",
    patternClass: "perla-pattern-grid",
    tapeBg: "bg-[#D9F2E9]/90",
    tapePattern: "perla-tape-stripes",
    inkAccent: "#B34931",
    doodleFill: "#FFF1B8",
  },
  cobalt: {
    label: "Indigo Denim",
    shortLabel: "Indigo",
    bg: "bg-gradient-to-br from-[#4364D1] to-[#6B8AE8]",
    tabBg: "bg-[#4364D1]",
    softBg: "bg-[#EEF2FF]",
    text: "text-white",
    border: "border-[#3453BA]",
    hex: "#4364D1",
    coverBg: "bg-[#DFE7FF]",
    coverHex: "#DFE7FF",
    patternClass: "perla-pattern-cross",
    tapeBg: "bg-[#FFE0EE]/90",
    tapePattern: "perla-tape-gingham",
    inkAccent: "#3654BD",
    doodleFill: "#D6EEFF",
  },
};

export const PROJECT_ACCENT_LIST: ProjectAccent[] = [
  "violet",
  "magenta",
  "lime",
  "tangerine",
  "cyan",
  "butter",
  "sage",
  "berry",
  "terracotta",
  "cobalt",
];

export function computeTripDays(
  startDate: string,
  endDate: string,
  dateMode?: DateMode,
  flexibleDays?: number
): number {
  if (dateMode === "flexible") {
    return Math.max(1, Math.min(14, flexibleDays || 4));
  }
  if (!startDate || !endDate) return 3;
  const start = new Date(`${startDate}T12:00:00`);
  const end = new Date(`${endDate}T12:00:00`);
  if (Number.isNaN(start.getTime()) || Number.isNaN(end.getTime())) return 3;
  const diff = Math.round((end.getTime() - start.getTime()) / 86400000) + 1;
  return Math.max(1, Math.min(14, diff));
}

export function formatDateRange(
  startDate: string,
  endDate: string,
  dateMode?: DateMode,
  flexibleDays?: number,
  flexibleWindow?: string
): string {
  if (dateMode === "flexible") {
    const days = flexibleDays || 4;
    const win =
      flexibleWindow && flexibleWindow !== "Anytime"
        ? ` · ${flexibleWindow}`
        : "";
    return `Flexible${win} (${days} ${days === 1 ? "day" : "days"})`;
  }
  if (!startDate && !endDate) return "Dates flexible";
  const fmt = (iso: string) => {
    const d = new Date(`${iso}T12:00:00`);
    if (Number.isNaN(d.getTime())) return iso;
    return d.toLocaleDateString("en-US", {
      month: "short",
      day: "numeric",
    });
  };
  if (startDate && endDate) {
    const year = endDate.slice(0, 4);
    return `${fmt(startDate)} – ${fmt(endDate)}, ${year}`;
  }
  return fmt(startDate || endDate);
}

/**
 * Signed-in user account record (public-safe fields; password hash never leaves server/vault).
 */
export interface UserAccount {
  id: string;
  email: string;
  displayName: string;
  createdAt: string;
}

/**
 * A user's reusable customized place stored in their personal database library.
 */
export interface CustomPlace {
  id: string;
  name: string;
  city: string;
  neighborhood: string;
  category: string;
  lat: number;
  lng: number;
  estimatedDurationMins: number;
  notes: string;
  sourceUrl?: string;
  vibeTags: string[];
  createdAt: string;
  updatedAt: string;
}

export type DatabaseBackendKind = "supabase" | "server-db" | "browser-vault";
