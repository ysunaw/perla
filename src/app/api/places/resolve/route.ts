import { NextResponse } from "next/server";
import {
  extractUrlFromText,
  geocodePlaceName,
  isSafePublicUrl,
  resolvePastedUrl,
  reverseGeocode,
} from "@/lib/urlResolver";
import { checkRateLimit, getClientIdentifier } from "@/lib/rateLimit";

/**
 * POST /api/places/resolve
 * Safely resolves a shortened Google Maps / social URL (with SSRF guard) and
 * geocodes fallback coordinates if the URL doesn't embed lat/lng directly.
 */
export async function POST(request: Request) {
  const clientKey = `places:resolve:${getClientIdentifier(request)}`;
  const rl = checkRateLimit({ key: clientKey, limit: 30, windowMs: 60_000 });
  if (!rl.allowed) {
    return NextResponse.json(
      { error: "Too many link resolution requests. Please try again shortly." },
      {
        status: 429,
        headers: { "Retry-After": String(rl.retryAfterSeconds) },
      }
    );
  }

  const body = (await request.json().catch(() => null)) as {
    url?: string;
    text?: string;
    city?: string;
  } | null;

  const rawInput = (body?.url || body?.text || "").trim();
  if (!rawInput) {
    return NextResponse.json(
      { error: "Provide a URL or place name to resolve." },
      { status: 400 }
    );
  }

  const extractedUrl = extractUrlFromText(rawInput);
  if (extractedUrl && !isSafePublicUrl(extractedUrl)) {
    return NextResponse.json(
      { error: "Only public http(s) links can be resolved." },
      { status: 400 }
    );
  }

  const hint = extractedUrl
    ? await resolvePastedUrl(extractedUrl)
    : { name: rawInput };

  if (hint.lat === undefined || hint.lng === undefined) {
    const query = hint.name || rawInput.replace(/https?:\/\/[^\s]+/gi, "").trim();
    if (query.length >= 2) {
      const geo = await geocodePlaceName(query, body?.city);
      if (geo) {
        return NextResponse.json({
          place: {
            ...hint,
            name: hint.name || geo.name,
            lat: geo.lat,
            lng: geo.lng,
            neighborhood: hint.neighborhood || geo.neighborhood,
            address: hint.address || geo.address,
          },
        });
      }
    }
  } else if (!hint.neighborhood || !hint.address) {
    const rev = await reverseGeocode(hint.lat, hint.lng);
    if (rev) {
      return NextResponse.json({
        place: {
          ...hint,
          name: hint.name || rev.name,
          neighborhood: hint.neighborhood || rev.neighborhood,
          address: hint.address || rev.address,
        },
      });
    }
  }

  return NextResponse.json({ place: hint });
}
