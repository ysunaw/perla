import { NextResponse } from "next/server";
import {
  ExtractRequestSchema,
  ExtractedPearlSchema,
} from "@/lib/schemas";
import {
  generateStructuredJson,
  isGeminiConfigured,
  JsonSchemaObject,
} from "@/lib/gemini";
import { fallbackExtractPearl } from "@/lib/fallbacks";
import {
  extractUrlFromText,
  isGenericPlaceName,
  resolveAndEnrichPlace,
} from "@/lib/urlResolver";
import { checkRateLimit, getClientIdentifier } from "@/lib/rateLimit";

export const maxDuration = 60;

const extractResponseSchema: JsonSchemaObject = {
  type: "object",
  properties: {
    name: { type: "string", description: "Exact canonical real-world place name (never a generic placeholder)" },
    lat: { type: "number", description: "Latitude in decimal degrees" },
    lng: { type: "number", description: "Longitude in decimal degrees" },
    category: {
      type: "string",
      description:
        "One of: Coffee & Tea, Dining, Culture & Art, Hidden Gem, Architecture, Nightlife, Nature & Parks, Shopping & Craft",
    },
    neighborhood: {
      type: "string",
      description: "Actual verified neighborhood or district name",
    },
    estimatedDurationMins: {
      type: "integer",
      description: "Typical visit duration in minutes (15-360)",
    },
    vibeTags: {
      type: "array",
      items: { type: "string" },
      description: "2 to 4 concise, factual tags describing the place",
    },
    summary: {
      type: "string",
      description:
        "1-2 strictly truthful, factual sentences describing what this real place is known for (no fabricated details or generic filler)",
    },
    websiteUrl: {
      type: "string",
      description:
        "Official website URL of this venue if verified via Google Search or link metadata (omit or empty string if none exists)",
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
    const rl = checkRateLimit({
      key: `ai:extract:${getClientIdentifier(request)}`,
      limit: 30,
      windowMs: 60_000,
    });
    if (!rl.allowed) {
      return NextResponse.json(
        { error: "Too many spot extraction requests. Please try again in a few seconds." },
        {
          status: 429,
          headers: { "Retry-After": String(rl.retryAfterSeconds) },
        }
      );
    }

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

    // Resolve pasted URLs (including shortened Google Maps links), forward/reverse geocode,
    // and gather factual metadata (JSON-LD, OpenGraph, OSM extratags, Wikipedia summary).
    const pastedUrl = extractUrlFromText(text);
    const enriched = await resolveAndEnrichPlace({
      text,
      cityContext: cityHint,
      isServer: true,
    });

    const buildVerifiedDemoPearl = () => {
      const demoPearl = fallbackExtractPearl(text, cityHint, {
        name: enriched.name,
        lat: enriched.lat,
        lng: enriched.lng,
        category: enriched.category,
        neighborhood: enriched.neighborhood,
        summary: enriched.summary,
        vibeTags: enriched.vibeTags,
        estimatedDurationMins: enriched.estimatedDurationMins,
        websiteUrl: enriched.websiteUrl,
      });

      return ExtractedPearlSchema.parse(demoPearl);
    };

    if (!isGeminiConfigured()) {
      if (!enriched.resolved) {
        return NextResponse.json(
          {
            error:
              enriched.unresolvedReason ||
              "Couldn't identify this place from the link alone. Please include the place name alongside the link.",
          },
          { status: 422 }
        );
      }

      const validated = buildVerifiedDemoPearl();
      return NextResponse.json({
        pearl: validated,
        aiMode: "demo",
      });
    }

    const briefContext = projectBrief
      ? `\nTrip Context: "${projectBrief.name || ""}" in ${projectBrief.destination || cityHint || "unknown"}${projectBrief.placesToGo ? ` (areas: ${projectBrief.placesToGo})` : ""}${projectBrief.instructions ? `\nTraveler Notes: ${projectBrief.instructions}` : ""}`
      : "";

    const hasResolvedMetadata =
      enriched.resolved ||
      Boolean(
        enriched.hint.finalUrl ||
          enriched.hint.name ||
          enriched.hint.lat !== undefined ||
          enriched.hint.description ||
          enriched.hint.address
      );

    const resolvedContext = hasResolvedMetadata
      ? `\nVerified Link & Place Metadata: ${JSON.stringify({
          ...enriched.hint,
          ...(enriched.resolved
            ? {
                verifiedCategory: enriched.category,
                verifiedNeighborhood: enriched.neighborhood,
                factualSummary: enriched.summary,
              }
            : {}),
        })}`
      : "";

    let raw: unknown;
    try {
      raw = await generateStructuredJson<unknown>({
        systemInstruction:
          "You are perla, a factual travel curator who transforms Google Maps URLs, Instagram/TikTok captions, blog snippets, or raw notes into a single structured real-world travel place ('Pearl'). Rules: (1) Always return the real canonical place name — NEVER invent generic names like 'Curated Discovery' or 'Saved Spot'. (2) Every claim in summary, neighborhood, and category MUST be strictly truthful and grounded in Verified Link & Place Metadata, Google Search, or URL Context — never fabricate details or use boilerplate filler. (3) Always return accurate WGS84 coordinates (lat, lng), preferring Verified Link & Place Metadata exactPinCoords when provided.",
        prompt: `Extract a verified structured Pearl from this traveler input${cityHint ? ` (destination context: ${cityHint})` : ""}:${briefContext}${resolvedContext}\n\n"""\n${text}\n"""`,
        responseSchema: extractResponseSchema,
        tools: pastedUrl
          ? [{ type: "google_search" }, { type: "url_context" }]
          : [{ type: "google_search" }],
        temperature: 0.2,
      });
    } catch (geminiErr) {
      // If Gemini is temporarily throttled/errored but we already verified the real place
      // from URL metadata + OSM/Wikipedia, return that verified result instead of failing.
      if (enriched.resolved && enriched.lat !== undefined && enriched.lng !== undefined) {
        return NextResponse.json({
          pearl: buildVerifiedDemoPearl(),
          aiMode: "demo",
        });
      }
      throw geminiErr;
    }

    const validated = ExtractedPearlSchema.safeParse(raw);
    if (!validated.success) {
      if (enriched.resolved) {
        return NextResponse.json({
          pearl: buildVerifiedDemoPearl(),
          aiMode: "demo",
        });
      }
      return NextResponse.json(
        {
          error:
            "AI response did not match the expected Pearl structure. Please try refining your note.",
        },
        { status: 502 }
      );
    }

    const finalPearl = { ...validated.data };

    // Guard against Gemini returning a generic placeholder name
    if (isGenericPlaceName(finalPearl.name)) {
      if (enriched.resolved && !isGenericPlaceName(enriched.name)) {
        finalPearl.name = enriched.name;
      } else {
        return NextResponse.json(
          {
            error:
              enriched.unresolvedReason ||
              "Couldn't verify the real place name from this link. Please paste the place name alongside the link.",
          },
          { status: 422 }
        );
      }
    }

    // Prefer exact verified pin coordinates from Google Maps !3d!4d or JSON-LD
    if (
      enriched.hint.exactPinCoords &&
      enriched.lat !== undefined &&
      enriched.lng !== undefined
    ) {
      finalPearl.lat = enriched.lat;
      finalPearl.lng = enriched.lng;
    }
    if (!finalPearl.websiteUrl && enriched.websiteUrl) {
      finalPearl.websiteUrl = enriched.websiteUrl;
    }

    return NextResponse.json({
      pearl: finalPearl,
      aiMode: "gemini",
    });
  } catch (err) {
    const message =
      err instanceof Error
        ? err.message
        : "Unable to save this spot right now.";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
