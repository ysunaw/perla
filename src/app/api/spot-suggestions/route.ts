import { NextResponse } from "next/server";
import { z } from "zod";
import {
  generateStructuredJson,
  isGeminiConfigured,
  JsonSchemaObject,
} from "@/lib/gemini";
import { checkRateLimit, getClientIdentifier } from "@/lib/rateLimit";
import { findCitySpotBank, SpotSuggestion } from "@/lib/spotSuggestions";
import { searchPlaces } from "@/lib/urlResolver";

export const maxDuration = 30;

const RequestSchema = z.object({
  destination: z.string().trim().min(1).max(120),
  placesToGo: z.string().trim().max(400).optional(),
  instructions: z.string().trim().max(1500).optional(),
  existingNames: z.array(z.string().max(160)).max(50).optional().default([]),
});

const suggestionResponseSchema: JsonSchemaObject = {
  type: "object",
  properties: {
    suggestions: {
      type: "array",
      items: {
        type: "object",
        properties: {
          label: {
            type: "string",
            description: "Real, concise place name (2-4 words)",
          },
          neighborhood: {
            type: "string",
            description: "Real neighborhood or district name",
          },
          category: {
            type: "string",
            description:
              "One of: Coffee & Tea, Dining, Culture & Art, Hidden Gem, Architecture, Nightlife, Nature & Parks, Shopping & Craft",
          },
          text: {
            type: "string",
            description:
              "One vivid, realistic traveler journal note (12-26 words) naming the real place, neighborhood, and why it's special",
          },
        },
        required: ["label", "neighborhood", "category", "text"],
      },
    },
  },
  required: ["suggestions"],
};

/**
 * POST /api/spot-suggestions
 * Returns dynamic, realistic local spot suggestions for ANY destination.
 * Uses Gemini when configured, or real OpenStreetMap/Nominatim discovery for cities outside the built-in catalog.
 */
export async function POST(request: Request) {
  try {
    const rl = checkRateLimit({
      key: `spot-suggestions:${getClientIdentifier(request)}`,
      limit: 30,
      windowMs: 60_000,
    });
    if (!rl.allowed) {
      return NextResponse.json(
        { error: "Too many suggestion requests. Please wait a moment." },
        { status: 429 }
      );
    }

    const body = await request.json().catch(() => null);
    const parsed = RequestSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json({ suggestions: [] }, { status: 400 });
    }

    const { destination, placesToGo, instructions, existingNames } = parsed.data;
    const existingLower = new Set(
      existingNames.map((n) => n.trim().toLowerCase())
    );

    // 1. Live Gemini dynamic discovery when configured
    if (isGeminiConfigured()) {
      try {
        const res = await generateStructuredJson<{
          suggestions?: SpotSuggestion[];
        }>({
          systemInstruction:
            "You are perla, a tasteful local travel editor. Suggest 6 real, specific, currently operating local spots (cafes, indie bookshops, galleries, bakeries, restaurants, wine bars, parks, or architectural gems) in the requested destination. Never invent fake places. Never repeat places already in the traveler's list.",
          prompt: `Destination: ${destination}${placesToGo ? `\nPreferred neighborhoods: ${placesToGo}` : ""}${instructions ? `\nTraveler vibe & notes: ${instructions}` : ""}${existingNames.length > 0 ? `\nAlready saved (DO NOT suggest these): ${existingNames.slice(0, 20).join(", ")}` : ""}\n\nReturn 6 distinct, realistic, varied-category spots.`,
          responseSchema: suggestionResponseSchema,
          tools: [{ type: "google_search" }],
          temperature: 0.65,
        });

        const clean = (res.suggestions || [])
          .filter(
            (s) =>
              s?.label &&
              s?.text &&
              !existingLower.has(s.label.trim().toLowerCase())
          )
          .slice(0, 6);

        if (clean.length > 0) {
          return NextResponse.json({ suggestions: clean, source: "gemini" });
        }
      } catch {
        // Gracefully fall back to curated bank / Nominatim discovery below
      }
    }

    // 2. Built-in curated city bank if destination matches
    const bank = findCitySpotBank(destination);
    if (bank) {
      const filtered = bank.spots.filter(
        (s) => !existingLower.has(s.label.toLowerCase())
      );
      return NextResponse.json({ suggestions: filtered, source: "curated" });
    }

    // 3. Live real-place discovery via OpenStreetMap/Nominatim for any other city worldwide
    const cleanCity = destination.split(",")[0]?.trim() || destination;
    const probes: { query: string; category: string; template: (n: string, area: string) => string }[] = [
      {
        query: `specialty coffee cafe ${cleanCity}`,
        category: "Coffee & Tea",
        template: (n, area) =>
          `${n} in ${area} — stop by for a slow morning coffee and local pastries.`,
      },
      {
        query: `museum gallery ${cleanCity}`,
        category: "Culture & Art",
        template: (n, area) =>
          `${n} in ${area} — explore local art, design, and architecture.`,
      },
      {
        query: `market bakery ${cleanCity}`,
        category: "Dining",
        template: (n, area) =>
          `${n} in ${area} — great stop for regional bites, local specialties, and atmosphere.`,
      },
      {
        query: `park botanical garden ${cleanCity}`,
        category: "Nature & Parks",
        template: (n, area) =>
          `${n} in ${area} — unhurried afternoon walk and scenic breather.`,
      },
    ];

    const settled = await Promise.all(
      probes.map(async (probe) => {
        const hits = await searchPlaces(probe.query, destination, 2).catch(
          () => []
        );
        return hits
          .filter((h) => h.name && h.name.length >= 3)
          .map((h): SpotSuggestion => {
            const area = h.neighborhood || cleanCity;
            return {
              label: h.name!,
              neighborhood: area,
              category: probe.category,
              text: probe.template(h.name!, area),
              lat: h.lat,
              lng: h.lng,
            };
          });
      })
    );

    const discovered: SpotSuggestion[] = [];
    const seen = new Set<string>();
    for (const group of settled) {
      for (const item of group) {
        const key = item.label.toLowerCase();
        if (
          seen.has(key) ||
          existingLower.has(key) ||
          key === cleanCity.toLowerCase()
        ) {
          continue;
        }
        seen.add(key);
        discovered.push(item);
      }
    }

    return NextResponse.json({
      suggestions: discovered.slice(0, 6),
      source: "places",
    });
  } catch {
    return NextResponse.json({ suggestions: [] }, { status: 200 });
  }
}
