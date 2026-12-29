import { z } from "zod";

export const HotelStaySchema = z.object({
  name: z.string().min(1),
  address: z.string().optional(),
  neighborhood: z.string().optional(),
  lat: z.number().min(-90).max(90),
  lng: z.number().min(-180).max(180),
  notes: z.string().optional(),
});

export const ProjectBriefInputSchema = z
  .object({
    name: z.string().optional(),
    destination: z.string().optional(),
    placesToGo: z.string().optional(),
    dateMode: z.enum(["exact", "flexible"]).optional(),
    startDate: z.string().optional(),
    endDate: z.string().optional(),
    flexibleDays: z.number().int().min(1).max(30).optional(),
    flexibleWindow: z.string().optional(),
    hotel: HotelStaySchema.nullable().optional(),
    instructions: z.string().optional(),
  })
  .optional();

export const PearlInputSchema = z.object({
  id: z.string().min(1),
  name: z.string().min(1),
  lat: z.number().min(-90).max(90),
  lng: z.number().min(-180).max(180),
  category: z.string().min(1),
  neighborhood: z.string().min(1),
  estimatedDurationMins: z.number().int().min(10).max(480),
  vibeTags: z.array(z.string()).default([]),
  summary: z.string().default(""),
});

// 1. /api/extract
export const ExtractRequestSchema = z.object({
  text: z
    .string()
    .trim()
    .min(3, "Please paste a link, caption, or travel note to shuck.")
    .max(6000, "Input is a bit too long — please trim it to under 6,000 characters."),
  contextCity: z.string().trim().optional(),
  projectBrief: ProjectBriefInputSchema,
});

export const ExtractedPearlSchema = z.object({
  name: z.string().min(1),
  lat: z.number().min(-90).max(90),
  lng: z.number().min(-180).max(180),
  category: z.string().min(1),
  neighborhood: z.string().min(1),
  estimatedDurationMins: z.number().int().min(15).max(360),
  vibeTags: z.array(z.string().min(1)).min(1).max(5),
  summary: z.string().min(10).max(400),
  websiteUrl: z
    .string()
    .trim()
    .max(1000)
    .optional()
    .transform((v) => (v && /^https?:\/\//i.test(v) ? v : undefined)),
});

// 2. /api/itinerary
export const TripPaceSchema = z.enum(["Relaxed", "Balanced", "Packed"]);

export const FocusTagSchema = z.enum([
  "Food",
  "Culture",
  "Hidden Gems",
  "Architecture",
  "Nightlife",
  "Nature",
]);

export const ItineraryRequestSchema = z.object({
  pearls: z
    .array(PearlInputSchema)
    .min(1, "Save at least one Pearl before building an itinerary."),
  durationDays: z.number().int().min(1).max(14),
  pace: TripPaceSchema,
  focusTags: z.array(FocusTagSchema).default([]),
  projectBrief: ProjectBriefInputSchema,
});

export const ItineraryStopSchema = z.object({
  pearlId: z.string().min(1),
  name: z.string().min(1),
  lat: z.number().min(-90).max(90),
  lng: z.number().min(-180).max(180),
  neighborhood: z.string().min(1),
  category: z.string().min(1),
  timeBlock: z.string().min(3),
  dwellMins: z.number().int().min(15).max(360),
  transitNote: z.string().min(1),
  tip: z.string().min(1),
});

export const ItineraryDaySchema = z.object({
  dayNumber: z.number().int().min(1).max(14),
  title: z.string().min(1),
  areaFocus: z.string().min(1),
  rationale: z.string().min(1),
  stops: z.array(ItineraryStopSchema),
});

export const ItineraryResponseSchema = z.object({
  tripTitle: z.string().min(1),
  days: z.array(ItineraryDaySchema).min(1),
});

// 3. /api/recommend — Natural "Along the Way" discovery (no fixed count)
export const RecommendRequestSchema = z.object({
  pearls: z
    .array(PearlInputSchema)
    .min(1, "Save at least one Pearl so PERLA can trace spots along your path."),
  projectBrief: ProjectBriefInputSchema,
});

export const TravelVibeProfileSchema = z.object({
  headline: z.string().min(4),
  description: z.string().min(10),
  topTasteTags: z.array(z.string().min(1)).min(3).max(6),
  signatureNeighborhood: z.string().min(1),
});

export const HiddenPearlResponseItemSchema = z.object({
  name: z.string().min(1),
  lat: z.number().min(-90).max(90),
  lng: z.number().min(-180).max(180),
  category: z.string().min(1),
  neighborhood: z.string().min(1),
  estimatedDurationMins: z.number().int().min(15).max(300),
  vibeTags: z.array(z.string().min(1)).min(2).max(4),
  summary: z.string().min(10),
  whyYouWillLoveIt: z.string().min(10),
  alongTheWayNote: z.string().optional(),
  websiteUrl: z
    .string()
    .trim()
    .max(1000)
    .optional()
    .transform((v) => (v && /^https?:\/\//i.test(v) ? v : undefined)),
});

export const RecommendResponseSchema = z.object({
  vibeProfile: TravelVibeProfileSchema,
  hiddenPearls: z.array(HiddenPearlResponseItemSchema).min(1).max(12),
});

// 4. /api/events — Timely Events & Special Exhibitions within trip dates
export const TimelyEventsRequestSchema = z.object({
  pearls: z.array(PearlInputSchema).default([]),
  projectBrief: ProjectBriefInputSchema,
});

export const TimelyEventItemSchema = z.object({
  title: z.string().min(2),
  venue: z.string().min(2),
  neighborhood: z.string().min(1),
  category: z.string().min(2),
  dateWindow: z.string().min(2),
  lat: z.number().min(-90).max(90),
  lng: z.number().min(-180).max(180),
  summary: z.string().min(8),
  whyTimely: z.string().min(6),
  sourceUrl: z.string().optional(),
});

export const TimelyEventsResponseSchema = z.object({
  dateSummary: z.string().min(2),
  events: z.array(TimelyEventItemSchema).min(1).max(8),
});

// 5. /api/agent — Hovering Smart Travel Agent
export const AgentRequestSchema = z.object({
  message: z
    .string()
    .trim()
    .min(1, "Say hi or paste a spot link for Perla Agent.")
    .max(5000),
  history: z
    .array(
      z.object({
        role: z.enum(["user", "assistant"]),
        content: z.string(),
      })
    )
    .max(12)
    .default([]),
  pearls: z.array(PearlInputSchema).default([]),
  projectBrief: ProjectBriefInputSchema,
});

export const AgentResponseSchema = z.object({
  reply: z.string().min(2),
  intent: z
    .enum(["add_spots", "set_hotel", "recommend", "answer"])
    .default("answer"),
  suggestedPearls: z.array(ExtractedPearlSchema).max(6).default([]),
  detectedHotel: HotelStaySchema.nullable().optional(),
});

// 6. Auth & Profile APIs
export const SignupRequestSchema = z.object({
  email: z.string().trim().email("Please enter a valid email address."),
  password: z
    .string()
    .min(6, "Password must be at least 6 characters long.")
    .max(128, "Password must be under 128 characters."),
  displayName: z.string().trim().max(60).optional(),
  initialProjects: z.array(z.any()).optional(),
  initialCustomPlaces: z.array(z.any()).optional(),
});

export const LoginRequestSchema = z.object({
  email: z.string().trim().email("Please enter a valid email address."),
  password: z.string().min(1, "Password is required.").max(128),
});

export const UpdateProfileSchema = z.object({
  displayName: z
    .string()
    .trim()
    .min(1, "Display name cannot be empty.")
    .max(60, "Display name must be under 60 characters.")
    .optional(),
  currentPassword: z.string().min(1).max(128).optional(),
  newPassword: z
    .string()
    .min(6, "New password must be at least 6 characters long.")
    .max(128)
    .optional(),
});

// 7. Granular Project, Pearl & Custom Place REST APIs
export const ProjectAccentSchema = z.enum([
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
]);

export const CreateProjectRequestSchema = z.object({
  id: z.string().trim().min(1).max(80).optional(),
  name: z.string().trim().min(1, "Trip name is required.").max(120),
  destination: z.string().trim().min(1, "Destination is required.").max(120),
  placesToGo: z.string().trim().max(400).default(""),
  dateMode: z.enum(["exact", "flexible"]).default("exact"),
  startDate: z.string().default(""),
  endDate: z.string().default(""),
  flexibleDays: z.number().int().min(1).max(30).optional(),
  flexibleWindow: z.string().max(80).optional(),
  hotel: HotelStaySchema.nullable().optional(),
  instructions: z.string().max(4000).default(""),
  accent: ProjectAccentSchema.default("violet"),
  emoji: z.string().max(12000).default("oyster"),
});

export const PatchProjectRequestSchema = z.object({
  name: z.string().trim().min(1).max(120).optional(),
  destination: z.string().trim().min(1).max(120).optional(),
  placesToGo: z.string().trim().max(400).optional(),
  dateMode: z.enum(["exact", "flexible"]).optional(),
  startDate: z.string().optional(),
  endDate: z.string().optional(),
  flexibleDays: z.number().int().min(1).max(30).nullable().optional(),
  flexibleWindow: z.string().max(80).nullable().optional(),
  hotel: HotelStaySchema.nullable().optional(),
  instructions: z.string().max(4000).optional(),
  accent: ProjectAccentSchema.optional(),
  emoji: z.string().max(12000).optional(),
  googleMapUrl: z.string().max(1000).nullable().optional(),
  pearls: z.array(z.any()).optional(),
  itinerary: z.any().nullable().optional(),
  timelyEvents: z.any().nullable().optional(),
  recommendations: z.any().nullable().optional(),
  canvas: z.any().nullable().optional(),
  agentMessages: z.array(z.any()).max(40).optional(),
  editorLabel: z.string().max(80).optional(),
});

export const CreatePearlRequestSchema = z.object({
  name: z.string().trim().min(1, "Spot name is required.").max(160),
  lat: z.number().min(-90).max(90),
  lng: z.number().min(-180).max(180),
  category: z.string().trim().min(1).max(60).default("Hidden Gem"),
  neighborhood: z.string().trim().min(1).max(120).default("Central"),
  estimatedDurationMins: z.number().int().min(10).max(480).default(60),
  vibeTags: z.array(z.string().max(40)).max(8).default([]),
  summary: z.string().max(800).default(""),
  sourceNote: z.string().max(400).optional(),
  sourceUrl: z.string().max(1000).optional(),
  websiteUrl: z.string().max(1000).optional(),
  personalNotes: z.string().max(8000).optional(),
  insights: z.any().nullable().optional(),
  editorLabel: z.string().max(80).optional(),
});

export const PatchPearlRequestSchema = CreatePearlRequestSchema.partial();

export const CreateCustomPlaceRequestSchema = z.object({
  name: z.string().trim().min(1, "Place name is required.").max(160),
  city: z.string().trim().max(120).default(""),
  neighborhood: z.string().trim().max(120).default(""),
  category: z.string().trim().max(60).default("Hidden Gem"),
  lat: z.number().min(-90).max(90),
  lng: z.number().min(-180).max(180),
  estimatedDurationMins: z.number().int().min(10).max(480).default(60),
  notes: z.string().max(1000).default(""),
  sourceUrl: z.string().max(1000).optional(),
  vibeTags: z.array(z.string().max(40)).max(8).default([]),
});

// 8. /api/pearl-insights — Per-Pearl Detail Card Recommendations & Insider Tips
export const PearlInsightsRequestSchema = z.object({
  pearl: PearlInputSchema,
  existingPearls: z.array(PearlInputSchema).default([]),
  projectBrief: ProjectBriefInputSchema,
});

export const PearlNearbyRecommendationSchema = z.object({
  name: z.string().min(1),
  lat: z.number().min(-90).max(90),
  lng: z.number().min(-180).max(180),
  category: z.string().min(1),
  neighborhood: z.string().min(1),
  estimatedDurationMins: z.number().int().min(15).max(300),
  vibeTags: z.array(z.string().min(1)).min(1).max(4),
  summary: z.string().min(8),
  whyPairWithThis: z.string().min(6),
  distanceNote: z.string().min(2),
  websiteUrl: z
    .string()
    .trim()
    .max(1000)
    .optional()
    .transform((v) => (v && /^https?:\/\//i.test(v) ? v : undefined)),
});

export const PearlInsightsResponseSchema = z.object({
  bestMoment: z.string().min(4),
  insiderTips: z.array(z.string().min(4)).min(1).max(5),
  nearbyRecommendations: z
    .array(PearlNearbyRecommendationSchema)
    .min(1)
    .max(6),
});

// 9. /api/city-stamp — AI Unique City Sticker Stamp Generator
export const CityStampRequestSchema = z.object({
  destination: z.string().trim().min(1, "Enter a destination to craft a city stamp.").max(120),
  tripName: z.string().trim().max(120).optional(),
  instructions: z.string().trim().max(500).optional(),
  avoidLabels: z.array(z.string().trim().max(60)).max(12).default([]),
});

export const CityStampResponseSchema = z.object({
  label: z.string().trim().min(2).max(40),
  motif: z.string().trim().min(6).max(160),
  svg: z.string().trim().min(20).max(9000),
});


