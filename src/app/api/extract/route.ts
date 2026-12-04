import { NextResponse } from "next/server";
import { Type, Schema } from "@google/genai";
import {
  ExtractRequestSchema,
  ExtractedPearlSchema,
} from "@/lib/schemas";
import { generateStructuredJson, isGeminiConfigured } from "@/lib/gemini";
import { fallbackExtractPearl } from "@/lib/fallbacks";

const extractResponseSchema: Schema = {
  type: Type.OBJECT,
  properties: {
    name: { type: Type.STRING, description: "Canonical place name" },
    lat: { type: Type.NUMBER, description: "Latitude in decimal degrees" },
    lng: { type: Type.NUMBER, description: "Longitude in decimal degrees" },
    category: {
      type: Type.STRING,
      description:
        "One of: Coffee & Tea, Dining, Culture & Art, Hidden Gem, Architecture, Nightlife, Nature & Parks, Shopping & Craft",
    },
    neighborhood: {
      type: Type.STRING,
      description: "Neighborhood or district name",
    },
    estimatedDurationMins: {
      type: Type.INTEGER,
      description: "Typical visit duration in minutes (15-360)",
    },
    vibeTags: {
      type: Type.ARRAY,
      items: { type: Type.STRING },
      description: "2 to 4 concise, evocative vibe tags",
    },
    summary: {
      type: Type.STRING,
      description: "1-2 editorial sentences describing why the place is special",
    },
  },
  required: [
    "name",
    "lat",
    "lng",
    "category",
    "neighborhood",
    "estimatedDurationMins",
    "vibeTags",
    "summary",
  ],
};

export async function POST(request: Request) {
  try {
    const body = await request.json().catch(() => null);
    const parsedReq = ExtractRequestSchema.safeParse(body);

    if (!parsedReq.success) {
      return NextResponse.json(
        {
          error:
            parsedReq.error.issues[0]?.message ||
            "Invalid request payload.",
        },
        { status: 400 }
      );
    }

    const { text, contextCity, projectBrief } = parsedReq.data;
    const cityHint = projectBrief?.destination || contextCity;

    if (!isGeminiConfigured()) {
      const demoPearl = fallbackExtractPearl(text, cityHint);
      const validated = ExtractedPearlSchema.parse(demoPearl);
      return NextResponse.json({
        pearl: validated,
        aiMode: "demo",
      });
    }

    const briefContext = projectBrief
      ? `\nTrip Project Context: "${projectBrief.name || ""}" in ${projectBrief.destination || cityHint || "unknown"}${projectBrief.placesToGo ? ` (areas: ${projectBrief.placesToGo})` : ""}${projectBrief.instructions ? `\nTraveler Brief: ${projectBrief.instructions}` : ""}`
      : "";

    const raw = await generateStructuredJson<unknown>({
      systemInstruction:
        "You are PERLA, a sharp cultural travel curator who transforms Google Maps URLs, Instagram/TikTok captions, blog snippets, or raw notes into a single structured travel place ('Pearl'). Always return accurate real-world WGS84 coordinates (lat, lng) for the place.",
      prompt: `Extract a structured Pearl from this traveler input${cityHint ? ` (destination context: ${cityHint})` : ""}:${briefContext}\n\n"""\n${text}\n"""`,
      responseSchema: extractResponseSchema,
      temperature: 0.25,
    });

    const validated = ExtractedPearlSchema.safeParse(raw);
    if (!validated.success) {
      return NextResponse.json(
        {
          error:
            "AI response did not match the expected Pearl structure. Please try refining your note.",
        },
        { status: 502 }
      );
    }

    return NextResponse.json({
      pearl: validated.data,
      aiMode: "gemini",
    });
  } catch (err) {
    const message =
      err instanceof Error
        ? err.message
        : "Unable to shuck this spot right now.";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
