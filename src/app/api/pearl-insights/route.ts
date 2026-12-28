import { NextResponse } from "next/server";
import {
  PearlInsightsRequestSchema,
  PearlInsightsResponseSchema,
} from "@/lib/schemas";
import {
  generateStructuredJson,
  isGeminiConfigured,
  JsonSchemaObject,
} from "@/lib/gemini";
import { fallbackPearlInsights } from "@/lib/fallbacks";
import { checkRateLimit, getClientIdentifier } from "@/lib/rateLimit";

export const maxDuration = 60;

const pearlInsightsSchema: JsonSchemaObject = {
  type: "object",
  properties: {
    bestMoment: {
      type: "string",
      description:
        "Concise best time of day or vibe to visit this specific spot (1 sentence).",
    },
    insiderTips: {
      type: "array",
      items: { type: "string" },
      description:
        "3 sharp, practical insider tips for this specific spot (what to order/see, reservations, local etiquette).",
    },
    nearbyRecommendations: {
      type: "array",
      description:
        "3 real, worthwhile spots within easy walking or short transit distance of this specific Pearl (not already saved).",
      items: {
        type: "object",
        properties: {
          name: { type: "string" },
          lat: { type: "number" },
          lng: { type: "number" },
          category: { type: "string" },
          neighborhood: { type: "string" },
          estimatedDurationMins: { type: "integer" },
          vibeTags: { type: "array", items: { type: "string" } },
          summary: { type: "string" },
          whyPairWithThis: {
            type: "string",
            description:
              "1 sentence explaining why this pairs effortlessly before or after the selected Pearl.",
          },
          distanceNote: {
            type: "string",
            description:
              "Brief walking or transit cue from the selected Pearl (e.g. '4 min walk', '7 min walk down the alley').",
          },
          websiteUrl: {
            type: "string",
            description:
              "Official website URL of the recommended venue if verified via Google Search (omit if unavailable).",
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
          "whyPairWithThis",
          "distanceNote",
        ],
      },
    },
  },
  required: ["bestMoment", "insiderTips", "nearbyRecommendations"],
};

export async function POST(request: Request) {
  try {
    const rl = checkRateLimit({
      key: `ai:pearl-insights:${getClientIdentifier(request)}`,
      limit: 30,
      windowMs: 60_000,
    });
    if (!rl.allowed) {
      return NextResponse.json(
        { error: "Too many recommendation requests. Please wait a few seconds." },
        {
          status: 429,
          headers: { "Retry-After": String(rl.retryAfterSeconds) },
        }
      );
    }

    const body = await request.json().catch(() => null);
    const parsed = PearlInsightsRequestSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        {
          error:
            parsed.error.issues[0]?.message ||
            "Invalid pearl recommendation request.",
        },
        { status: 400 }
      );
    }

    const { pearl, existingPearls, projectBrief } = parsed.data;

    if (!isGeminiConfigured()) {
      const demo = fallbackPearlInsights(
        { ...pearl, createdAt: "" },
        existingPearls.map((p) => ({ ...p, createdAt: "" })),
        projectBrief
      );
      return NextResponse.json({
        insights: {
          ...demo,
          generatedAt: new Date().toISOString(),
          aiMode: "demo" as const,
        },
      });
    }

    const existingNames = new Set(
      [pearl, ...existingPearls].map((p) => p.name.toLowerCase())
    );

    const raw = await generateStructuredJson<unknown>({
      systemInstruction:
        "You are perla's sharp local travel curator writing a detailed field card for a single saved spot ('Pearl'). Use Google Search to verify real insider advice (best time to go, what to order/see, reservation tips) and recommend 3 real, non-obvious places right nearby that pair effortlessly before or after visiting this spot. Return accurate WGS84 coordinates and concise walking-time notes.",
      prompt: `Selected Pearl:
- Name: ${pearl.name}
- Category: ${pearl.category}
- Neighborhood: ${pearl.neighborhood}
- Coordinates: ${pearl.lat}, ${pearl.lng}
- Summary: ${pearl.summary}
- Vibe Tags: ${pearl.vibeTags.join(", ") || "None"}

Trip Context:
- Trip: ${projectBrief?.name || "Travel Journal"} (${projectBrief?.destination || ""})
- Notes: ${projectBrief?.instructions || "Curated local spots"}
- Already saved Pearls (do NOT recommend these again): ${Array.from(existingNames).join(", ")}`,
      responseSchema: pearlInsightsSchema,
      tools: [{ type: "google_search" }],
      temperature: 0.45,
    });

    const validated = PearlInsightsResponseSchema.safeParse(raw);
    if (!validated.success) {
      return NextResponse.json(
        {
          error:
            "Could not parse recommendations for this spot. Please try refreshing.",
        },
        { status: 502 }
      );
    }

    const nearby = validated.data.nearbyRecommendations
      .filter((r) => !existingNames.has(r.name.toLowerCase()))
      .map((r, idx) => ({
        ...r,
        id: `pearl-rec-${Date.now()}-${idx}`,
      }));

    return NextResponse.json({
      insights: {
        bestMoment: validated.data.bestMoment,
        insiderTips: validated.data.insiderTips,
        nearbyRecommendations: nearby,
        generatedAt: new Date().toISOString(),
        aiMode: "gemini" as const,
      },
    });
  } catch (err) {
    return NextResponse.json(
      {
        error:
          err instanceof Error
            ? err.message
            : "Could not load recommendations right now.",
      },
      { status: 500 }
    );
  }
}
