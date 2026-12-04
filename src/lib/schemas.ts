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
