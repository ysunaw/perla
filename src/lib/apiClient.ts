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

const API_BASE = (process.env.NEXT_PUBLIC_API_BASE_URL || "").replace(/\/$/, "");

async function postJsonOrFallback<T>(
  path: string,
  body: unknown,
  onStaticFallback: () => T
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
      return onStaticFallback();
    }

    const data = await res.json();
    if (!res.ok) {
      if (res.status === 404 || res.status === 405) {
        return onStaticFallback();
      }
      throw new Error(data.error || "Request failed.");
    }
    return data as T;
  } catch (err) {
    // Network/404 failure on static hosting gracefully uses local engine
    if (err instanceof TypeError) {
      return onStaticFallback();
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
  }>("/api/extract", params, () => ({
    pearl: fallbackExtractPearl(
      params.text,
      params.projectBrief?.destination || params.contextCity
    ),
    aiMode: "demo",
  }));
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
  return postJsonOrFallback<
    ReturnType<typeof fallbackTravelAgent> & { aiMode: "gemini" | "demo" }
  >("/api/agent", params, () => ({
    ...fallbackTravelAgent(params.message, params.pearls, params.projectBrief),
    aiMode: "demo",
  }));
}
