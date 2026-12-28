import { NextResponse } from "next/server";
import {
  TimelyEventsRequestSchema,
  TimelyEventsResponseSchema,
} from "@/lib/schemas";
import {
  generateStructuredJson,
  isGeminiConfigured,
  JsonSchemaObject,
} from "@/lib/gemini";
import { fallbackResearchTimelyEvents } from "@/lib/fallbacks";
import { formatDateRange } from "@/types/perla";

export const maxDuration = 60;

const timelyEventsResponseSchema: JsonSchemaObject = {
  type: "object",
  properties: {
    dateSummary: {
      type: "string",
      description:
        "Short human summary of the date window researched, e.g. 'May 14 – May 18, 2026 in Tokyo'",
    },
    events: {
      type: "array",
      items: {
        type: "object",
        properties: {
          title: { type: "string" },
          venue: { type: "string" },
          neighborhood: { type: "string" },
          category: {
            type: "string",
            description:
              "One of: Special Exhibition, Festival, Pop-Up & Market, Architecture & Design, Live & Night",
          },
          dateWindow: {
            type: "string",
            description: "When the exhibition or event runs",
          },
          lat: { type: "number" },
          lng: { type: "number" },
          summary: { type: "string" },
          whyTimely: {
            type: "string",
            description:
              "Why this event is specifically worth catching during the traveler's dates",
          },
          sourceUrl: {
            type: "string",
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
        "You are perla's timely cultural scout. Use Google Search to research real special museum exhibitions, seasonal festivals, design pop-ups, flea markets, and cultural happenings occurring in the traveler's destination during their specific dates (or seasonal window if dates are flexible). Prioritize events near their saved neighborhoods and aligned with their trip notes. Return accurate WGS84 coordinates for each venue.",
      prompt: `Research timely events and special exhibitions for:
- Destination: ${destination}
- Dates / Window: ${dateLabel}
- Target Neighborhoods: ${areas || "Central neighborhoods"}
- Trip Notes: ${projectBrief?.instructions || "Art, design, craft coffee, local culture, and hidden gems"}
- Saved Pearls for taste context: ${pearls.map((p) => `${p.name} (${p.neighborhood}, ${p.category})`).join("; ") || "None yet"}

Return the most compelling timely exhibitions, seasonal markets, or cultural events happening during this window.`,
      responseSchema: timelyEventsResponseSchema,
      tools: [{ type: "google_search" }],
      temperature: 0.4,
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
