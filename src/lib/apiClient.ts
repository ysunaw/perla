import {
  FocusTag,
  ItineraryPlan,
  Pearl,
  ProjectBrief,
  RecommendationBundle,
  TimelyEventsBundle,
  TripPace,
} from "@/types/perla";
import {
  fallbackBuildItinerary,
  fallbackExtractPearl,
  fallbackRecommend,
  fallbackResearchTimelyEvents,
  fallbackTravelAgent,
} from "@/lib/fallbacks";
import {
  extractUrlFromText,
  geocodePlaceName,
  parseCoordsFromUrlOrHtml,
  parsePlaceNameFromGoogleUrl,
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
    const urlName = rawUrl ? parsePlaceNameFromGoogleUrl(rawUrl) : undefined;
    const urlCoords = rawUrl ? parseCoordsFromUrlOrHtml(rawUrl) : null;
    const base = fallbackExtractPearl(urlName || params.text, city);

    if (urlName) {
      base.name = urlName;
    }
    if (urlCoords) {
      base.lat = urlCoords.lat;
      base.lng = urlCoords.lng;
    } else {
      const geoQuery =
        urlName ||
        params.text.replace(/https?:\/\/[^\s]+/gi, "").trim() ||
        base.name;
      const geo = await geocodePlaceName(geoQuery, city);
      if (geo?.lat !== undefined && geo?.lng !== undefined) {
        base.lat = geo.lat;
        base.lng = geo.lng;
        if (geo.name && (!urlName || urlName.length < 3)) {
          base.name = geo.name;
        }
        if (geo.neighborhood) {
          base.neighborhood = geo.neighborhood;
        }
      }
    }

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

    if (suggestedPearls.length > 0 && rawUrl) {
      const first = suggestedPearls[0];
      first.sourceUrl = rawUrl;
      if (urlName) first.name = urlName;
      if (urlCoords) {
        first.lat = urlCoords.lat;
        first.lng = urlCoords.lng;
      } else {
        const geo = await geocodePlaceName(urlName || first.name, city);
        if (geo?.lat !== undefined && geo?.lng !== undefined) {
          first.lat = geo.lat;
          first.lng = geo.lng;
          if (geo.neighborhood) first.neighborhood = geo.neighborhood;
        }
      }
    }

    return {
      ...res,
      suggestedPearls,
      aiMode: "demo",
    };
  });
}
