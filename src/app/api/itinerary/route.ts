import { NextResponse } from "next/server";
import {
  ItineraryRequestSchema,
  ItineraryResponseSchema,
} from "@/lib/schemas";
import {
  generateStructuredJson,
  isGeminiConfigured,
  JsonSchemaObject,
} from "@/lib/gemini";
import { fallbackBuildItinerary } from "@/lib/fallbacks";
import { getDestinationTransitProfile } from "@/lib/transitGuide";

export const maxDuration = 60;

const itineraryResponseSchema: JsonSchemaObject = {
  type: "object",
  properties: {
    tripTitle: {
      type: "string",
      description: "Evocative short title for the multi-day itinerary",
    },
    days: {
      type: "array",
      items: {
        type: "object",
        properties: {
          dayNumber: { type: "integer" },
          title: { type: "string" },
          areaFocus: { type: "string" },
          rationale: {
            type: "string",
            description:
              "Brief geographic clustering and neighborhood flow explanation",
          },
          stops: {
            type: "array",
            items: {
              type: "object",
              properties: {
                pearlId: { type: "string" },
                name: { type: "string" },
                lat: { type: "number" },
                lng: { type: "number" },
                neighborhood: { type: "string" },
                category: { type: "string" },
                timeBlock: {
                  type: "string",
                  description:
                    "Short organic moment or place highlight instead of a clock time (e.g. 'Morning garden stroll', 'Midday espresso pause', 'Golden hour walk', 'Evening izakaya')",
                },
                dwellMins: { type: "integer" },
                transitNote: {
                  type: "string",
                  description:
                    "How to get here from the previous stop or how to start the day",
                },
                tip: {
                  type: "string",
                  description: "Concise editorial insider tip for this stop",
                },
              },
              required: [
                "pearlId",
                "name",
                "lat",
                "lng",
                "neighborhood",
                "category",
                "timeBlock",
                "dwellMins",
                "transitNote",
                "tip",
              ],
            },
          },
        },
        required: ["dayNumber", "title", "areaFocus", "rationale", "stops"],
      },
    },
  },
  required: ["tripTitle", "days"],
};

export async function POST(request: Request) {
  try {
    const body = await request.json().catch(() => null);
    const parsedReq = ItineraryRequestSchema.safeParse(body);

    if (!parsedReq.success) {
      return NextResponse.json(
        {
          error:
            parsedReq.error.issues[0]?.message ||
            "Invalid itinerary request.",
        },
        { status: 400 }
      );
    }

    const { pearls, durationDays, pace, focusTags, projectBrief } =
      parsedReq.data;

    if (!isGeminiConfigured()) {
      const demo = fallbackBuildItinerary(
        pearls.map((p) => ({ ...p, createdAt: "" })),
        durationDays,
        pace,
        focusTags,
        projectBrief
      );
      const validated = ItineraryResponseSchema.parse(demo);
      return NextResponse.json({
        itinerary: {
          ...validated,
          durationDays,
          pace,
          focusTags,
          generatedAt: new Date().toISOString(),
          aiMode: "demo" as const,
        },
      });
    }

    const pearlListJson = JSON.stringify(
      pearls.map((p) => ({
        id: p.id,
        name: p.name,
        lat: p.lat,
        lng: p.lng,
        category: p.category,
        neighborhood: p.neighborhood,
        estimatedDurationMins: p.estimatedDurationMins,
        vibeTags: p.vibeTags,
      })),
      null,
      2
    );

    const transitProfile = getDestinationTransitProfile(
      projectBrief?.destination || "",
      pearls
    );
    const corridorSummary =
      transitProfile.corridors.length > 0
        ? transitProfile.corridors
            .map((c) => `${c.name} (${c.line})`)
            .join("; ")
        : "Group by walkable pockets or direct road/transit corridors";

    const briefBlock = projectBrief
      ? `\nProject Brief:\n- Trip Name: ${projectBrief.name || "Untitled"}\n- Destination: ${projectBrief.destination || "N/A"}\n- Ideal Getting-Around Style: ${transitProfile.modeLabel} (${transitProfile.transitSystemName})\n- Natural Transit Corridors: ${corridorSummary}\n- Dates: ${projectBrief.startDate || "TBD"} to ${projectBrief.endDate || "TBD"}\n- Target Areas: ${projectBrief.placesToGo || "N/A"}\n- Hotel / Home Base: ${projectBrief.hotel ? `${projectBrief.hotel.name} (${projectBrief.hotel.neighborhood || ""}, coords: ${projectBrief.hotel.lat}, ${projectBrief.hotel.lng})` : "Not set"}\n- Trip Notes: ${projectBrief.instructions || "None"}\n`
      : "";

    const paceGuidance =
      pace === "Packed"
        ? "Packed full-day rhythm: weave a rich arc from early morning coffee through lunch, afternoon sightseeing/shopping, golden hour, dinner, and late-night drinks/strolls (aim for 7–10+ stops per day whenever enough Pearls exist)."
        : pace === "Balanced"
          ? "Balanced full-day rhythm: aim for 5–6 well-paced stops per day from morning through evening."
          : "Relaxed unhurried rhythm: aim for 3–4 lingering stops per day.";

    const raw = await generateStructuredJson<unknown>({
      systemInstruction:
        "You are perla's master geographic & urban-transit route planner. Cluster the traveler's saved Pearls into logical daily loops based on ACTUAL real-world travel reachability (shared subway/metro stations & direct lines in transit cities, real walkable street pockets in walkable cities, or smooth driving corridors in car-oriented destinations) — NEVER just straight-line crow-flies map proximity. Account for their Hotel home base when provided, and write realistic, mode-specific transitNote details (naming the nearest subway/metro station & line, actual walking minutes, or driving minutes). Only use pearlIds and coordinates from the provided saved Pearls list. For each stop's timeBlock, write a natural 2–4 word moment or highlight label (like 'Morning garden stroll', 'Midday coffee ritual', 'Afternoon vintage hunt', 'Golden hour walk', or 'Evening dinner table') instead of rigid clock times.",
      prompt: `Create a ${durationDays}-day itinerary at a "${pace}" pace${focusTags.length ? ` emphasizing: ${focusTags.join(", ")}` : ""}.
Pace goal: ${paceGuidance}${briefBlock}
Saved Pearls to schedule:
${pearlListJson}

Rules:
- Cluster Pearls by real ${transitProfile.modeLabel} reachability (e.g. same subway line/station cluster, walkable neighborhood pocket, or single driving corridor) rather than straight-line distance alone.
- In each stop's transitNote, specify the actual travel mode & realistic time (e.g. "6 min walk from Omotesando Sta.", "11 min on Ginza Line to Shibuya", or "12 min drive along Sunset Blvd").
- Preserve exact pearlId, lat, and lng from the input for every stop.
- Never put rigid clock times like "09:30 – 10:30" in timeBlock; instead write an evocative moment/highlight (e.g., "Morning stroll", "Afternoon gallery", "Sunset viewpoint", "Evening table").
- Respect the traveler's dates, hotel base, and trip notes.`,
      responseSchema: itineraryResponseSchema,
      temperature: 0.3,
    });

    const validated = ItineraryResponseSchema.safeParse(raw);
    if (!validated.success) {
      return NextResponse.json(
        {
          error:
            "AI itinerary did not match the expected schema. Please try generating again.",
        },
        { status: 502 }
      );
    }

    const pearlMap = new Map(pearls.map((p) => [p.id, p]));
    const normalizedDays = validated.data.days.map((day, idx) => ({
      ...day,
      dayNumber: idx + 1,
      stops: day.stops.map((stop) => {
        const match = pearlMap.get(stop.pearlId);
        return match
          ? {
              ...stop,
              lat: match.lat,
              lng: match.lng,
              name: match.name,
              neighborhood: match.neighborhood,
              category: match.category,
            }
          : stop;
      }),
    }));

    return NextResponse.json({
      itinerary: {
        tripTitle: validated.data.tripTitle,
        durationDays,
        pace,
        focusTags,
        days: normalizedDays,
        generatedAt: new Date().toISOString(),
        aiMode: "gemini" as const,
      },
    });
  } catch (err) {
    const message =
      err instanceof Error
        ? err.message
        : "Unable to build your itinerary right now.";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
