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
  geocodePlaceName,
  resolvePastedUrl,
} from "@/lib/urlResolver";
import { checkRateLimit, getClientIdentifier } from "@/lib/rateLimit";

export const maxDuration = 60;

const extractResponseSchema: JsonSchemaObject = {
  type: "object",
  properties: {
    name: { type: "string", description: "Canonical place name" },
    lat: { type: "number", description: "Latitude in decimal degrees" },
    lng: { type: "number", description: "Longitude in decimal degrees" },
    category: {
      type: "string",
      description:
        "One of: Coffee & Tea, Dining, Culture & Art, Hidden Gem, Architecture, Nightlife, Nature & Parks, Shopping & Craft",
    },
    neighborhood: {
      type: "string",
      description: "Neighborhood or district name",
    },
    estimatedDurationMins: {
      type: "integer",
      description: "Typical visit duration in minutes (15-360)",
    },
    vibeTags: {
      type: "array",
      items: { type: "string" },
      description: "2 to 4 concise, evocative vibe tags",
    },
    summary: {
      type: "string",
      description: "1-2 editorial sentences describing why the place is special",
    },
    websiteUrl: {
      type: "string",
      description:
        "Official website URL of this venue if verified via Google Search (omit or empty string if none exists)",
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

    // Resolve shortened Maps/social links and geocode real coordinates server-side
    const pastedUrl = extractUrlFromText(text);
    const urlHint = pastedUrl ? await resolvePastedUrl(pastedUrl) : null;

    if (!isGeminiConfigured()) {
      const demoPearl = fallbackExtractPearl(
        urlHint?.name ? `${urlHint.name} ${text}` : text,
        cityHint
      );

      let lat = urlHint?.lat ?? demoPearl.lat;
      let lng = urlHint?.lng ?? demoPearl.lng;
      let name = urlHint?.name || demoPearl.name;
      let neighborhood = urlHint?.neighborhood || demoPearl.neighborhood;

      if (urlHint?.lat === undefined) {
        const geo = await geocodePlaceName(name, cityHint);
        if (geo?.lat !== undefined && geo?.lng !== undefined) {
          lat = geo.lat;
          lng = geo.lng;
          if (geo.neighborhood) neighborhood = geo.neighborhood;
        }
      }

      const validated = ExtractedPearlSchema.parse({
        ...demoPearl,
        name,
        lat,
        lng,
        neighborhood,
      });
      return NextResponse.json({
        pearl: validated,
        aiMode: "demo",
      });
    }

    const briefContext = projectBrief
      ? `\nTrip Context: "${projectBrief.name || ""}" in ${projectBrief.destination || cityHint || "unknown"}${projectBrief.placesToGo ? ` (areas: ${projectBrief.placesToGo})` : ""}${projectBrief.instructions ? `\nTraveler Notes: ${projectBrief.instructions}` : ""}`
      : "";

    const resolvedContext = urlHint
      ? `\nResolved Link Metadata: ${JSON.stringify(urlHint)}`
      : "";

    const raw = await generateStructuredJson<unknown>({
      systemInstruction:
        "You are perla, a sharp cultural travel curator who transforms Google Maps URLs, Instagram/TikTok captions, blog snippets, or raw notes into a single structured travel place ('Pearl'). Always return accurate real-world WGS84 coordinates (lat, lng) — prefer Resolved Link Metadata coordinates when provided, or use Google Search / URL Context to verify the real location.",
      prompt: `Extract a structured Pearl from this traveler input${cityHint ? ` (destination context: ${cityHint})` : ""}:${briefContext}${resolvedContext}\n\n"""\n${text}\n"""`,
      responseSchema: extractResponseSchema,
      tools: pastedUrl
        ? [{ type: "google_search" }, { type: "url_context" }]
        : [{ type: "google_search" }],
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
        : "Unable to save this spot right now.";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
