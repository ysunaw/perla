import { NextResponse } from "next/server";
import { Type, Schema } from "@google/genai";
import {
  TimelyEventsRequestSchema,
  TimelyEventsResponseSchema,
} from "@/lib/schemas";
import { generateStructuredJson, isGeminiConfigured } from "@/lib/gemini";
import { fallbackResearchTimelyEvents } from "@/lib/fallbacks";
import { formatDateRange } from "@/types/perla";

const timelyEventsResponseSchema: Schema = {
  type: Type.OBJECT,
  properties: {
    dateSummary: {
      type: Type.STRING,
      description:
        "Short human summary of the date window researched, e.g. 'May 14 – May 18, 2026 in Tokyo'",
    },
    events: {
      type: Type.ARRAY,
      items: {
        type: Type.OBJECT,
        properties: {
          title: { type: Type.STRING },
          venue: { type: Type.STRING },
          neighborhood: { type: Type.STRING },
          category: {
            type: Type.STRING,
            description:
              "One of: Special Exhibition, Festival, Pop-Up & Market, Architecture & Design, Live & Night",
          },
          dateWindow: {
            type: Type.STRING,
            description: "When the exhibition or event runs",
          },
          lat: { type: Type.NUMBER },
          lng: { type: Type.NUMBER },
          summary: { type: Type.STRING },
          whyTimely: {
            type: Type.STRING,
            description:
              "Why this event is specifically worth catching during the traveler's dates",
          },
          sourceUrl: {
            type: Type.STRING,
            description: "Optional official museum or event website URL",
          },
        },
        required: [
          "title",
          "venue",
          "neighborhood",
          "category",
          "dateWindow",
          "lat",
          "lng",
          "summary",
          "whyTimely",
        ],
      },
    },
  },
  required: ["dateSummary", "events"],
};

export async function POST(request: Request) {
  try {
    const body = await request.json().catch(() => null);
    const parsedReq = TimelyEventsRequestSchema.safeParse(body);

    if (!parsedReq.success) {
      return NextResponse.json(
        {
          error:
            parsedReq.error.issues[0]?.message ||
            "Invalid timely events request.",
        },
        { status: 400 }
      );
    }

    const { pearls, projectBrief } = parsedReq.data;

    if (!isGeminiConfigured()) {
      const demo = fallbackResearchTimelyEvents(
        pearls.map((p) => ({ ...p, createdAt: "" })),
        projectBrief
      );
      return NextResponse.json({
        timelyEvents: {
          ...demo,
          researchedAt: new Date().toISOString(),
          aiMode: "demo" as const,
        },
      });
    }

    const destination = projectBrief?.destination || "the destination";
    const dateLabel = formatDateRange(
      projectBrief?.startDate || "",
      projectBrief?.endDate || "",
      projectBrief?.dateMode,
      projectBrief?.flexibleDays,
      projectBrief?.flexibleWindow
    );

    const areas =
      projectBrief?.placesToGo ||
      Array.from(new Set(pearls.map((p) => p.neighborhood))).join(", ");

    const raw = await generateStructuredJson<unknown>({
      systemInstruction:
        "You are PERLA's timely cultural scout. Research special museum exhibitions, seasonal festivals, design pop-ups, flea markets, and cultural happenings occurring in the traveler's destination during their specific dates (or seasonal window if dates are flexible). Prioritize events near their saved neighborhoods and aligned with their travel brief. Return accurate WGS84 coordinates for each venue.",
      prompt: `Research timely events and special exhibitions for:
- Destination: ${destination}
- Dates / Window: ${dateLabel}
- Target Neighborhoods: ${areas || "Central neighborhoods"}
- Traveler Brief: ${projectBrief?.instructions || "Art, design, craft coffee, local culture, and hidden gems"}
- Saved Pearls for taste context: ${pearls.map((p) => `${p.name} (${p.neighborhood}, ${p.category})`).join("; ") || "None yet"}

Return the most compelling timely exhibitions, seasonal markets, or cultural events happening during this window.`,
      responseSchema: timelyEventsResponseSchema,
      temperature: 0.45,
    });

    const validated = TimelyEventsResponseSchema.safeParse(raw);
    if (!validated.success) {
      return NextResponse.json(
        {
          error:
            "AI event research did not match the expected schema. Please try again.",
        },
        { status: 502 }
      );
    }

    return NextResponse.json({
      timelyEvents: {
        dateSummary: validated.data.dateSummary,
        events: validated.data.events.map((ev, idx) => ({
          ...ev,
          id: `event-ai-${Date.now()}-${idx}`,
        })),
        researchedAt: new Date().toISOString(),
        aiMode: "gemini" as const,
      },
    });
  } catch (err) {
    const message =
      err instanceof Error
        ? err.message
        : "Unable to research timely events right now.";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
