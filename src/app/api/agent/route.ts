import { NextResponse } from "next/server";
import { AgentRequestSchema, AgentResponseSchema } from "@/lib/schemas";
import {
  GeminiToolConfig,
  generateStructuredJson,
  isGeminiConfigured,
  JsonSchemaObject,
} from "@/lib/gemini";
import { fallbackTravelAgent } from "@/lib/fallbacks";
import { formatDateRange } from "@/types/perla";
import {
  extractUrlFromText,
  geocodePlaceName,
  isGenericPlaceName,
  resolveAndEnrichPlace,
  resolvePastedUrl,
} from "@/lib/urlResolver";
import { checkRateLimit, getClientIdentifier } from "@/lib/rateLimit";

export const maxDuration = 60;

const agentResponseSchema: JsonSchemaObject = {
  type: "object",
  properties: {
    reply: {
      type: "string",
      description:
        "Warm, concise, practical response as Perla Assistant.",
    },
    intent: {
      type: "string",
      description:
        "One of: add_spots (user pasted a link/caption or explicitly asked to add a place), set_hotel (user told us where they are staying), recommend (suggesting places to consider), answer (general advice/transit/tips).",
    },
    suggestedPearls: {
      type: "array",
      description:
        "Any spots extracted from a pasted link/caption OR recommended places the user can add to their map with one click.",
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
        ],
      },
    },
    detectedHotel: {
      type: ["object", "null"],
      description:
        "Set ONLY when the user provides or updates their hotel/accommodation; otherwise null.",
      properties: {
        name: { type: "string" },
        address: { type: "string" },
        neighborhood: { type: "string" },
        lat: { type: "number" },
        lng: { type: "number" },
        notes: { type: "string" },
      },
      required: ["name", "lat", "lng"],
    },
  },
  required: ["reply", "intent", "suggestedPearls"],
};

export async function POST(request: Request) {
  try {
    const rl = checkRateLimit({
      key: `ai:agent:${getClientIdentifier(request)}`,
      limit: 30,
      windowMs: 60_000,
    });
    if (!rl.allowed) {
      return NextResponse.json(
        { error: "perla assistant is catching its breath — please try again in a few seconds." },
        {
          status: 429,
          headers: { "Retry-After": String(rl.retryAfterSeconds) },
        }
      );
    }

    const body = await request.json().catch(() => null);
    const parsedReq = AgentRequestSchema.safeParse(body);

    if (!parsedReq.success) {
      return NextResponse.json(
        {
          error:
            parsedReq.error.issues[0]?.message || "Invalid agent message.",
        },
        { status: 400 }
      );
    }

    const { message, history, pearls, projectBrief } = parsedReq.data;
    const cityHint = projectBrief?.destination;

    // Resolve any pasted URL (including shortened maps.app.goo.gl links)
    const pastedUrl = extractUrlFromText(message);
    const wantsAddSpot =
      Boolean(pastedUrl) || /^(add|save|pin|shuck)\b/i.test(message.trim());
    const enrichedSpot = wantsAddSpot
      ? await resolveAndEnrichPlace({
          text: message.replace(/^(add|save|pin|shuck)\s+/i, ""),
          cityContext: cityHint,
          isServer: true,
        })
      : null;
    const urlHint =
      enrichedSpot?.hint || (pastedUrl ? await resolvePastedUrl(pastedUrl) : null);

    if (!isGeminiConfigured()) {
      const demo = fallbackTravelAgent(
        urlHint?.name ? `${message} (${urlHint.name})` : message,
        pearls.map((p) => ({ ...p, createdAt: "" })),
        projectBrief
      );

      if (demo.detectedHotel) {
        const rawHotelQuery = message
          .replace(/^(my hotel is|i'?m staying at|staying at|set hotel to|hotel:)\s*/i, "")
          .replace(/https?:\/\/[^\s]+/gi, "")
          .trim();

        if (urlHint?.lat !== undefined && urlHint?.lng !== undefined) {
          demo.detectedHotel = {
            ...demo.detectedHotel,
            name: urlHint.name || rawHotelQuery || demo.detectedHotel.name,
            lat: urlHint.lat,
            lng: urlHint.lng,
            neighborhood: urlHint.neighborhood || demo.detectedHotel.neighborhood,
            address: urlHint.address || demo.detectedHotel.address,
          };
        } else {
          const geo = await geocodePlaceName(
            urlHint?.name || rawHotelQuery || demo.detectedHotel.name,
            cityHint
          );
          if (geo?.lat !== undefined && geo?.lng !== undefined) {
            demo.detectedHotel = {
              ...demo.detectedHotel,
              name: geo.name || rawHotelQuery || demo.detectedHotel.name,
              lat: geo.lat,
              lng: geo.lng,
              neighborhood: geo.neighborhood || demo.detectedHotel.neighborhood,
              address: geo.address || demo.detectedHotel.address,
            };
          } else if (rawHotelQuery) {
            demo.detectedHotel = {
              ...demo.detectedHotel,
              name: rawHotelQuery,
            };
          }
        }
        demo.reply = `Got it! I pinned **${demo.detectedHotel.name}**${
          demo.detectedHotel.neighborhood
            ? ` (${demo.detectedHotel.neighborhood})`
            : ""
        } as your home base and updated distances across your trip.`;
      }

      if (demo.intent === "add_spots" && demo.suggestedPearls.length > 0) {
        if (enrichedSpot && !enrichedSpot.resolved) {
          return NextResponse.json({
            reply:
              enrichedSpot.unresolvedReason ||
              "I couldn't read the place name from that shortened or login-walled link automatically. Try sending the place name alongside the link (e.g. `Joe's Pizza https://...`) or paste the full Google Maps URL.",
            intent: "answer" as const,
            suggestedPearls: [],
            detectedHotel: null,
            aiMode: "demo" as const,
          });
        }

        const first = demo.suggestedPearls[0];
        if (enrichedSpot?.resolved) {
          const updated = {
            ...first,
            name: enrichedSpot.name,
            lat: enrichedSpot.lat ?? first.lat,
            lng: enrichedSpot.lng ?? first.lng,
            category: enrichedSpot.category,
            neighborhood: enrichedSpot.neighborhood || first.neighborhood,
            summary: enrichedSpot.summary,
            vibeTags:
              enrichedSpot.vibeTags.length > 0
                ? enrichedSpot.vibeTags
                : first.vibeTags,
            estimatedDurationMins: enrichedSpot.estimatedDurationMins,
            ...(enrichedSpot.websiteUrl
              ? { websiteUrl: enrichedSpot.websiteUrl }
              : {}),
          };
          demo.suggestedPearls[0] = updated;
          demo.reply = `Saved **${updated.name}** in ${updated.neighborhood} (${updated.category}) and pinned it onto your map!`;
        } else if (urlHint?.lat !== undefined && urlHint?.lng !== undefined) {
          demo.suggestedPearls[0] = {
            ...first,
            name: urlHint.name || first.name,
            lat: urlHint.lat,
            lng: urlHint.lng,
            neighborhood: urlHint.neighborhood || first.neighborhood,
          };
        } else {
          const geo = await geocodePlaceName(first.name, cityHint);
          if (geo?.lat !== undefined && geo?.lng !== undefined) {
            demo.suggestedPearls[0] = {
              ...first,
              lat: geo.lat,
              lng: geo.lng,
              neighborhood: geo.neighborhood || first.neighborhood,
            };
          }
        }
      }

      return NextResponse.json({
        ...demo,
        aiMode: "demo" as const,
      });
    }

    const dateLabel = formatDateRange(
      projectBrief?.startDate || "",
      projectBrief?.endDate || "",
      projectBrief?.dateMode,
      projectBrief?.flexibleDays,
      projectBrief?.flexibleWindow
    );

    const hotelLine = projectBrief?.hotel
      ? `${projectBrief.hotel.name} (${projectBrief.hotel.neighborhood || ""}, ${projectBrief.hotel.lat}, ${projectBrief.hotel.lng})`
      : "Not set yet";

    const recentChat = history
      .slice(-6)
      .map((h) => `${h.role === "user" ? "Traveler" : "Perla Assistant"}: ${h.content}`)
      .join("\n");

    const resolvedContext = urlHint
      ? `\nVerified Link & Place Metadata: ${JSON.stringify({
          ...urlHint,
          ...(enrichedSpot?.resolved
            ? {
                verifiedCategory: enrichedSpot.category,
                verifiedNeighborhood: enrichedSpot.neighborhood,
                factualSummary: enrichedSpot.summary,
              }
            : {}),
        })}`
      : "";

    const tools: GeminiToolConfig[] = pastedUrl
      ? [{ type: "google_search" }, { type: "url_context" }]
      : [{ type: "google_search" }];

    const raw = await generateStructuredJson<unknown>({
      systemInstruction:
        "You are Perla Assistant, a calm, factual travel concierge beside the traveler's interactive map. Use Google Search and URL Context to verify real places, coordinates, hotels, and transit info. Every place name, neighborhood, category, and description in suggestedPearls MUST be real and strictly factual — NEVER fabricate generic placeholders like 'Curated Discovery' or unverified descriptions. You can: (1) smart-parse pasted Google Maps URLs, IG/TikTok captions, or spot notes into structured Pearls (set intent='add_spots' and populate suggestedPearls with accurate WGS84 coordinates — prefer Verified Link & Place Metadata coordinates when provided); (2) detect when the user shares their hotel/accommodation (set intent='set_hotel' and populate detectedHotel with real coordinates); (3) recommend convenient spots near their hotel or along their saved neighborhoods (set intent='recommend' and populate suggestedPearls); or (4) answer trip, transit, food, or rainy-day questions concisely (intent='answer'). Always prioritize convenience to their hotel when a hotel is set.",
      prompt: `Trip Context:
- Project: ${projectBrief?.name || "Travel Plan"}
- Destination: ${projectBrief?.destination || "Unknown"}
- Dates: ${dateLabel}
- Hotel Base: ${hotelLine}
- Trip Notes: ${projectBrief?.instructions || "None"}
- Saved Pearls (${pearls.length}): ${pearls.map((p) => `${p.name} (${p.neighborhood}, ${p.category})`).join("; ") || "None yet"}${resolvedContext}

${recentChat ? `Recent conversation:\n${recentChat}\n\n` : ""}New traveler message:
"""
${message}
"""`,
      responseSchema: agentResponseSchema,
      tools,
      temperature: 0.35,
    });

    const validated = AgentResponseSchema.safeParse(raw);
    if (!validated.success) {
      return NextResponse.json(
        { error: "Agent response could not be parsed. Please try again." },
        { status: 502 }
      );
    }

    const cleanedPearls = validated.data.suggestedPearls.filter(
      (p) => !isGenericPlaceName(p.name)
    );
    if (
      cleanedPearls.length > 0 &&
      enrichedSpot?.hint.exactPinCoords &&
      enrichedSpot.lat !== undefined &&
      enrichedSpot.lng !== undefined
    ) {
      cleanedPearls[0] = {
        ...cleanedPearls[0],
        lat: enrichedSpot.lat,
        lng: enrichedSpot.lng,
      };
    }

    return NextResponse.json({
      ...validated.data,
      suggestedPearls: cleanedPearls,
      aiMode: "gemini" as const,
    });
  } catch (err) {
    const msg =
      err instanceof Error
        ? err.message
        : "Perla Assistant hit a snag right now.";
    return NextResponse.json({ error: msg }, { status: 500 });
  }
}
