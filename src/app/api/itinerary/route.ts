import { NextResponse } from "next/server";
import { Type, Schema } from "@google/genai";
import {
  ItineraryRequestSchema,
  ItineraryResponseSchema,
} from "@/lib/schemas";
import { generateStructuredJson, isGeminiConfigured } from "@/lib/gemini";
import { fallbackBuildItinerary } from "@/lib/fallbacks";

const itineraryResponseSchema: Schema = {
  type: Type.OBJECT,
  properties: {
    tripTitle: {
      type: Type.STRING,
      description: "Evocative short title for the multi-day itinerary",
    },
    days: {
      type: Type.ARRAY,
      items: {
        type: Type.OBJECT,
        properties: {
          dayNumber: { type: Type.INTEGER },
          title: { type: Type.STRING },
          areaFocus: { type: Type.STRING },
          rationale: {
            type: Type.STRING,
            description:
              "Brief geographic clustering and neighborhood flow explanation",
          },
          stops: {
            type: Type.ARRAY,
            items: {
              type: Type.OBJECT,
              properties: {
                pearlId: { type: Type.STRING },
                name: { type: Type.STRING },
                lat: { type: Type.NUMBER },
                lng: { type: Type.NUMBER },
                neighborhood: { type: Type.STRING },
                category: { type: Type.STRING },
                timeBlock: {
                  type: Type.STRING,
                  description: "Suggested time window, e.g. 09:30 – 10:30",
                },
                dwellMins: { type: Type.INTEGER },
                transitNote: {
                  type: Type.STRING,
                  description:
                    "How to get here from the previous stop or how to start the day",
                },
                tip: {
                  type: Type.STRING,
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

    const briefBlock = projectBrief
      ? `\nProject Brief:\n- Trip Name: ${projectBrief.name || "Untitled"}\n- Destination: ${projectBrief.destination || "N/A"}\n- Dates: ${projectBrief.startDate || "TBD"} to ${projectBrief.endDate || "TBD"}\n- Target Areas: ${projectBrief.placesToGo || "N/A"}\n- Hotel / Home Base: ${projectBrief.hotel ? `${projectBrief.hotel.name} (${projectBrief.hotel.neighborhood || ""}, coords: ${projectBrief.hotel.lat}, ${projectBrief.hotel.lng})` : "Not set"}\n- High-Level Instructions: ${projectBrief.instructions || "None"}\n`
      : "";

    const paceGuidance =
      pace === "Packed"
        ? "Packed full-day schedule (08:30 to 23:00): fill the ENTIRE day from early morning coffee through lunch, afternoon sightseeing/shopping, golden hour, dinner, and late-night drinks/strolls (aim for 7–10+ stops per day whenever enough Pearls exist, using brisk 15-min transit buffers)."
        : pace === "Balanced"
          ? "Balanced full schedule (09:30 to 21:00): aim for 5–6 well-paced stops per day."
          : "Relaxed schedule (10:00 to 18:30): aim for 3–4 unhurried stops per day.";

    const raw = await generateStructuredJson<unknown>({
      systemInstruction:
        "You are PERLA's master geographic route planner. Cluster the traveler's saved Pearls into logical, low-transit daily loops based on their real lat/lng coordinates, neighborhoods, their Hotel home base (when provided, prioritize places convenient to the hotel and note walk/transit time from the hotel to each day's first stop), and the traveler's high-level project instructions. Only use pearlIds and coordinates from the provided saved Pearls list.",
      prompt: `Create a ${durationDays}-day itinerary at a "${pace}" pace${focusTags.length ? ` emphasizing: ${focusTags.join(", ")}` : ""}.
Pace goal: ${paceGuidance}${briefBlock}
Saved Pearls to schedule:
${pearlListJson}

Rules:
- Cluster geographically nearby Pearls onto the same day to minimize transit.
- Preserve exact pearlId, lat, and lng from the input for every stop.
- Respect the traveler's dates, hotel base, and high-level instructions.`,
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
