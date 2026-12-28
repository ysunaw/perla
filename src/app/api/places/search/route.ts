import { NextResponse } from "next/server";
import { searchPlaces } from "@/lib/urlResolver";
import { checkRateLimit, getClientIdentifier } from "@/lib/rateLimit";

export const dynamic = "force-dynamic";

/**
 * GET /api/places/search?q=...&city=...&limit=5
 * Server-side cached geocoding proxy (uses compliant User-Agent & rate limiting).
 */
export async function GET(request: Request) {
  const clientKey = `places:search:${getClientIdentifier(request)}`;
  const rl = checkRateLimit({ key: clientKey, limit: 45, windowMs: 60_000 });
  if (!rl.allowed) {
    return NextResponse.json(
      { error: "Too many search requests. Please slow down briefly." },
      {
        status: 429,
        headers: { "Retry-After": String(rl.retryAfterSeconds) },
      }
    );
  }

  const { searchParams } = new URL(request.url);
  const q = (searchParams.get("q") || "").trim();
  const city = (searchParams.get("city") || "").trim() || undefined;
  const rawLimit = Number(searchParams.get("limit") || "5");
  const limit = Number.isFinite(rawLimit)
    ? Math.max(1, Math.min(8, Math.round(rawLimit)))
    : 5;

  if (q.length < 2) {
    return NextResponse.json({ results: [] });
  }

  const results = await searchPlaces(q, city, limit);
  return NextResponse.json(
    { results },
    {
      headers: {
        "Cache-Control": "public, max-age=120",
      },
    }
  );
}
