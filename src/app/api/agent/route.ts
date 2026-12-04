import { NextResponse } from "next/server";
import { Type, Schema } from "@google/genai";
import { AgentRequestSchema, AgentResponseSchema } from "@/lib/schemas";
import { generateStructuredJson, isGeminiConfigured } from "@/lib/gemini";
import { fallbackTravelAgent } from "@/lib/fallbacks";
import { formatDateRange } from "@/types/perla";
import {
  extractUrlFromText,
  geocodePlaceName,
  resolvePastedUrl,
} from "@/lib/urlResolver";

const agentResponseSchema: Schema = {
  type: Type.OBJECT,
  properties: {
    reply: {
      type: Type.STRING,
      description:
        "Warm, concise, practical response as PERLA's hovering travel agent.",
    },
    intent: {
      type: Type.STRING,
      description:
        "One of: add_spots (user pasted a link/caption or explicitly asked to add a place), set_hotel (user told us where they are staying), recommend (suggesting places to consider), answer (general advice/transit/tips).",
    },
    suggestedPearls: {
      type: Type.ARRAY,
      description:
        "Any spots extracted from a pasted link/caption OR recommended places the user can add to their map with one click.",
      items: {
        type: Type.OBJECT,
        properties: {
          name: { type: Type.STRING },
          lat: { type: Type.NUMBER },
          lng: { type: Type.NUMBER },
          category: { type: Type.STRING },
          neighborhood: { type: Type.STRING },
          estimatedDurationMins: { type: Type.INTEGER },
          vibeTags: { type: Type.ARRAY, items: { type: Type.STRING } },
          summary: { type: Type.STRING },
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
      type: Type.OBJECT,
      nullable: true,
      description:
        "Set ONLY when the user provides or updates their hotel/accommodation.",
      properties: {
        name: { type: Type.STRING },
        address: { type: Type.STRING },
        neighborhood: { type: Type.STRING },
        lat: { type: Type.NUMBER },
        lng: { type: Type.NUMBER },
        notes: { type: Type.STRING },
      },
      required: ["name", "lat", "lng"],
    },
  },
  required: ["reply", "intent", "suggestedPearls"],
};

export async function POST(request: Request) {
  try {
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
    const urlHint = pastedUrl ? await resolvePastedUrl(pastedUrl) : null;

    if (!isGeminiConfigured()) {
      const demo = fallbackTravelAgent(
        urlHint?.name ? `${message} (${urlHint.name})` : message,
        pearls.map((p) => ({ ...p, createdAt: "" })),
        projectBrief
      );

      // Enhance demo hotel with real URL or Nominatim geocoded coordinates from the raw user query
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

      // Enhance demo added spot with real URL or Nominatim coordinates
      if (demo.intent === "add_spots" && demo.suggestedPearls.length > 0) {
        const first = demo.suggestedPearls[0];
        if (urlHint?.lat !== undefined && urlHint?.lng !== undefined) {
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
      .map((h) => `${h.role === "user" ? "Traveler" : "PERLA"}: ${h.content}`)
      .join("\n");

    const resolvedContext = urlHint
      ? `\nResolved Link Metadata: ${JSON.stringify(urlHint)}`
      : "";

    const raw = await generateStructuredJson<unknown>({
      systemInstruction:
        "You are Perla Assistant, a calm, sharp, classic travel concierge hovering beside the traveler's interactive map. You can: (1) smart-parse pasted Google Maps URLs, IG/TikTok captions, or spot notes into structured Pearls (set intent='add_spots' and populate suggestedPearls with accurate WGS84 coordinates — prefer Resolved Link Metadata coordinates when provided); (2) detect when the user shares their hotel/accommodation (set intent='set_hotel' and populate detectedHotel with real coordinates); (3) recommend convenient spots near their hotel or along their saved neighborhoods (set intent='recommend' and populate suggestedPearls); or (4) answer trip, transit, food, or rainy-day questions concisely (intent='answer'). Always prioritize convenience to their hotel when a hotel is set.",
      prompt: `Trip Context:
- Project: ${projectBrief?.name || "Travel Plan"}
- Destination: ${projectBrief?.destination || "Unknown"}
- Dates: ${dateLabel}
- Hotel Base: ${hotelLine}
- High-Level Brief: ${projectBrief?.instructions || "None"}
- Saved Pearls (${pearls.length}): ${pearls.map((p) => `${p.name} (${p.neighborhood}, ${p.category})`).join("; ") || "None yet"}${resolvedContext}

${recentChat ? `Recent conversation:\n${recentChat}\n\n` : ""}New traveler message:
"""
${message}
"""`,
      responseSchema: agentResponseSchema,
      temperature: 0.45,
    });

    const validated = AgentResponseSchema.safeParse(raw);
    if (!validated.success) {
      return NextResponse.json(
        { error: "Agent response could not be parsed. Please try again." },
        { status: 502 }
      );
    }

    return NextResponse.json({
      ...validated.data,
      aiMode: "gemini" as const,
    });
  } catch (err) {
    const msg =
      err instanceof Error
        ? err.message
        : "Perla Agent hit a snag right now.";
    return NextResponse.json({ error: msg }, { status: 500 });
  }
}
