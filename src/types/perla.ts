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

export type ProjectAccent = "violet" | "magenta" | "lime" | "tangerine" | "cyan";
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

// Grape Soda & Stationery Journal folder colorways
export const PROJECT_ACCENTS: Record<
  ProjectAccent,
  {
    label: string;
    bg: string;
    tabBg: string;
    softBg: string;
    text: string;
    border: string;
    hex: string;
  }
> = {
  violet: {
    label: "Grape Soda",
    bg: "bg-gradient-to-br from-[#815EFF] to-[#A67BFF]",
    tabBg: "bg-[#815EFF]",
    softBg: "bg-[#F2ECFF]",
    text: "text-white",
    border: "border-[#7251FF]",
    hex: "#815EFF",
  },
  magenta: {
    label: "Strawberry Milk",
    bg: "bg-gradient-to-br from-[#EE66A2] to-[#F787BA]",
    tabBg: "bg-[#EE66A2]",
    softBg: "bg-[#FFF0F7]",
    text: "text-white",
    border: "border-[#E35694]",
    hex: "#EE66A2",
  },
  lime: {
    label: "Matcha Gel-Pen",
    bg: "bg-gradient-to-br from-[#8FD464] to-[#B2E482]",
    tabBg: "bg-[#8FD464]",
    softBg: "bg-[#F1FAE6]",
    text: "text-[#1E3B16]",
    border: "border-[#7CC252]",
    hex: "#8FD464",
  },
  tangerine: {
    label: "Clementine",
    bg: "bg-gradient-to-br from-[#FB8458] to-[#FFA474]",
    tabBg: "bg-[#FB8458]",
    softBg: "bg-[#FFF2EA]",
    text: "text-white",
    border: "border-[#F07548]",
    hex: "#FB8458",
  },
  cyan: {
    label: "Cerulean Sticker",
    bg: "bg-gradient-to-br from-[#47B2EA] to-[#74CCF8]",
    tabBg: "bg-[#47B2EA]",
    softBg: "bg-[#EBF7FE]",
    text: "text-white",
    border: "border-[#36A2DC]",
    hex: "#47B2EA",
  },
};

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
