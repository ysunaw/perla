import {
  FocusTag,
  formatDateRange,
  HiddenPearl,
  HotelStay,
  ItineraryDay,
  Pearl,
  TimelyEvent,
  TravelVibeProfile,
  TripPace,
} from "@/types/perla";
import {
  estimateLegTravel,
  findNearestStation,
  getDestinationTransitProfile,
} from "@/lib/transitGuide";
import { findCuratedSpotMatch } from "@/lib/spotSuggestions";

export interface FallbackBrief {
  name?: string;
  destination?: string;
  placesToGo?: string;
  dateMode?: "exact" | "flexible";
  startDate?: string;
  endDate?: string;
  flexibleDays?: number;
  flexibleWindow?: string;
  hotel?: HotelStay | null;
  instructions?: string;
}

interface KnownSpot {
  keywords: string[];
  name: string;
  lat: number;
  lng: number;
  category: string;
  neighborhood: string;
  estimatedDurationMins: number;
  vibeTags: string[];
  summary: string;
}

const KNOWN_SPOTS: KnownSpot[] = [
  // Tokyo
  {
    keywords: ["fuglen", "tomigaya", "oslo", "yoyogi"],
    name: "Fuglen Tokyo",
    lat: 35.6673,
    lng: 139.6897,
    category: "Coffee & Tea",
    neighborhood: "Tomigaya",
    estimatedDurationMins: 50,
    vibeTags: ["Nordic Roast", "Mid-Century", "Day-to-Night"],
    summary:
      "Norwegian espresso bar by morning and vintage cocktail salon by dusk, tucked beside Yoyogi Park's leafy backstreets.",
  },
  {
    keywords: ["tsukiji", "sushi", "market", "tamago"],
    name: "Tsukiji Outer Market",
    lat: 35.6655,
    lng: 139.7707,
    category: "Dining",
    neighborhood: "Tsukiji",
    estimatedDurationMins: 90,
    vibeTags: ["Street Bites", "Morning Energy", "Seafood"],
    summary:
      "Bustling labyrinth of knife artisans, dashi stalls, and counter-side seafood bowls best experienced before 9 AM.",
  },
  {
    keywords: ["shimokitazawa", "shimokita", "bonus track"],
    name: "Shimokitazawa Bonus Track & Vinyl Lanes",
    lat: 35.6606,
    lng: 139.6656,
    category: "Shopping & Craft",
    neighborhood: "Shimokitazawa",
    estimatedDurationMins: 100,
    vibeTags: ["Indie Shops", "Fermentation", "Bohemian"],
    summary:
      "Low-slung timber promenade of micro-bookstores, vinyl counters, and fermented-food bistros built over old rail tracks.",
  },
  {
    keywords: ["teamlab", "borderless", "azabudai"],
    name: "teamLab Borderless (Azabudai Hills)",
    lat: 35.6606,
    lng: 139.7405,
    category: "Culture & Art",
    neighborhood: "Azabudai",
    estimatedDurationMins: 120,
    vibeTags: ["Immersive Art", "Light & Sound", "Contemporary"],
    summary:
      "Boundary-free digital art museum where luminous installations spill seamlessly across rooms and respond to every step.",
  },
  {
    keywords: ["golden gai"],
    name: "Shinjuku Golden Gai",
    lat: 35.694,
    lng: 139.7046,
    category: "Nightlife",
    neighborhood: "Shinjuku",
    estimatedDurationMins: 90,
    vibeTags: ["Micro Bars", "Neon Alleys", "Late Night"],
    summary:
      "Six narrow wooden alleys packed with over 200 six-seat themed bars, cinema posters, and midnight conversation.",
  },
  // Seoul
  {
    keywords: ["onion", "seongsu", "warehouse"],
    name: "Cafe Onion Seongsu",
    lat: 37.5446,
    lng: 127.0581,
    category: "Coffee & Tea",
    neighborhood: "Seongsu-dong",
    estimatedDurationMins: 60,
    vibeTags: ["Brutalist", "Bakery", "Industrial"],
    summary:
      "Raw 1970s concrete metalworks factory turned cult bakery-roastery with rooftop pandoro tables.",
  },
  {
    keywords: ["gwangjang", "bindaetteok", "yukhoe"],
    name: "Gwangjang Market Night Stalls",
    lat: 37.57,
    lng: 126.9997,
    category: "Dining",
    neighborhood: "Jongno",
    estimatedDurationMins: 85,
    vibeTags: ["Street Food", "Electric", "Late Night"],
    summary:
      "Sizzling mung-bean pancakes, knife-cut kalguksu, and makgeolli poured shoulder-to-shoulder under neon canopies.",
  },
  // Lisbon
  {
    keywords: ["pasteis de belem", "belem", "nata"],
    name: "Pastéis de Belém & MAAT Riverfront",
    lat: 38.6975,
    lng: -9.2032,
    category: "Dining",
    neighborhood: "Belém",
    estimatedDurationMins: 75,
    vibeTags: ["Warm Pastry", "Tiles", "River Walk"],
    summary:
      "Blistered custard tarts dusted in cinnamon paired with a breezy walk to Amanda Levete's undulating ceramic museum.",
  },
];

const CITY_ANCHORS: { keywords: string[]; lat: number; lng: number; label: string }[] = [
  { keywords: ["kyoto", "gion", "arashiyama", "higashiyama"], lat: 35.0116, lng: 135.7681, label: "Kyoto" },
  { keywords: ["osaka", "namba", "dotonbori", "umeda"], lat: 34.6937, lng: 135.5023, label: "Osaka" },
  { keywords: ["tokyo", "shibuya", "shinjuku", "omotesando", "japan"], lat: 35.6762, lng: 139.725, label: "Tokyo" },
  { keywords: ["seoul", "seongsu", "euljiro", "korea"], lat: 37.5519, lng: 127.019, label: "Seoul" },
  { keywords: ["lisbon", "lisboa", "alfama", "portugal"], lat: 38.7139, lng: -9.146, label: "Lisbon" },
  { keywords: ["paris", "marais", "france"], lat: 48.8566, lng: 2.3522, label: "Paris" },
  { keywords: ["mexico", "cdmx", "roma norte", "condesa"], lat: 19.4194, lng: -99.162, label: "Mexico City" },
  { keywords: ["new york", "nyc", "brooklyn", "manhattan"], lat: 40.7128, lng: -74.006, label: "New York" },
  { keywords: ["london", "shoreditch", "soho"], lat: 51.5074, lng: -0.1278, label: "London" },
  { keywords: ["san francisco", "sf"], lat: 37.7749, lng: -122.4194, label: "San Francisco" },
  { keywords: ["los angeles", "la"], lat: 34.0522, lng: -118.2437, label: "Los Angeles" },
  { keywords: ["rome", "roma", "italy"], lat: 41.9028, lng: 12.4964, label: "Rome" },
  { keywords: ["barcelona", "spain"], lat: 41.3874, lng: 2.1686, label: "Barcelona" },
  { keywords: ["amsterdam", "netherlands"], lat: 52.3676, lng: 4.9041, label: "Amsterdam" },
  { keywords: ["taipei", "taiwan"], lat: 25.033, lng: 121.5654, label: "Taipei" },
  { keywords: ["bangkok", "thailand"], lat: 13.7563, lng: 100.5018, label: "Bangkok" },
];

function extractCoordinatesFromText(
  text: string
): { lat: number; lng: number } | null {
  const atMatch = text.match(/@(-?\d+\.\d+),\s*(-?\d+\.\d+)/);
  if (atMatch) {
    const lat = Number(atMatch[1]);
    const lng = Number(atMatch[2]);
    if (lat >= -90 && lat <= 90 && lng >= -180 && lng <= 180) {
      return { lat, lng };
    }
  }
  const pairMatch = text.match(/(-?\d{1,2}\.\d{3,}),\s*(-?\d{1,3}\.\d{3,})/);
  if (pairMatch) {
    const lat = Number(pairMatch[1]);
    const lng = Number(pairMatch[2]);
    if (lat >= -90 && lat <= 90 && lng >= -180 && lng <= 180) {
      return { lat, lng };
    }
  }
  return null;
}

function guessNameFromInput(text: string): string {
  const placeMatch = text.match(/\/place\/([^/@?#]+)/i);
  if (placeMatch?.[1]) {
    try {
      return decodeURIComponent(placeMatch[1].replace(/\+/g, " ")).trim();
    } catch {
      return placeMatch[1].replace(/\+/g, " ").trim();
    }
  }
  const withoutUrls = text.replace(/https?:\/\/\S+/g, "").trim();
  if (withoutUrls.length > 0) {
    const firstLine = withoutUrls.split(/[\n.!—–|]/)[0]?.trim() || "";
    const cleaned = firstLine
      .replace(/^["'•\-*#\s]+/, "")
      .replace(/^(check out|go to|visit|try|must visit|love|obsessed with)\s+/i, "")
      .trim();
    if (cleaned.length >= 2) {
      return cleaned.slice(0, 72);
    }
  }
  return "";
}

function inferCategory(lower: string): string {
  if (/coffee|espresso|matcha|tea|cafe|café|roast|kissaten|bakery|patisserie/.test(lower)) {
    return "Coffee & Tea";
  }
  if (/ramen|sushi|izakaya|yakitori|restaurant|bistro|udon|omakase|pizza|pizzeria|trattoria|deli|food|eat|dinner|lunch|taco|nata|brasserie|eatery/.test(lower)) {
    return "Dining";
  }
  if (/bar|cocktail|jazz|vinyl|wine|pub|night|speakeasy|club|brewery/.test(lower)) {
    return "Nightlife";
  }
  if (/museum|gallery|art|temple|shrine|book|library|theatre|theater/.test(lower)) {
    return "Culture & Art";
  }
  if (/architect|kengo kuma|tadao ando|pavilion|building|brutalist|cathedral|monument|bridge/.test(lower)) {
    return "Architecture";
  }
  if (/park|garden|river|forest|hill|nature|pond|beach|view|botanical/.test(lower)) {
    return "Nature & Parks";
  }
  if (/vintage|shop|boutique|craft|ceramic|market|store|record/.test(lower)) {
    return "Shopping & Craft";
  }
  return "Hidden Gem";
}

export function fallbackExtractPearl(
  text: string,
  contextCity?: string,
  enriched?: {
    name?: string;
    lat?: number;
    lng?: number;
    category?: string;
    neighborhood?: string;
    summary?: string;
    vibeTags?: string[];
    estimatedDurationMins?: number;
    websiteUrl?: string;
  }
) {
  const lower = text.toLowerCase();
  const combined = `${lower} ${(contextCity || "").toLowerCase()}`;

  // Only match curated seed shortcuts when there's no fresher verified enrichment with explicit coordinates
  if (!enriched?.lat) {
    const curatedMatch = findCuratedSpotMatch(text, contextCity);
    if (
      curatedMatch &&
      curatedMatch.lat !== undefined &&
      curatedMatch.lng !== undefined
    ) {
      return {
        name: curatedMatch.label,
        lat: curatedMatch.lat,
        lng: curatedMatch.lng,
        category: curatedMatch.category,
        neighborhood: curatedMatch.neighborhood,
        estimatedDurationMins: curatedMatch.estimatedDurationMins || 60,
        vibeTags: curatedMatch.vibeTags || ["Curated"],
        summary: curatedMatch.summary || curatedMatch.text,
        ...(curatedMatch.websiteUrl
          ? { websiteUrl: curatedMatch.websiteUrl }
          : {}),
      };
    }

    for (const spot of KNOWN_SPOTS) {
      if (spot.keywords.some((kw) => lower.includes(kw))) {
        return {
          name: spot.name,
          lat: spot.lat,
          lng: spot.lng,
          category: spot.category,
          neighborhood: spot.neighborhood,
          estimatedDurationMins: spot.estimatedDurationMins,
          vibeTags: spot.vibeTags,
          summary: spot.summary,
        };
      }
    }
  }

  const coords = extractCoordinatesFromText(text);
  const guessedName = guessNameFromInput(text);
  const name = (enriched?.name || guessedName || contextCity || "Pinned Place").trim();
  const category = enriched?.category || inferCategory(`${name} ${text}`.toLowerCase());

  const anchor =
    CITY_ANCHORS.find((c) => c.keywords.some((kw) => combined.includes(kw))) ||
    CITY_ANCHORS[0];
  const fallbackCityLabel = contextCity?.trim() || anchor.label;
  const neighborhood = (enriched?.neighborhood || fallbackCityLabel).trim();

  let hash = 0;
  for (let i = 0; i < name.length; i++) {
    hash = (hash * 31 + name.charCodeAt(i)) % 10000;
  }
  const latOffset = ((hash % 100) - 50) * 0.0008;
  const lngOffset = ((Math.floor(hash / 100) % 100) - 50) * 0.001;

  const noteText = text.replace(/https?:\/\/\S+/g, "").trim();
  const fallbackSummary =
    enriched?.summary && enriched.summary.trim().length >= 10
      ? enriched.summary.trim().slice(0, 380)
      : noteText.length >= 20 && noteText.toLowerCase() !== name.toLowerCase()
      ? noteText.slice(0, 260)
      : `${name} — ${category} in ${neighborhood}.`;

  return {
    name,
    lat:
      enriched?.lat ??
      (coords ? coords.lat : Number((anchor.lat + latOffset).toFixed(4))),
    lng:
      enriched?.lng ??
      (coords ? coords.lng : Number((anchor.lng + lngOffset).toFixed(4))),
    category,
    neighborhood,
    estimatedDurationMins:
      enriched?.estimatedDurationMins ?? (category === "Coffee & Tea" ? 45 : 75),
    vibeTags:
      enriched?.vibeTags && enriched.vibeTags.length > 0
        ? enriched.vibeTags
        : [category, neighborhood.split(",")[0]].filter(Boolean),
    summary: fallbackSummary,
    ...(enriched?.websiteUrl ? { websiteUrl: enriched.websiteUrl } : {}),
  };
}

function haversineKm(
  a: { lat: number; lng: number },
  b: { lat: number; lng: number }
): number {
  const toRad = (deg: number) => (deg * Math.PI) / 180;
  const R = 6371;
  const dLat = toRad(b.lat - a.lat);
  const dLng = toRad(b.lng - a.lng);
  const s =
    Math.sin(dLat / 2) ** 2 +
    Math.cos(toRad(a.lat)) * Math.cos(toRad(b.lat)) * Math.sin(dLng / 2) ** 2;
  return 2 * R * Math.asin(Math.sqrt(s));
}

function categoryOrderScore(category: string): number {
  const c = category.toLowerCase();
  if (c.includes("coffee") || c.includes("nature")) return 1;
  if (c.includes("architecture") || c.includes("culture") || c.includes("hidden")) return 2;
  if (c.includes("shopping")) return 3;
  if (c.includes("dining")) return 4;
  if (c.includes("nightlife")) return 5;
  return 3;
}

export function fallbackBuildItinerary(
  pearls: Pearl[],
  durationDays: number,
  pace: TripPace,
  focusTags: FocusTag[],
  brief?: FallbackBrief
): { tripTitle: string; days: ItineraryDay[] } {
  const effectiveDays = Math.min(durationDays, Math.max(1, pearls.length));
  const destHint = brief?.destination || brief?.name || "";
  const transitProfile = getDestinationTransitProfile(destHint, pearls);
  const primaryMode = transitProfile.recommendedMode;

  // Cluster by real transit/station corridor & travel time rather than raw polar angle
  const remaining = [...pearls];
  const sortedByGeo: Pearl[] = [];
  if (remaining.length > 0) {
    // Start nearest to hotel base if provided, otherwise westernmost / central anchor
    let startIdx = 0;
    if (brief?.hotel) {
      let bestHotelCost = Infinity;
      remaining.forEach((p, i) => {
        const leg = estimateLegTravel(brief.hotel!, p, primaryMode, destHint);
        if (leg.durationMins < bestHotelCost) {
          bestHotelCost = leg.durationMins;
          startIdx = i;
        }
      });
    } else {
      remaining.sort((a, b) => a.lng - b.lng);
      startIdx = 0;
    }

    sortedByGeo.push(remaining.splice(startIdx, 1)[0]);

    while (remaining.length > 0) {
      const current = sortedByGeo[sortedByGeo.length - 1];
      let bestIdx = 0;
      let bestScore = Infinity;

      for (let i = 0; i < remaining.length; i++) {
        const candidate = remaining[i];
        const leg = estimateLegTravel(current, candidate, primaryMode, destHint);
        // Strongly reward spots sharing the same neighborhood or direct subway corridor
        let score = leg.durationMins;
        if (
          current.neighborhood &&
          candidate.neighborhood &&
          current.neighborhood.toLowerCase() === candidate.neighborhood.toLowerCase()
        ) {
          score -= 5;
        }
        if (leg.sameCorridor) {
          score -= 4;
        }
        if (score < bestScore) {
          bestScore = score;
          bestIdx = i;
        }
      }

      sortedByGeo.push(remaining.splice(bestIdx, 1)[0]);
    }
  }

  const maxPerDay = pace === "Relaxed" ? 4 : pace === "Balanced" ? 6 : 10;
  const buckets: Pearl[][] = Array.from({ length: effectiveDays }, () => []);
  const chunkSize = Math.ceil(sortedByGeo.length / effectiveDays);

  sortedByGeo.forEach((pearl, idx) => {
    const dayIdx = Math.min(effectiveDays - 1, Math.floor(idx / chunkSize));
    if (buckets[dayIdx].length < maxPerDay) {
      buckets[dayIdx].push(pearl);
    } else {
      const lightest = buckets.reduce(
        (best, curr, i) => (curr.length < buckets[best].length ? i : best),
        0
      );
      buckets[lightest].push(pearl);
    }
  });

  // For Packed pace, top up each day to a full 7-8 stop AM-to-late-night arc using
  // nearby curated spots & neighborhood companions when the user has fewer saved pearls per day.
  const usedNames = new Set(pearls.map((p) => p.name.toLowerCase()));
  const destTextForPack = `${brief?.destination || ""} ${brief?.name || ""} ${pearls
    .map((p) => p.neighborhood)
    .join(" ")}`.toLowerCase();
  const cityPackKey: "tokyo" | "seoul" | "lisbon" | null =
    destTextForPack.includes("seoul") || destTextForPack.includes("seongsu")
      ? "seoul"
      : destTextForPack.includes("lisbon") || destTextForPack.includes("alfama")
      ? "lisbon"
      : destTextForPack.includes("tokyo") ||
        destTextForPack.includes("shibuya") ||
        destTextForPack.includes("aoyama")
      ? "tokyo"
      : null;

  const extraPool: Pearl[] = [];
  if (pace === "Packed" && cityPackKey) {
    const cityExtras = CITY_HIDDEN_PEARLS[cityPackKey] || [];
    cityExtras.forEach((hp, i) => {
      if (!usedNames.has(hp.name.toLowerCase())) {
        usedNames.add(hp.name.toLowerCase());
        extraPool.push({
          id: `packed-extra-${cityPackKey}-${i}`,
          name: hp.name,
          lat: hp.lat,
          lng: hp.lng,
          category: hp.category,
          neighborhood: hp.neighborhood,
          estimatedDurationMins: hp.estimatedDurationMins,
          vibeTags: hp.vibeTags,
          summary: hp.summary,
          sourceNote: "Added by PERLA to fill out a full AM-to-night Packed day",
          createdAt: new Date().toISOString(),
        });
      }
    });
  }

  const days: ItineraryDay[] = buckets
    .filter((b) => b.length > 0)
    .map((group, idx) => {
      const expanded = [...group];

      if (pace === "Packed" && expanded.length < 7) {
        const anchorLat =
          expanded.reduce((s, p) => s + p.lat, 0) / expanded.length;
        const anchorLng =
          expanded.reduce((s, p) => s + p.lng, 0) / expanded.length;
        const mainHood = expanded[0]?.neighborhood || brief?.destination || "City Center";

        // 1. Pull closest real city gems first
        while (expanded.length < 7 && extraPool.length > 0) {
          let bestIdx = 0;
          let bestDist = Infinity;
          for (let i = 0; i < extraPool.length; i++) {
            const d = haversineKm({ lat: anchorLat, lng: anchorLng }, extraPool[i]);
            if (d < bestDist) {
              bestDist = d;
              bestIdx = i;
            }
          }
          expanded.push(extraPool.splice(bestIdx, 1)[0]);
        }

        // 2. If still under 7 stops (e.g. non-catalog city), add neighborhood meal / dusk / nightcap blocks
        const fillers: Array<{
          suffix: string;
          category: string;
          dwell: number;
          vibeTags: string[];
        }> = [
          {
            suffix: "Local Lunch Counter & Side-Street Stroll",
            category: "Dining",
            dwell: 75,
            vibeTags: ["Midday Fuel", "Local Favorite"],
          },
          {
            suffix: "Afternoon Espresso & Indie Design Walk",
            category: "Shopping & Craft",
            dwell: 65,
            vibeTags: ["Slow Browse", "Backstreets"],
          },
          {
            suffix: "Golden-Hour Viewpoint & Aperitivo",
            category: "Hidden Gem",
            dwell: 60,
            vibeTags: ["Golden Hour", "Neighborhood Pulse"],
          },
          {
            suffix: "Late-Evening Dinner & Listening Bar Nightcap",
            category: "Nightlife",
            dwell: 105,
            vibeTags: ["Dinner", "Nightcap"],
          },
        ];

        for (let f = 0; f < fillers.length && expanded.length < 7; f++) {
          const item = fillers[f];
          expanded.push({
            id: `packed-fill-${idx}-${f}`,
            name: `${mainHood} ${item.suffix}`,
            lat: Number((anchorLat + (f - 1.5) * 0.0022).toFixed(4)),
            lng: Number((anchorLng + (f - 1.5) * 0.0025).toFixed(4)),
            category: item.category,
            neighborhood: mainHood,
            estimatedDurationMins: item.dwell,
            vibeTags: item.vibeTags,
            summary: `Curated full-day anchor around ${mainHood} to keep your Packed schedule flowing smoothly until late evening.`,
            sourceNote: "Packed full-day filler",
            createdAt: new Date().toISOString(),
          });
        }
      }

      const ordered = expanded.sort(
        (a, b) => categoryOrderScore(a.category) - categoryOrderScore(b.category)
      );

      const neighborhoods = Array.from(new Set(ordered.map((p) => p.neighborhood)));

      const stops = ordered.map((pearl, stopIdx) => {
        const dwell = Math.max(30, pearl.estimatedDurationMins || 60);
        const nearSt =
          primaryMode === "subway"
            ? findNearestStation(pearl.lat, pearl.lng, destHint)
            : null;

        let transitNote = nearSt
          ? `Start near ${nearSt.station.name} (${nearSt.walkMins} min walk).`
          : `Start fresh right in ${pearl.neighborhood || "this neighborhood"}.`;

        if (stopIdx === 0 && brief?.hotel) {
          const leg = estimateLegTravel(
            brief.hotel,
            pearl,
            primaryMode,
            destHint
          );
          transitNote = `${leg.summary} from your hotel (${brief.hotel.name})`;
        } else if (stopIdx > 0) {
          const prev = ordered[stopIdx - 1];
          const leg = estimateLegTravel(prev, pearl, primaryMode, destHint);
          transitNote = `${leg.summary} from ${prev.name}`;
        }

        const total = Math.max(1, ordered.length);
        const ratio = total === 1 ? 0 : stopIdx / (total - 1);
        const phase =
          stopIdx === 0 || ratio < 0.25
            ? "Morning"
            : ratio < 0.52
              ? "Midday"
              : ratio < 0.82
                ? "Afternoon"
                : "Evening";
        const catLow = pearl.category.toLowerCase();
        const highlight = catLow.includes("coffee") || catLow.includes("tea")
          ? phase === "Morning"
            ? "Morning coffee ritual"
            : phase === "Midday"
              ? "Midday espresso pause"
              : "Afternoon café linger"
          : catLow.includes("food") || catLow.includes("dining")
            ? phase === "Morning"
              ? "Morning pastry & bite"
              : phase === "Midday"
                ? "Midday lunch highlight"
                : "Evening dinner table"
            : catLow.includes("nature") || catLow.includes("park")
              ? phase === "Afternoon"
                ? "Golden hour stroll"
                : `${phase} garden stroll`
              : catLow.includes("culture") || catLow.includes("art")
                ? phase === "Morning"
                  ? "Quiet morning gallery"
                  : `${phase} exhibition`
                : catLow.includes("architecture")
                  ? `${phase} design walk`
                  : catLow.includes("shop") || catLow.includes("vintage")
                    ? phase === "Afternoon"
                      ? "Afternoon vintage hunt"
                      : `${phase} shop browse`
                    : catLow.includes("nightlife")
                      ? "Evening cocktail stop"
                      : phase === "Morning"
                        ? "Morning stroll"
                        : `${phase} highlight`;

        return {
          pearlId: pearl.id,
          name: pearl.name,
          lat: pearl.lat,
          lng: pearl.lng,
          neighborhood: pearl.neighborhood,
          category: pearl.category,
          timeBlock: highlight,
          dwellMins: dwell,
          transitNote,
          tip:
            pearl.vibeTags.length > 0
              ? `Lean into the ${pearl.vibeTags.slice(0, 2).join(" & ").toLowerCase()} energy.`
              : "Take an unhurried loop around the surrounding side streets.",
        };
      });

      const hotelNote = brief?.hotel
        ? ` Anchored around ${brief.hotel.name} for smooth morning starts & returns.`
        : "";

      return {
        dayNumber: idx + 1,
        title:
          neighborhoods.length === 1
            ? `${neighborhoods[0]} Deep Dive`
            : `${neighborhoods[0]} → ${neighborhoods[neighborhoods.length - 1]}`,
        areaFocus: neighborhoods.join(" · "),
        rationale: `Grouped ${ordered.length} Pearl${ordered.length > 1 ? "s" : ""} by ${transitProfile.modeLabel.toLowerCase()} reachability for a ${pace.toLowerCase()} flow${focusTags.length ? ` tuned to ${focusTags.slice(0, 2).join(" & ")}` : ""}.${hotelNote}`,
        stops,
      };
    });

  const baseName = brief?.name || brief?.destination || "Curated Pearl Trail";
  return {
    tripTitle: `${effectiveDays}-Day ${baseName}`,
    days,
  };
}

const CITY_HIDDEN_PEARLS: Record<string, Omit<HiddenPearl, "id">[]> = {
  tokyo: [
    {
      name: "Chatei Hatou",
      lat: 35.6611,
      lng: 139.7049,
      category: "Coffee & Tea",
      neighborhood: "Shibuya (East)",
      estimatedDurationMins: 55,
      vibeTags: ["Kissaten", "Hand-Drip", "Porcelain"],
      summary:
        "Timber-beamed 1989 kissaten where nel-drip coffee is poured into hand-selected antique cups beside chiffon cake.",
      whyYouWillLoveIt:
        "Echoes your taste for ritualized craft coffee and tactile wood-and-ceramic interiors away from crowded strips.",
    },
    {
      name: "Asakura Museum of Sculpture",
      lat: 35.7269,
      lng: 139.7689,
      category: "Architecture",
      neighborhood: "Yanaka",
      estimatedDurationMins: 70,
      vibeTags: ["Courtyard Pond", "Tatami", "Hidden Gem"],
      summary:
        "Sculptor Fumio Asakura's former studio and residence — remove your shoes to wander cantilevered tatami halls framing a koi courtyard.",
      whyYouWillLoveIt:
        "Pairs the architectural serenity of Nezu Museum with Yanaka's quiet old-Tokyo neighborhood fabric.",
    },
    {
      name: "Bar Martha",
      lat: 35.6462,
      lng: 139.7117,
      category: "Nightlife",
      neighborhood: "Ebisu",
      estimatedDurationMins: 75,
      vibeTags: ["Hi-Fi Vinyl", "Whisky", "Whisper-Quiet"],
      summary:
        "Audiophile listening bar bathed in warm amber light with vintage Tannoy speakers, 5,000 records, and single-malt pours.",
      whyYouWillLoveIt:
        "Matches your affinity for intimate late-night Ebisu craft bars and analog vinyl culture.",
    },
    {
      name: "Paddlers Coffee",
      lat: 35.6761,
      lng: 139.6793,
      category: "Coffee & Tea",
      neighborhood: "Nishihara",
      estimatedDurationMins: 50,
      vibeTags: ["Neighborhood Patio", "Cherry Tree", "Roastery"],
      summary:
        "Sun-dappled cedar cafe tucked on a residential lane serving Stumptown beans beneath a towering sakura tree.",
      whyYouWillLoveIt:
        "Captures the unhurried roastery spirit of Kiyosumi-Shirakawa in West Tokyo's quietest pocket.",
    },
    {
      name: "21_21 DESIGN SIGHT",
      lat: 35.6653,
      lng: 139.7305,
      category: "Architecture",
      neighborhood: "Roppongi",
      estimatedDurationMins: 85,
      vibeTags: ["Tadao Ando", "Folded Steel", "Design"],
      summary:
        "Tadao Ando's origami-like single-sheet steel pavilion sunken into a lawn, curated by Issey Miyake's foundation.",
      whyYouWillLoveIt:
        "Directly complements your appreciation for Japanese modern architecture and design monographs.",
    },
    {
      name: "Morioka Shoten",
      lat: 35.6736,
      lng: 139.7728,
      category: "Culture & Art",
      neighborhood: "Ginza (1-chome)",
      estimatedDurationMins: 35,
      vibeTags: ["Single-Book Shop", "1929 Building", "Editorial"],
      summary:
        "A tiny historic room that sells just one curated book per week alongside an exhibition inspired by its pages.",
      whyYouWillLoveIt:
        "An unforgettable micro-pilgrimage for lovers of Daikanyama T-Site's rare design books.",
    },
  ],
  seoul: [
    {
      name: "Kompakt Record Bar",
      lat: 37.5236,
      lng: 127.0372,
      category: "Nightlife",
      neighborhood: "Sinsa / Apgujeong",
      estimatedDurationMins: 80,
      vibeTags: ["Vinyl Bar", "Minimalist", "Hi-Fi"],
      summary:
        "Cult-favorite DJ-run cocktail & vinyl bar glowing in deep indigo light with immaculate sound design.",
      whyYouWillLoveIt:
        "Hits the exact same nocturnal hi-fi frequency as Euljiro's hidden listening rooms.",
    },
    {
      name: "Mesh Coffee",
      lat: 37.5471,
      lng: 127.0439,
      category: "Coffee & Tea",
      neighborhood: "Seongsu-dong",
      estimatedDurationMins: 40,
      vibeTags: ["Standing Espresso", "Indie Roast", "Local Cult"],
      summary:
        "Tiny counter-only roastery beloved by Seoul's baristas for razor-sharp filter flights and friendly banter.",
      whyYouWillLoveIt:
        "Zero-hype neighborhood counterpoint to Seongsu's mega-cafes, just steps from Seoul Forest.",
    },
    {
      name: "Storage Book & Film",
      lat: 37.5446,
      lng: 126.9866,
      category: "Culture & Art",
      neighborhood: "Haebangchon",
      estimatedDurationMins: 50,
      vibeTags: ["Indie Zines", "Film Photo", "Hillside"],
      summary:
        "Beloved hillside zine shop packed with independent Korean photography books, risograph prints, and 35mm cameras.",
      whyYouWillLoveIt:
        "Peak gritty-culture print energy tucked onto Namsan's steep creative lanes.",
    },
    {
      name: "Eulji Dabang",
      lat: 37.5668,
      lng: 126.9922,
      category: "Hidden Gem",
      neighborhood: "Euljiro",
      estimatedDurationMins: 45,
      vibeTags: ["1985 Retro", "Ssanghwa Tea", "Time Capsule"],
      summary:
        "Second-floor vintage tea room preserved untouched since 1985 — velvety red booths, herbal tonic tea, and analog buzz.",
      whyYouWillLoveIt:
        "The daytime soul of Hipjiro right above the exact print alleys on your map.",
    },
    {
      name: "Post Poetics",
      lat: 37.5356,
      lng: 127.0012,
      category: "Shopping & Craft",
      neighborhood: "Hannam-dong",
      estimatedDurationMins: 55,
      vibeTags: ["Art Books", "Curated", "Editorial"],
      summary:
        "Ultra-selective design & fashion monograph bookstore tucked inside a quiet Hannam townhouse.",
      whyYouWillLoveIt:
        "Pairs seamlessly with Leeum Museum for an iconic Hannam design afternoon.",
    },
  ],
  lisbon: [
    {
      name: "Comoba",
      lat: 38.7077,
      lng: -9.1466,
      category: "Coffee & Tea",
      neighborhood: "Cais do Sodré",
      estimatedDurationMins: 55,
      vibeTags: ["Matcha", "Industrial Chic", "Brunch"],
      summary:
        "High-ceilinged concrete corner cafe pouring oat flat whites and ceremonial matcha with sun streaming across tall windows.",
      whyYouWillLoveIt:
        "Matches your specialty coffee rhythm with effortless Cais do Sodré design energy.",
    },
    {
      name: "A Vida Portuguesa (Intendente)",
      lat: 38.7204,
      lng: -9.1355,
      category: "Shopping & Craft",
      neighborhood: "Intendente",
      estimatedDurationMins: 60,
      vibeTags: ["Heritage Craft", "Tiles", "Ceramics"],
      summary:
        "Housed in a historic azulejo tile factory, celebrating classic Portuguese soaps, ceramics, notebooks, and vintage packaging.",
      whyYouWillLoveIt:
        "Tactile print & ceramic craft heaven right below your Graça viewpoint.",
    },
    {
      name: "Senhor Uva",
      lat: 38.7131,
      lng: -9.1566,
      category: "Dining",
      neighborhood: "Estrela",
      estimatedDurationMins: 95,
      vibeTags: ["Natural Wine", "Seasonal Plates", "Candlelit"],
      summary:
        "Intimate vegetable-forward bistro pouring skin-contact Portuguese wines in a quiet tiled corner dining room.",
      whyYouWillLoveIt:
        "Natural next stop after aperitivo at Black Sheep just a few blocks away.",
    },
    {
      name: "Underdogs Gallery",
      lat: 38.7429,
      lng: -9.1032,
      category: "Culture & Art",
      neighborhood: "Marvila",
      estimatedDurationMins: 75,
      vibeTags: ["Street Art", "Warehouse", "Contemporary"],
      summary:
        "Lisbon's gritty riverside urban-art gallery showcasing bold murals, silkscreens, and underground cultural editions.",
      whyYouWillLoveIt:
        "Pure edgy warehouse art energy for fans of LX Factory looking further off the beaten path.",
    },
    {
      name: "Jardim do Torel",
      lat: 38.7186,
      lng: -9.1404,
      category: "Nature & Parks",
      neighborhood: "Santo António",
      estimatedDurationMins: 50,
      vibeTags: ["Secret Garden", "City View", "Slow"],
      summary:
        "Quiet 19th-century hilltop terrace garden tucked behind a funicular where locals read under palms overlooking Avenida.",
      whyYouWillLoveIt:
        "A serene, uncrowded sunset alternative to Lisbon's busiest miradouros.",
    },
  ],
};

export function fallbackRecommend(
  pearls: Pearl[],
  brief?: FallbackBrief
): {
  vibeProfile: TravelVibeProfile;
  hiddenPearls: HiddenPearl[];
} {
  const existingNames = new Set(pearls.map((p) => p.name.toLowerCase()));
  const destText = `${brief?.destination || ""} ${brief?.name || ""} ${pearls.map((p) => p.neighborhood).join(" ")}`.toLowerCase();

  let cityKey: "tokyo" | "seoul" | "lisbon" = "tokyo";
  if (destText.includes("seoul") || destText.includes("seongsu") || destText.includes("euljiro")) {
    cityKey = "seoul";
  } else if (destText.includes("lisbon") || destText.includes("alfama") || destText.includes("príncipe")) {
    cityKey = "lisbon";
  }

  const tagCounts = new Map<string, number>();
  for (const p of pearls) {
    tagCounts.set(p.category, (tagCounts.get(p.category) || 0) + 1);
    for (const tag of p.vibeTags) {
      tagCounts.set(tag, (tagCounts.get(tag) || 0) + 1);
    }
  }
  const topTags = Array.from(tagCounts.entries())
    .sort((a, b) => b[1] - a[1])
    .map(([t]) => t)
    .slice(0, 4);

  const neighborhoods = Array.from(new Set(pearls.map((p) => p.neighborhood)));
  const signatureNeighborhood = neighborhoods[0] || brief?.destination || "Local Pocket";

  const pool = CITY_HIDDEN_PEARLS[cityKey];
  // Naturally return matching along-the-way spots, prioritizing proximity to the hotel when set
  const filtered = pool
    .filter((item) => !existingNames.has(item.name.toLowerCase()))
    .map((item) => {
      const hotelDist = brief?.hotel ? haversineKm(brief.hotel, item) : Infinity;

      let nearest = pearls[0];
      let bestDist = Infinity;
      for (const p of pearls) {
        const d = haversineKm(p, item);
        if (d < bestDist) {
          bestDist = d;
          nearest = p;
        }
      }

      let detour = `Right along your ${item.neighborhood} stroll`;
      if (brief?.hotel && hotelDist <= Math.min(bestDist + 0.4, 2.2)) {
        detour =
          hotelDist < 1.2
            ? `~${Math.max(3, Math.round(hotelDist * 13))} min walk from your hotel (${brief.hotel.name})`
            : `Convenient to your hotel (${hotelDist.toFixed(1)} km from ${brief.hotel.name})`;
      } else if (nearest && bestDist < 1.3) {
        detour = `~${Math.max(3, Math.round(bestDist * 13))} min walk off ${nearest.name}`;
      } else if (nearest) {
        detour = `Easy stop along the way near ${nearest.neighborhood}`;
      }

      return {
        ...item,
        alongTheWayNote: detour,
        _sortDist: brief?.hotel ? Math.min(hotelDist, bestDist) : bestDist,
      };
    })
    .sort((a, b) => a._sortDist - b._sortDist)
    .map(({ _sortDist: _ignored, ...rest }) => rest);

  const headlineMap = {
    tokyo: "Slow-drip ritualist, modern architecture & neon alley drifter",
    seoul: "Brutalist cafe hopper, indie zine hunter & midnight vinyl head",
    lisbon: "Golden-hour miradouro dreamer, natural wine & tile wanderer",
  };

  return {
    vibeProfile: {
      headline: headlineMap[cityKey],
      description:
        brief?.instructions
          ? `Tuned to your brief — gravitating toward tactile indie spaces, off-beat neighborhood culture, and high-craft spots with real character.`
          : "You gravitate toward high-craft spaces, bold design, and intimate backstreet haunts with patina and soul over tourist checklists.",
      topTasteTags:
        topTags.length >= 3
          ? topTags
          : ["Craft Coffee", "Design Culture", "Indie Alleys", "Late Night"],
      signatureNeighborhood,
    },
    hiddenPearls: filtered.map((item, idx) => ({
      ...item,
      id: `hidden-demo-${Date.now()}-${idx}`,
    })),
  };
}

const CITY_TIMELY_EVENTS: Record<string, Omit<TimelyEvent, "id" | "dateWindow">[]> = {
  tokyo: [
    {
      title: "Contemporary Japanese Craft & Architecture Showcase",
      venue: "21_21 DESIGN SIGHT",
      neighborhood: "Roppongi / Midtown",
      category: "Special Exhibition",
      lat: 35.6653,
      lng: 139.7305,
      summary:
        "Rotating seasonal design exhibition inside Tadao Ando's folded-steel pavilion exploring tactile paper, timber, and everyday objects.",
      whyTimely:
        "Timed to your trip window — short walk from Aoyama & Omotesando with rotating limited-run monographs.",
    },
    {
      title: "Aoyama Farmers & Vintage Craft Market",
      venue: "UNU Courtyard",
      neighborhood: "Omotesando / Aoyama",
      category: "Pop-Up & Market",
      lat: 35.6612,
      lng: 139.7081,
      summary:
        "Open-air weekend gathering of independent ceramicists, specialty coffee roasters, vintage Tokyo apparel, and seasonal fruit stands.",
      whyTimely:
        "Only runs on weekends — sits right along the stroll between Koffee Mameya and Nezu Museum.",
    },
    {
      title: "Seasonal Iris & Tea Pavilion Viewing",
      venue: "Nezu Museum Garden",
      neighborhood: "Minami-Aoyama",
      category: "Special Exhibition",
      lat: 35.6622,
      lng: 139.717,
      summary:
        "Special gallery rotation pairing national-treasure folding screens with open access to the mossy garden's seasonal bloom paths.",
      whyTimely:
        "Limited seasonal gallery viewing window — pair it directly with your Aoyama afternoon.",
    },
    {
      title: "Oedo Antique & Vintage Curio Market",
      venue: "Tokyo International Forum Plaza",
      neighborhood: "Yurakucho",
      category: "Pop-Up & Market",
      lat: 35.6769,
      lng: 139.7636,
      summary:
        "Japan's largest open-air antique market with 250+ stalls of vintage indigo textiles, Showa ceramics, cameras, and brassware.",
      whyTimely:
        "Held on select Sundays — ideal for vintage hunting before heading east toward Kiyosumi-Shirakawa.",
    },
  ],
  seoul: [
    {
      title: "Seongsu Pop-Up Design & Fragrance Week",
      venue: "Yeonmujang-gil Creative Warehouses",
      neighborhood: "Seongsu-dong",
      category: "Pop-Up & Market",
      lat: 37.5431,
      lng: 127.0558,
      summary:
        "Rotating architectural pop-ups by indie Korean scent houses, eyewear studios, and sculptural bakery collabs along Yeonmujang-gil.",
      whyTimely:
        "Installations rotate every 2–3 weeks — catch them right next to LCDC Seoul and Seoul Forest.",
    },
    {
      title: "Contemporary Media & Ceramic Dialogues",
      venue: "Leeum Museum of Art (M2 Gallery)",
      neighborhood: "Hannam-dong",
      category: "Special Exhibition",
      lat: 37.5384,
      lng: 126.9992,
      summary:
        "Special seasonal exhibition juxtaposing Korean contemporary installation art with moon-jar ceramics inside Jean Nouvel's gallery.",
      whyTimely:
        "Timed-entry special exhibition during your stay — book a morning slot before wandering Hannam.",
    },
    {
      title: "Euljiro Night Print & Vinyl Listening Session",
      venue: "Euljiro 3-ga Courtyard Loft",
      neighborhood: "Euljiro",
      category: "Live & Night",
      lat: 37.5656,
      lng: 126.9912,
      summary:
        "Weekend risograph zine mini-fair that transitions into an analog city-pop & jazz vinyl listening night after dusk.",
      whyTimely:
        "Evening weekend pop-up nestled right inside Hipjiro's hidden bar alleys.",
    },
  ],
  lisbon: [
    {
      title: "Feira da Ladra Vintage & Azulejo Market",
      venue: "Campo de Santa Clara",
      neighborhood: "Alfama",
      category: "Pop-Up & Market",
      lat: 38.7155,
      lng: -9.1256,
      summary:
        "Lisbon's storied hilltop flea market overflowing with reclaimed antique tiles, linen, vinyl, and hand-painted ceramics.",
      whyTimely:
        "Runs Tuesdays & Saturdays only — a scenic 10-min stroll down from Miradouro da Senhora do Monte.",
    },
    {
      title: "New Architecture & Coastal Light Exhibition",
      venue: "MAAT — Museum of Art, Architecture and Technology",
      neighborhood: "Belém / Alcântara",
      category: "Special Exhibition",
      lat: 38.6959,
      lng: -9.1944,
      summary:
        "Seasonal large-scale spatial installation inside the undulating white-tile riverfront museum overlooking the Tagus.",
      whyTimely:
        "Special exhibition on view during your dates — pairs seamlessly with LX Factory just down the riverfront.",
    },
    {
      title: "Príncipe Real Artisans & Botanical Saturday",
      venue: "Jardim do Príncipe Real",
      neighborhood: "Príncipe Real",
      category: "Festival",
      lat: 38.7161,
      lng: -9.1486,
      summary:
        "Shaded beneath the giant century-old cedar umbrella tree, featuring organic produce, natural wines, and local ceramicists.",
      whyTimely:
        "Weekend neighborhood market steps from Fabrica Coffee and Black Sheep Wine.",
    },
  ],
  cdmx: [
    {
      title: "Museo Tamayo Contemporary Retrospective",
      venue: "Museo Tamayo",
      neighborhood: "Chapultepec / Condesa",
      category: "Special Exhibition",
      lat: 19.4257,
      lng: -99.1818,
      summary:
        "Rotating international contemporary sculpture and sound-art exhibition inside Teodoro González de León's brutalist concrete gem.",
      whyTimely:
        "Current seasonal retrospective — a breezy walk from Condesa's leafy coffee avenues.",
    },
    {
      title: "Bazar Fusión Indie Design & Mezcal Pop-Up",
      venue: "Casa Fusión",
      neighborhood: "Juárez",
      category: "Pop-Up & Market",
      lat: 19.4265,
      lng: -99.1604,
      summary:
        "Courtyard showcase of Mexican ceramicists, independent jewelry makers, artisanal mezcal tastings, and street-food pop-ups.",
      whyTimely:
        "Weekend courtyard market sitting right between Roma Norte and Juárez.",
    },
    {
      title: "Kurimanzutto & Roma Norte Gallery Walk",
      venue: "San Miguel Chapultepec & Roma Norte",
      neighborhood: "Roma Norte",
      category: "Special Exhibition",
      lat: 19.4139,
      lng: -99.1856,
      summary:
        "Opening-season contemporary exhibitions across Mexico City's iconic timber-truss warehouse gallery and nearby indie art spaces.",
      whyTimely:
        "Fresh seasonal shows open right during your trip window.",
    },
  ],
};

export function fallbackResearchTimelyEvents(
  pearls: Pearl[],
  brief?: FallbackBrief
): { dateSummary: string; events: TimelyEvent[] } {
  const dest = brief?.destination || "Tokyo, Japan";
  const dateLabel = formatDateRange(
    brief?.startDate || "",
    brief?.endDate || "",
    brief?.dateMode,
    brief?.flexibleDays,
    brief?.flexibleWindow
  );

  const lower = `${dest} ${brief?.name || ""} ${pearls.map((p) => p.neighborhood).join(" ")}`.toLowerCase();
  let key: keyof typeof CITY_TIMELY_EVENTS | null = null;
  if (lower.includes("tokyo") || lower.includes("japan")) key = "tokyo";
  else if (lower.includes("seoul") || lower.includes("korea")) key = "seoul";
  else if (lower.includes("lisbon") || lower.includes("portugal")) key = "lisbon";
  else if (lower.includes("mexico") || lower.includes("cdmx")) key = "cdmx";

  if (key) {
    return {
      dateSummary: `${dateLabel} · ${dest}`,
      events: CITY_TIMELY_EVENTS[key].map((ev, idx) => ({
        ...ev,
        id: `event-demo-${Date.now()}-${idx}`,
        dateWindow: dateLabel,
      })),
    };
  }

  const baseLat = pearls[0]?.lat ?? 35.6762;
  const baseLng = pearls[0]?.lng ?? 139.725;
  const area = pearls[0]?.neighborhood || dest;

  return {
    dateSummary: `${dateLabel} · ${dest}`,
    events: [
      {
        id: `event-demo-${Date.now()}-0`,
        title: `${dest.split(",")[0]} Seasonal Design & Art Exhibition`,
        venue: `Contemporary Arts Pavilion`,
        neighborhood: area,
        category: "Special Exhibition",
        dateWindow: dateLabel,
        lat: Number((baseLat + 0.004).toFixed(4)),
        lng: Number((baseLng + 0.005).toFixed(4)),
        summary: `Curated seasonal exhibition celebrating local craft, visual culture, and architectural design in ${dest}.`,
        whyTimely: `Scheduled within your ${dateLabel} window and close to your saved areas.`,
      },
      {
        id: `event-demo-${Date.now()}-1`,
        title: `Weekend Makers, Vinyl & Vintage Market`,
        neighborhood: area,
        venue: `Central Cultural Courtyard`,
        category: "Pop-Up & Market",
        dateWindow: dateLabel,
        lat: Number((baseLat - 0.003).toFixed(4)),
        lng: Number((baseLng + 0.004).toFixed(4)),
        summary: `Open-air neighborhood pop-up featuring small-batch roasters, independent printmakers, and curated vintage finds.`,
        whyTimely: `Timed for weekend mornings during your stay — an easy add-on along your walk.`,
      },
    ],
  };
}

const KNOWN_HOTELS: { keywords: string[]; hotel: HotelStay }[] = [
  {
    keywords: ["trunk(hotel)", "trunk hotel"],
    hotel: {
      name: "TRUNK(HOTEL) CAT STREET",
      neighborhood: "Shibuya / Jingumae",
      address: "5-31 Jingumae, Shibuya-ku, Tokyo",
      lat: 35.6634,
      lng: 139.7037,
      notes: "Steps from Cat Street, Omotesando & Meiji-jingumae.",
    },
  },
  {
    keywords: ["hoshinoya tokyo", "hoshinoya"],
    hotel: {
      name: "HOSHINOYA Tokyo",
      neighborhood: "Otemachi",
      address: "1-9-1 Otemachi, Chiyoda-ku, Tokyo",
      lat: 35.6881,
      lng: 139.7647,
      notes: "Modern ryokan tower right near Tokyo Station & Marunouchi.",
    },
  },
  {
    keywords: ["aoyama grand"],
    hotel: {
      name: "The Aoyama Grand Hotel",
      neighborhood: "Gaienmae / Aoyama",
      address: "2-14-4 Kita-Aoyama, Minato-ku, Tokyo",
      lat: 35.6703,
      lng: 139.7176,
      notes: "Prime Ginza Line base beside Omotesando & Nezu Museum.",
    },
  },
  {
    keywords: ["ryse"],
    hotel: {
      name: "RYSE, Autograph Collection",
      neighborhood: "Hongdae, Seoul",
      lat: 37.5546,
      lng: 126.9219,
      notes: "Design-forward base on Line 2 connecting easily to Seongsu & Euljiro.",
    },
  },
  {
    keywords: ["almalusa"],
    hotel: {
      name: "AlmaLusa Baixa / Chiado",
      neighborhood: "Baixa / Chiado, Lisbon",
      lat: 38.7082,
      lng: -9.1394,
      notes: "Boutique townhouse steps from Príncipe Real & riverfront trams.",
    },
  },
];

export function fallbackExtractHotel(
  input: string,
  destination?: string
): HotelStay {
  const lower = input.toLowerCase();
  for (const item of KNOWN_HOTELS) {
    if (item.keywords.some((kw) => lower.includes(kw))) {
      return item.hotel;
    }
  }
  const extracted = fallbackExtractPearl(input, destination);
  return {
    name: extracted.name,
    neighborhood: extracted.neighborhood,
    lat: extracted.lat,
    lng: extracted.lng,
    notes: "Pinned as your trip home base.",
  };
}

export function fallbackTravelAgent(
  message: string,
  pearls: Pearl[],
  brief?: FallbackBrief
) {
  const lower = message.toLowerCase();
  const dest = brief?.destination || "Tokyo, Japan";

  // 1. Hotel detection
  if (
    /\b(hotel|staying at|stay at|airbnb|hostel|ryokan|check[- ]?in|home base)\b/.test(
      lower
    ) &&
    !lower.includes("near my hotel") &&
    !lower.includes("close to my hotel") &&
    !lower.includes("around my hotel")
  ) {
    const cleaned = message
      .replace(/^(my hotel is|i'?m staying at|staying at|set hotel to|hotel:)\s*/i, "")
      .trim();
    const hotel = fallbackExtractHotel(cleaned || message, dest);
    return {
      reply: `Got it! I pinned **${hotel.name}** (${hotel.neighborhood || dest}) as your home base. I'll now prioritize spots that are an easy walk or quick hop from your hotel.`,
      intent: "set_hotel" as const,
      suggestedPearls: [],
      detectedHotel: hotel,
    };
  }

  // 2. Smart paste (URL or explicit "add / shuck / save")
  const hasUrl = /https?:\/\/\S+/.test(message);
  const wantsAdd = /^(add|save|pin|shuck)\b/i.test(message.trim()) || hasUrl;
  if (wantsAdd) {
    const extracted = fallbackExtractPearl(
      message.replace(/^(add|save|pin|shuck)\s+/i, ""),
      dest
    );
    return {
      reply: `Saved **${extracted.name}** in ${extracted.neighborhood} (${extracted.category}) and pinned it straight onto your map!`,
      intent: "add_spots" as const,
      suggestedPearls: [extracted],
      detectedHotel: null,
    };
  }

  // 3. Hotel-nearby or spot recommendations
  if (
    /near my hotel|close to|around my hotel|recommend|suggest|coffee|vintage|rainy|dinner|breakfast|bar|spot/.test(
      lower
    )
  ) {
    const rec = fallbackRecommend(pearls, brief);
    const picks = rec.hiddenPearls.slice(0, 3).map((h) => ({
      name: h.name,
      lat: h.lat,
      lng: h.lng,
      category: h.category,
      neighborhood: h.neighborhood,
      estimatedDurationMins: h.estimatedDurationMins,
      vibeTags: h.vibeTags,
      summary: h.summary,
    }));

    const hotelPrefix = brief?.hotel
      ? `Based on your hotel (**${brief.hotel.name}**) and your saved vibe, here are ${picks.length} super convenient spots nearby:`
      : `Here are ${picks.length} spots that fit your ${dest} journal vibe (tip: add your hotel base so I can rank everything by walking distance!):`;

    return {
      reply: hotelPrefix,
      intent: "recommend" as const,
      suggestedPearls: picks,
      detectedHotel: null,
    };
  }

  // 4. Transit or general concierge question
  if (/transit|train|subway|metro|pass|suica|walk|getting around/.test(lower)) {
    const neighborhoods = Array.from(new Set(pearls.map((p) => p.neighborhood)))
      .slice(0, 4)
      .join(", ");
    return {
      reply: `For ${dest}${neighborhoods ? ` (${neighborhoods})` : ""}, load a digital IC card (Suica/PASMO in Apple Wallet for Tokyo, T-money for Seoul, Navegante for Lisbon) and group nearby neighborhoods on the same day. ${brief?.hotel ? `Starting from **${brief.hotel.name}** keeps most hops under 20 minutes.` : "Add your hotel base and I'll tailor each morning's first hop for you!"}`,
      intent: "answer" as const,
      suggestedPearls: [],
      detectedHotel: null,
    };
  }

  return {
    reply: `I'm **perla assistant** for **${brief?.name || dest}**! Paste any Google Maps link or IG caption to pin it right onto the map, tell me your hotel (e.g. *"Staying at Park Hyatt Tokyo"*), or ask for spots near your hotel, rainy-day backups, or transit tips.`,
    intent: "answer" as const,
    suggestedPearls: [],
    detectedHotel: null,
  };
}

export function fallbackPearlInsights(
  pearl: Pearl,
  existingPearls: Pearl[],
  brief?: FallbackBrief
) {
  const cat = pearl.category.toLowerCase();
  const hood = pearl.neighborhood || brief?.destination || "the neighborhood";

  let bestMoment = `Late morning or golden hour in ${hood}`;
  let insiderTips: string[] = [
    `Pair ${pearl.name} with a slow 15-minute wander through the side streets of ${hood}.`,
    `Check opening days right before heading over — smaller independent spots often close one weekday.`,
    `Save a quick note below for anything you want to order, see, or book ahead.`,
  ];

  if (cat.includes("coffee") || cat.includes("tea")) {
    bestMoment = `Early weekday morning right after opening for the calmest counter seat`;
    insiderTips = [
      `Ask the barista about seasonal single-origin pour-overs or house specialties not highlighted on the main board.`,
      `Weekday mornings before 11am are noticeably quieter than weekend afternoons in ${hood}.`,
      `Ideal anchor to start a walking loop — budget ~${pearl.estimatedDurationMins} minutes to linger.`,
    ];
  } else if (cat.includes("dining") || cat.includes("food")) {
    bestMoment = `Early seating right at opening or a relaxed late lunch to skip the peak queue`;
    insiderTips = [
      `Check whether reservations open 1–2 weeks in advance, or arrive 15 minutes before doors open for walk-in counter seats.`,
      `Keep cash or a tap-enabled transit card handy — some neighborhood counters are still cash-preferred.`,
      `Leave a little room for dessert or an espresso walk around ${hood} right after.`,
    ];
  } else if (cat.includes("nightlife")) {
    bestMoment = `Early evening (6–8pm) for an intimate seat, or after 10pm for peak late-night energy`;
    insiderTips = [
      `Small craft bars in ${hood} often have limited seats — groups of 2–3 are easiest to seat without a wait.`,
      `Ask the bartender for a house seasonal cocktail or local spirit pairing.`,
      `Pin your hotel base so you can check the late-night walk or last train home.`,
    ];
  } else if (
    cat.includes("architecture") ||
    cat.includes("culture") ||
    cat.includes("art")
  ) {
    bestMoment = `Morning natural light right after opening for quiet galleries and clean photos`;
    insiderTips = [
      `Look up timed-entry tickets or rotating special exhibitions a few days ahead of your visit.`,
      `Set aside ~${pearl.estimatedDurationMins} minutes so you aren't rushing through the courtyard or bookshop.`,
      `Late afternoon light creates dramatic shadows for exterior architecture shots in ${hood}.`,
    ];
  } else if (cat.includes("nature") || cat.includes("park")) {
    bestMoment = `Crisp morning air or the final hour before sunset`;
    insiderTips = [
      `Grab a takeaway coffee or pastry nearby in ${hood} before strolling in.`,
      `Side paths away from the main entrance usually offer the calmest benches and viewpoints.`,
      `Check seasonal foliage or garden hours — some historic gardens close their gates 30 minutes before dusk.`,
    ];
  } else if (cat.includes("shopping") || cat.includes("craft")) {
    bestMoment = `Early afternoon (1–4pm) when independent studios and galleries are all open`;
    insiderTips = [
      `Many indie ateliers and bookshops in ${hood} open around noon rather than early morning.`,
      `Ask about local makers, limited editions, or tax-free shopping if you're picking up keepsakes.`,
      `Bring a foldable tote — browsing side alleys near ${pearl.name} almost always turns up extra finds.`,
    ];
  }

  const allExisting = [
    pearl,
    ...existingPearls.filter((p) => p.id !== pearl.id),
  ];
  const rec = fallbackRecommend(allExisting, brief);

  const ranked = rec.hiddenPearls
    .filter((h) => h.name.toLowerCase() !== pearl.name.toLowerCase())
    .map((h) => {
      const km = haversineKm(
        { lat: pearl.lat, lng: pearl.lng },
        { lat: h.lat, lng: h.lng }
      );
      const distanceNote =
        km < 1.3
          ? `~${Math.max(2, Math.round(km * 13))} min walk`
          : `~${Math.max(8, Math.round(km * 4 + 6))} min (${km.toFixed(1)} km)`;
      return {
        km,
        item: {
          id: `nearby-${h.id}`,
          name: h.name,
          lat: h.lat,
          lng: h.lng,
          category: h.category,
          neighborhood: h.neighborhood,
          estimatedDurationMins: h.estimatedDurationMins,
          vibeTags: h.vibeTags,
          summary: h.summary,
          whyPairWithThis: h.whyYouWillLoveIt,
          distanceNote,
        },
      };
    })
    .sort((a, b) => a.km - b.km)
    .slice(0, 3)
    .map((x) => x.item);

  return {
    bestMoment,
    insiderTips,
    nearbyRecommendations: ranked,
  };
}

