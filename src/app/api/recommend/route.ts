import { NextResponse } from "next/server";
import {
  RecommendRequestSchema,
  RecommendResponseSchema,
} from "@/lib/schemas";
import {
  generateStructuredJson,
  isGeminiConfigured,
  JsonSchemaObject,
} from "@/lib/gemini";
import { fallbackRecommend } from "@/lib/fallbacks";

export const maxDuration = 60;

const recommendResponseSchema: JsonSchemaObject = {
  type: "object",
  properties: {
    vibeProfile: {
      type: "object",
      properties: {
        headline: {
          type: "string",
          description:
            "Punchy 5-10 word editorial traveler archetype, e.g. 'Quiet craft coffee & late-night izakaya hunter'",
        },
        description: {
          type: "string",
          description:
            "2 concise sentences summarizing their aesthetic and travel rhythm",
        },
        topTasteTags: {
          type: "array",
          items: { type: "string" },
          description: "3 to 5 distinct taste tags",
        },
        signatureNeighborhood: {
          type: "string",
          description: "The neighborhood energy that best captures their list",
        },
      },
      required: [
        "headline",
        "description",
        "topTasteTags",
        "signatureNeighborhood",
      ],
    },
    hiddenPearls: {
      type: "array",
      description:
        "Organic list of worthwhile spots situated naturally along the walking or transit corridors between the traveler's saved Pearls and near their hotel — include as many as genuinely fit without padding.",
      items: {
        type: "object",
        properties: {
          name: { type: "string" },
          lat: { type: "number" },
          lng: { type: "number" },
          category: { type: "string" },
          neighborhood: { type: "string" },
          estimatedDurationMins: { type: "integer" },
          vibeTags: {
            type: "array",
            items: { type: "string" },
          },
          summary: { type: "string" },
          whyYouWillLoveIt: {
            type: "string",
            description:
              "1 sentence tying this spot directly to their saved Pearls",
          },
          alongTheWayNote: {
            type: "string",
            description:
              "Brief geographic cue showing how it sits right along their walking or transit path (e.g. '3-min detour walking from Omotesando to Aoyama')",
          },
          websiteUrl: {
            type: "string",
            description:
              "Official website URL of the place if verified via Google Search (omit if unavailable)",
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
          "whyYouWillLoveIt",
          "alongTheWayNote",
        ],
      },
    },
  },
  required: ["vibeProfile", "hiddenPearls"],
};

export async function POST(request: Request) {
  try {
    const body = await request.json().catch(() => null);
    const parsedReq = RecommendRequestSchema.safeParse(body);

    if (!parsedReq.success) {
      return NextResponse.json(
        {
          error:
            parsedReq.error.issues[0]?.message ||
            "Invalid recommendation request.",
        },
        { status: 400 }
      );
    }

    const { pearls, projectBrief } = parsedReq.data;

    if (!isGeminiConfigured()) {
      const demo = fallbackRecommend(
        pearls.map((p) => ({ ...p, createdAt: "" })),
        projectBrief
      );
      return NextResponse.json({
        recommendations: {
          ...demo,
          generatedAt: new Date().toISOString(),
          aiMode: "demo" as const,
        },
      });
    }

    const savedSummary = JSON.stringify(
      pearls.map((p) => ({
        name: p.name,
        category: p.category,
        neighborhood: p.neighborhood,
        lat: p.lat,
        lng: p.lng,
        vibeTags: p.vibeTags,
        summary: p.summary,
      })),
      null,
      2
    );

    const briefBlock = projectBrief
      ? `\nProject Brief: "${projectBrief.name || ""}" in ${projectBrief.destination || ""} (Areas: ${projectBrief.placesToGo || "any"}). Hotel Base: ${projectBrief.hotel ? `${projectBrief.hotel.name} (${projectBrief.hotel.neighborhood || ""}, ${projectBrief.hotel.lat}, ${projectBrief.hotel.lng})` : "Not set"}. Traveler notes: ${projectBrief.instructions || "None"}.\n`
      : "";

    const raw = await generateStructuredJson<unknown>({
      systemInstruction:
        "You are perla's taste-learning city-walking companion. Analyze a traveler's saved Pearls, hotel base, and trip notes to distill a crisp Travel Vibe Profile and list real, non-obvious spots that sit naturally ALONG THE WAY while walking or commuting between their saved spots — AND when a hotel base is provided, automatically include and prioritize convenient nearby gems close to their hotel (morning coffee, neighborhood dinners, easy evening walks). Return accurate WGS84 coordinates and a short `alongTheWayNote` noting walking/transit proximity to their hotel or saved Pearls.",
      prompt: `Trace the walking & transit paths across these saved Pearls and list worthwhile spots along the way (not already saved):${briefBlock}\n${savedSummary}`,
      responseSchema: recommendResponseSchema,
      tools: [{ type: "google_search" }],
      temperature: 0.55,
    });

    const validated = RecommendResponseSchema.safeParse(raw);
    if (!validated.success) {
      return NextResponse.json(
        {
          error:
            "AI recommendations did not match the expected schema. Please try again.",
        },
        { status: 502 }
      );
    }

    const existingNames = new Set(pearls.map((p) => p.name.toLowerCase()));
    const deduped = validated.data.hiddenPearls
      .filter((hp) => !existingNames.has(hp.name.toLowerCase()))
      .map((hp, idx) => ({
        ...hp,
        id: `hidden-ai-${Date.now()}-${idx}`,
      }));

    return NextResponse.json({
      recommendations: {
        vibeProfile: validated.data.vibeProfile,
        hiddenPearls: deduped,
        generatedAt: new Date().toISOString(),
        aiMode: "gemini" as const,
      },
    });
  } catch (err) {
    const message =
      err instanceof Error
        ? err.message
        : "Unable to discover spots along your path right now.";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
