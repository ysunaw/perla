import { NextResponse } from "next/server";
import {
  CityStampRequestSchema,
  CityStampResponseSchema,
} from "@/lib/schemas";
import {
  generateStructuredJson,
  isGeminiConfigured,
  JsonSchemaObject,
} from "@/lib/gemini";
import {
  CustomCityStampData,
  encodeCustomStamp,
  generateFallbackCityStamp,
  sanitizeStampSvg,
} from "@/lib/cityStamp";
import { checkRateLimit, getClientIdentifier } from "@/lib/rateLimit";

export const maxDuration = 60;

const cityStampJsonSchema: JsonSchemaObject = {
  type: "object",
  properties: {
    label: {
      type: "string",
      description:
        "Cute 2-3 word sticker title capturing the iconic city subject (e.g. 'Taipei Boba Cup', 'Reykjavik Puffin', 'Venice Gondola', 'Marrakech Lantern'). Max 28 characters.",
    },
    motif: {
      type: "string",
      description:
        "One short charming sentence explaining what special local detail of this city the sticker celebrates.",
    },
    svg: {
      type: "string",
      description:
        "Clean inner SVG shape elements ONLY (no outer <svg> tag, no <text>, no <defs>, no gradients) designed for viewBox='0 0 48 48'. Use 7 to 18 crisp shapes (<path>, <circle>, <ellipse>, <rect>, <line>, <polygon>, <polyline>) centered inside x:7..41 y:7..41, outlined in soft plum ink '#493366' (stroke-width 1.4 to 1.8, round caps/joins) with muted pastel solid fills.",
    },
  },
  required: ["label", "motif", "svg"],
};

const SYSTEM_INSTRUCTION = `You are PERLA's kawaii stationery & travel-stamp illustrator.
Your job is to design a ONE-OF-A-KIND cute pastel die-cut sticker stamp representing a specific city's most special, iconic, unmistakable local culture — such as a signature local food/drink, beloved wildlife/mascot, iconic architecture, folk craft, or famous neighborhood landmark.

Design rules (strict):
1. NEVER draw generic travel icons like airplanes, globes, compasses, suitcases, or map pins. Always celebrate something genuinely unique and recognizable about that exact city!
2. Output ONLY inner SVG markup for a 48x48 canvas (viewBox="0 0 48 48"), with NO outer <svg> tag, NO <text>, NO <defs>, NO <linearGradient>, NO url(...), NO <image>, NO <script>.
3. Keep the silhouette well-proportioned and centered within x: 7..41, y: 7..41 so it reads clearly at both 28px and 48px.
4. Use PERLA's flat 2D pastel stationery palette:
   - Outlines: stroke="#493366" with stroke-width="1.5" to "1.8", stroke-linecap="round", stroke-linejoin="round"
   - Soft solid pastel fills: lavender (#DFD2F7, #EAE0FA, #A98CE0), blush pink (#F7D6E4, #F4A8C4), warm peach/terracotta (#F4C79B, #F4B792, #F9D59E), butter yellow (#F9DE8B, #FBF1C7), matcha sage (#BFE0A4, #C6E3A6), sky/cobalt (#D4EBF9, #9BBCE6, #7AA4D6), milk cream (#FFFDF9, #FFF8F0).
5. Use 7 to 18 clean geometric/organic elements (<path>, <circle>, <ellipse>, <rect>, <line>, <polygon>, <polyline>) and add a tiny charming finishing detail (such as soft steam curls, rosy cheeks, tiny 4-point sparkle, or cute eyes where natural).
6. If the user provides previous/avoided sticker labels, invent a COMPLETELY DIFFERENT iconic symbol of that city!`;

export async function POST(request: Request) {
  try {
    const rl = checkRateLimit({
      key: `ai:city-stamp:${getClientIdentifier(request)}`,
      limit: 30,
      windowMs: 60_000,
    });
    if (!rl.allowed) {
      return NextResponse.json(
        { error: "Too many stamp requests. Take a breath and try again in a moment." },
        {
          status: 429,
          headers: { "Retry-After": String(rl.retryAfterSeconds) },
        }
      );
    }

    const body = await request.json().catch(() => null);
    const parsed = CityStampRequestSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        {
          error:
            parsed.error.issues[0]?.message ||
            "Please provide a destination for your surprise city stamp.",
        },
        { status: 400 }
      );
    }

    const { destination, tripName, instructions, avoidLabels } = parsed.data;
    const cleanCity = destination.split(",")[0].trim() || destination;

    if (!isGeminiConfigured()) {
      const fallback = generateFallbackCityStamp(
        destination,
        tripName,
        avoidLabels
      );
      return NextResponse.json({
        stamp: fallback,
        encoded: encodeCustomStamp(fallback),
        aiMode: "demo" as const,
      });
    }

    try {
      const avoidLine =
        avoidLabels.length > 0
          ? `\n- Already tried (choose a DIFFERENT unique symbol of this city!): ${avoidLabels.join(", ")}`
          : "";
      const vibeLine = instructions
        ? `\n- Trip vibe / notes (optional flavor): ${instructions}`
        : "";
      const tripLine = tripName ? `\n- Trip title: ${tripName}` : "";

      const raw = await generateStructuredJson<unknown>({
        systemInstruction: SYSTEM_INSTRUCTION,
        prompt: `Create a unique, adorable pastel 48x48 vector city stamp sticker for:
- Destination: ${destination}${tripLine}${vibeLine}${avoidLine}

Make sure the sticker instantly evokes ${cleanCity}'s special local charm!`,
        responseSchema: cityStampJsonSchema,
        temperature: 0.78,
      });

      const validated = CityStampResponseSchema.safeParse(raw);
      if (validated.success) {
        const sanitizedSvg = sanitizeStampSvg(validated.data.svg);
        if (sanitizedSvg) {
          const stamp: CustomCityStampData = {
            label: validated.data.label.slice(0, 36),
            motif: validated.data.motif.slice(0, 140),
            city: cleanCity,
            svg: sanitizedSvg,
            aiMode: "gemini",
          };
          return NextResponse.json({
            stamp,
            encoded: encodeCustomStamp(stamp),
            aiMode: "gemini" as const,
          });
        }
      }
    } catch {
      // Fall back gracefully to our curated/procedural unique city stamp engine
    }

    const fallback = generateFallbackCityStamp(
      destination,
      tripName,
      avoidLabels
    );
    return NextResponse.json({
      stamp: fallback,
      encoded: encodeCustomStamp(fallback),
      aiMode: "demo" as const,
    });
  } catch (err) {
    return NextResponse.json(
      {
        error:
          err instanceof Error
            ? err.message
            : "Could not craft a city stamp right now.",
      },
      { status: 500 }
    );
  }
}
