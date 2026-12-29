import {
  FocusTag,
  ItineraryPlan,
  Pearl,
  PearlInsights,
  ProjectBrief,
  RecommendationBundle,
  TimelyEventsBundle,
  TripPace,
} from "@/types/perla";
import {
  fallbackBuildItinerary,
  fallbackExtractPearl,
  fallbackPearlInsights,
  fallbackRecommend,
  fallbackResearchTimelyEvents,
  fallbackTravelAgent,
} from "@/lib/fallbacks";
import {
  extractUrlFromText,
  geocodePlaceName,
  parseCoordsFromUrlOrHtml,
  parsePlaceNameFromGoogleUrl,
  resolveAndEnrichPlace,
  ResolvedPlaceHint,
  searchPlaces,
} from "@/lib/urlResolver";

const API_BASE = (process.env.NEXT_PUBLIC_API_BASE_URL || "").replace(/\/$/, "");

async function postJsonOrFallback<T>(
  path: string,
  body: unknown,
  onStaticFallback: () => Promise<T> | T
): Promise<T> {
  try {
    const res = await fetch(`${API_BASE}${path}`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(body),
    });

    const contentType = res.headers.get("content-type") || "";
    // On static hosts (like GitHub Pages), /api/* returns 404/405 HTML instead of JSON
    if (!contentType.includes("application/json")) {
      return await onStaticFallback();
    }

    const data = await res.json();
    if (!res.ok) {
      if (res.status === 404 || res.status === 405) {
        return await onStaticFallback();
      }
      throw new Error(data.error || "Request failed.");
    }
    return data as T;
  } catch (err) {
    // Network/404 failure on static hosting gracefully uses local engine
    if (err instanceof TypeError) {
      return await onStaticFallback();
    }
    throw err;
  }
}

export function extractPearlApi(params: {
  text: string;
  contextCity?: string;
  projectBrief?: ProjectBrief;
}) {
  return postJsonOrFallback<{
    pearl: Omit<Pearl, "id" | "createdAt" | "sourceNote">;
    aiMode: "gemini" | "demo";
  }>("/api/extract", params, async () => {
    const city = params.projectBrief?.destination || params.contextCity;
    const rawUrl = extractUrlFromText(params.text);
    const enriched = await resolveAndEnrichPlace({
      text: params.text,
      cityContext: city,
      isServer: false,
    });

    if (!enriched.resolved) {
      throw new Error(
        enriched.unresolvedReason ||
          "Couldn't read the place name from this link automatically. Add the place name alongside the link or paste the full Google Maps URL."
      );
    }

    const base = fallbackExtractPearl(params.text, city, {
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

    return {
      pearl: {
        ...base,
        ...(rawUrl ? { sourceUrl: rawUrl } : {}),
      },
      aiMode: "demo",
    };
  });
}

export function buildItineraryApi(params: {
  pearls: Pearl[];
  durationDays: number;
  pace: TripPace;
  focusTags: FocusTag[];
  projectBrief?: ProjectBrief;
}) {
  return postJsonOrFallback<{ itinerary: ItineraryPlan }>(
    "/api/itinerary",
    params,
    () => {
      const demo = fallbackBuildItinerary(
        params.pearls,
        params.durationDays,
        params.pace,
        params.focusTags,
        params.projectBrief
      );
      return {
        itinerary: {
          ...demo,
          durationDays: params.durationDays,
          pace: params.pace,
          focusTags: params.focusTags,
          generatedAt: new Date().toISOString(),
          aiMode: "demo",
        },
      };
    }
  );
}

export function recommendAlongWayApi(params: {
  pearls: Pearl[];
  projectBrief?: ProjectBrief;
}) {
  return postJsonOrFallback<{ recommendations: RecommendationBundle }>(
    "/api/recommend",
    params,
    () => {
      const demo = fallbackRecommend(params.pearls, params.projectBrief);
      return {
        recommendations: {
          ...demo,
          generatedAt: new Date().toISOString(),
          aiMode: "demo",
        },
      };
    }
  );
}

export function researchTimelyEventsApi(params: {
  pearls: Pearl[];
  projectBrief?: ProjectBrief;
}) {
  return postJsonOrFallback<{ timelyEvents: TimelyEventsBundle }>(
    "/api/events",
    params,
    () => {
      const demo = fallbackResearchTimelyEvents(
        params.pearls,
        params.projectBrief
      );
      return {
        timelyEvents: {
          ...demo,
          researchedAt: new Date().toISOString(),
          aiMode: "demo",
        },
      };
    }
  );
}

export function askTravelAgentApi(params: {
  message: string;
  history: { role: "user" | "assistant"; content: string }[];
  pearls: Pearl[];
  projectBrief?: ProjectBrief;
}) {
  return postJsonOrFallback<{
    reply: string;
    intent: "add_spots" | "set_hotel" | "recommend" | "answer";
    detectedHotel: ReturnType<typeof fallbackTravelAgent>["detectedHotel"];
    suggestedPearls: Array<
      Omit<Pearl, "id" | "createdAt" | "sourceNote"> & { sourceUrl?: string }
    >;
    aiMode: "gemini" | "demo";
  }>("/api/agent", params, async () => {
    const city = params.projectBrief?.destination;
    const rawUrl = extractUrlFromText(params.message);
    const urlName = rawUrl ? parsePlaceNameFromGoogleUrl(rawUrl) : undefined;
    const urlCoords = rawUrl ? parseCoordsFromUrlOrHtml(rawUrl) : null;

    const enrichedMessage = urlName
      ? `${params.message} (${urlName})`
      : params.message;
    const res = fallbackTravelAgent(
      enrichedMessage,
      params.pearls,
      params.projectBrief
    );

    if (res.detectedHotel) {
      if (urlName) res.detectedHotel.name = urlName;
      if (urlCoords) {
        res.detectedHotel.lat = urlCoords.lat;
        res.detectedHotel.lng = urlCoords.lng;
      } else {
        const cleanHotelQuery = (urlName || res.detectedHotel.name)
          .replace(/https?:\/\/[^\s]+/gi, "")
          .trim();
        const geo = await geocodePlaceName(cleanHotelQuery, city);
        if (geo?.lat !== undefined && geo?.lng !== undefined) {
          res.detectedHotel.lat = geo.lat;
          res.detectedHotel.lng = geo.lng;
          if (geo.name && !urlName) res.detectedHotel.name = geo.name;
          if (geo.neighborhood) {
            res.detectedHotel.neighborhood = geo.neighborhood;
          }
          if (geo.address) res.detectedHotel.address = geo.address;
        }
      }
    }

    const suggestedPearls: Array<
      Omit<Pearl, "id" | "createdAt" | "sourceNote"> & { sourceUrl?: string }
    > = res.suggestedPearls.map((p) => ({ ...p }));

    if (res.intent === "add_spots" && suggestedPearls.length > 0) {
      const enriched = await resolveAndEnrichPlace({
        text: params.message.replace(/^(add|save|pin|shuck)\s+/i, ""),
        cityContext: city,
        isServer: false,
      });

      if (!enriched.resolved) {
        return {
          reply:
            enriched.unresolvedReason ||
            "I couldn't read the place name from that link automatically. Try sending the place name alongside the link (e.g. `Joe's Pizza https://...`) or paste the full Google Maps URL.",
          intent: "answer" as const,
          detectedHotel: null,
          suggestedPearls: [],
          aiMode: "demo",
        };
      }

      const first = suggestedPearls[0];
      const updated = {
        ...first,
        name: enriched.name,
        lat: enriched.lat ?? first.lat,
        lng: enriched.lng ?? first.lng,
        category: enriched.category,
        neighborhood: enriched.neighborhood || first.neighborhood,
        summary: enriched.summary,
        vibeTags:
          enriched.vibeTags.length > 0 ? enriched.vibeTags : first.vibeTags,
        estimatedDurationMins: enriched.estimatedDurationMins,
        ...(enriched.websiteUrl ? { websiteUrl: enriched.websiteUrl } : {}),
        ...(rawUrl ? { sourceUrl: rawUrl } : {}),
      };
      suggestedPearls[0] = updated;
      res.reply = `Saved **${updated.name}** in ${updated.neighborhood} (${updated.category}) and pinned it onto your map!`;
    }

    return {
      ...res,
      suggestedPearls,
      aiMode: "demo",
    };
  });
}

/**
 * Searches real places & hotels via the perla backend geocoding proxy (`/api/places/search`),
 * falling back to direct Nominatim lookup on static hosts (GitHub Pages).
 */
export async function searchPlacesApi(
  query: string,
  cityContext?: string,
  limit = 5
): Promise<ResolvedPlaceHint[]> {
  const clean = query.trim();
  if (clean.length < 2) return [];

  try {
    const qs = new URLSearchParams({
      q: clean,
      limit: String(limit),
    });
    if (cityContext?.trim()) qs.set("city", cityContext.trim());

    const res = await fetch(`${API_BASE}/api/places/search?${qs.toString()}`);
    const ct = res.headers.get("content-type") || "";
    if (res.ok && ct.includes("application/json")) {
      const data = (await res.json()) as { results?: ResolvedPlaceHint[] };
      if (Array.isArray(data.results)) return data.results;
    }
  } catch {
    // Static host fallback below
  }

  return searchPlaces(clean, cityContext, limit);
}

export interface BackendHealthStatus {
  ok: boolean;
  ai: {
    configured: boolean;
    model: string;
  };
  database: {
    backend: "supabase" | "server-db" | "browser-vault";
    writable: boolean;
    sharedTripsCount: number;
  };
}

export async function getBackendHealthApi(): Promise<BackendHealthStatus | null> {
  try {
    const res = await fetch(`${API_BASE}/api/health`);
    const ct = res.headers.get("content-type") || "";
    if (res.ok && ct.includes("application/json")) {
      return (await res.json()) as BackendHealthStatus;
    }
  } catch {
    // Static host
  }
  return null;
}

export function getPearlInsightsApi(params: {
  pearl: Pearl;
  existingPearls: Pearl[];
  projectBrief?: ProjectBrief;
}) {
  return postJsonOrFallback<{ insights: PearlInsights }>(
    "/api/pearl-insights",
    params,
    () => {
      const demo = fallbackPearlInsights(
        params.pearl,
        params.existingPearls,
        params.projectBrief
      );
      return {
        insights: {
          ...demo,
          generatedAt: new Date().toISOString(),
          aiMode: "demo",
        },
      };
    }
  );
}

export function getDirectionsApi(params: {
  origin: { lat: number; lng: number; name?: string };
  destination: { lat: number; lng: number; name?: string };
  mode: import("@/types/perla").TravelMode;
  city?: string;
}) {
  return postJsonOrFallback<{
    route: import("@/lib/transitGuide").DirectionsRouteResult;
  }>("/api/directions", params, async () => {
    const { estimateLegTravel, findNearestStation } = await import(
      "@/lib/transitGuide"
    );
    const est = estimateLegTravel(
      params.origin,
      params.destination,
      params.mode,
      params.city || ""
    );

    if (params.mode === "subway") {
      const origSt = findNearestStation(
        params.origin.lat,
        params.origin.lng,
        params.city || ""
      );
      const destSt = findNearestStation(
        params.destination.lat,
        params.destination.lng,
        params.city || ""
      );
      if (origSt && destSt && origSt.station.name !== destSt.station.name) {
        return {
          route: {
            mode: "subway",
            durationMins: est.durationMins,
            distanceKm: est.distanceKm,
            summary: est.summary,
            polyline: [
              [params.origin.lat, params.origin.lng],
              [origSt.station.lat, origSt.station.lng],
              [destSt.station.lat, destSt.station.lng],
              [params.destination.lat, params.destination.lng],
            ],
            provider: "transit-corridor",
            originStation: origSt.station,
            destinationStation: destSt.station,
            transitLine: origSt.station.line,
            transitLineColor: origSt.station.lineColor,
            walkToStationMins: origSt.walkMins,
            walkFromStationMins: destSt.walkMins,
          },
        };
      }
    }

    return {
      route: {
        mode: params.mode,
        durationMins: est.durationMins,
        distanceKm: est.distanceKm,
        summary: est.summary,
        polyline: [
          [params.origin.lat, params.origin.lng],
          [params.destination.lat, params.destination.lng],
        ],
        provider: "estimate",
      },
    };
  });
}

export function generateCityStampApi(params: {
  destination: string;
  tripName?: string;
  instructions?: string;
  avoidLabels?: string[];
}) {
  return postJsonOrFallback<{
    stamp: import("@/lib/cityStamp").CustomCityStampData;
    encoded: string;
    aiMode: "gemini" | "demo";
  }>("/api/city-stamp", params, async () => {
    const { encodeCustomStamp, generateFallbackCityStamp } = await import(
      "@/lib/cityStamp"
    );
    const stamp = generateFallbackCityStamp(
      params.destination,
      params.tripName,
      params.avoidLabels || []
    );
    return {
      stamp,
      encoded: encodeCustomStamp(stamp),
      aiMode: "demo",
    };
  });
}

export async function getSpotSuggestionsApi(params: {
  destination: string;
  placesToGo?: string;
  instructions?: string;
  existingNames?: string[];
}): Promise<import("@/lib/spotSuggestions").SpotSuggestion[]> {
  try {
    const res = await fetch(`${API_BASE}/api/spot-suggestions`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(params),
    });
    const ct = res.headers.get("content-type") || "";
    if (res.ok && ct.includes("application/json")) {
      const data = (await res.json()) as {
        suggestions?: import("@/lib/spotSuggestions").SpotSuggestion[];
      };
      if (Array.isArray(data.suggestions)) {
        return data.suggestions;
      }
    }
  } catch {
    // Gracefully fall back to client-side curated engine
  }
  return [];
}


