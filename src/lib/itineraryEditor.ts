import {
  FocusTag,
  HotelStay,
  ItineraryDay,
  ItineraryPlan,
  ItineraryStop,
  Pearl,
  ProjectBrief,
  TimelyEvent,
  TripPace,
} from "@/types/perla";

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

const CLOCK_RANGE_RE = /^\s*\d{1,2}:\d{2}(\s*[–—-]\s*\d{1,2}:\d{2})?\s*$/;

const AUTO_HIGHLIGHT_PATTERNS = new Set([
  "Morning coffee ritual",
  "Midday espresso pause",
  "Afternoon café linger",
  "Evening tea & sweets",
  "Morning pastry & bite",
  "Midday lunch highlight",
  "Afternoon treat stop",
  "Evening dinner table",
  "Morning garden stroll",
  "Midday park wander",
  "Golden hour stroll",
  "Twilight walk",
  "Quiet morning gallery",
  "Midday culture stop",
  "Afternoon exhibition",
  "Evening art & culture",
  "Morning design walk",
  "Midday architecture stop",
  "Afternoon light & design",
  "Illuminated evening walk",
  "Morning shop browse",
  "Midday boutique crawl",
  "Afternoon vintage hunt",
  "Evening street browse",
  "Pre-dinner aperitif",
  "Evening cocktail stop",
  "Late-night nightcap",
  "Morning stroll",
  "Midday discovery",
  "Afternoon wander",
  "Evening highlight",
]);

export function isClockTimeLabel(label?: string | null): boolean {
  if (!label) return true;
  return CLOCK_RANGE_RE.test(label.trim());
}

/**
 * Generates an organic moment / highlight label (e.g. "Morning garden stroll",
 * "Afternoon exhibition", "Evening dinner table") from stop position & category.
 */
export function buildStopHighlightLabel(
  stop: Pick<ItineraryStop, "category" | "name" | "timeBlock">,
  idx: number,
  totalStops: number,
  options?: { preserveCustom?: boolean }
): string {
  const existing = stop.timeBlock?.trim() || "";
  if (
    options?.preserveCustom &&
    existing &&
    !isClockTimeLabel(existing) &&
    !AUTO_HIGHLIGHT_PATTERNS.has(existing)
  ) {
    return existing;
  }

  const total = Math.max(1, totalStops);
  const ratio = total === 1 ? 0 : idx / (total - 1);
  const phase: "morning" | "midday" | "afternoon" | "evening" =
    idx === 0 || ratio < 0.25
      ? "morning"
      : ratio < 0.52
        ? "midday"
        : ratio < 0.82
          ? "afternoon"
          : "evening";

  const cat = `${stop.category || ""} ${stop.name || ""}`.toLowerCase();

  if (cat.includes("nightlife") || cat.includes("bar") || cat.includes("izakaya") || cat.includes("jazz")) {
    return phase === "morning" || phase === "midday"
      ? "Pre-dinner aperitif"
      : phase === "afternoon"
        ? "Evening cocktail stop"
        : "Late-night nightcap";
  }

  if (cat.includes("coffee") || cat.includes("tea") || cat.includes("café") || cat.includes("cafe") || cat.includes("bakery")) {
    if (phase === "morning") return "Morning coffee ritual";
    if (phase === "midday") return "Midday espresso pause";
    if (phase === "afternoon") return "Afternoon café linger";
    return "Evening tea & sweets";
  }

  if (cat.includes("food") || cat.includes("dining") || cat.includes("ramen") || cat.includes("sushi") || cat.includes("restaurant")) {
    if (phase === "morning") return "Morning pastry & bite";
    if (phase === "midday") return "Midday lunch highlight";
    if (phase === "afternoon") return "Afternoon treat stop";
    return "Evening dinner table";
  }

  if (cat.includes("nature") || cat.includes("park") || cat.includes("garden") || cat.includes("shrine") || cat.includes("view")) {
    if (phase === "morning") return "Morning garden stroll";
    if (phase === "midday") return "Midday park wander";
    if (phase === "afternoon") return "Golden hour stroll";
    return "Twilight walk";
  }

  if (cat.includes("architecture") || cat.includes("design")) {
    if (phase === "morning") return "Morning design walk";
    if (phase === "midday") return "Midday architecture stop";
    if (phase === "afternoon") return "Afternoon light & design";
    return "Illuminated evening walk";
  }

  if (cat.includes("culture") || cat.includes("art") || cat.includes("museum") || cat.includes("gallery") || cat.includes("exhibition") || cat.includes("book")) {
    if (phase === "morning") return "Quiet morning gallery";
    if (phase === "midday") return "Midday culture stop";
    if (phase === "afternoon") return "Afternoon exhibition";
    return "Evening art & culture";
  }

  if (cat.includes("shop") || cat.includes("vintage") || cat.includes("boutique") || cat.includes("market")) {
    if (phase === "morning") return "Morning shop browse";
    if (phase === "midday") return "Midday boutique crawl";
    if (phase === "afternoon") return "Afternoon vintage hunt";
    return "Evening street browse";
  }

  if (phase === "morning") return "Morning stroll";
  if (phase === "midday") return "Midday discovery";
  if (phase === "afternoon") return "Afternoon wander";
  return "Evening highlight";
}

/**
 * Ensures any legacy static clock time ("09:30 – 10:30") renders as a warm
 * organic highlight label instead.
 */
export function formatStopHighlight(
  stop: Pick<ItineraryStop, "category" | "name" | "timeBlock">,
  idx: number,
  totalStops: number
): string {
  const existing = stop.timeBlock?.trim();
  if (existing && !isClockTimeLabel(existing)) {
    return existing;
  }
  return buildStopHighlightLabel(stop, idx, totalStops);
}

/**
 * Recalculates dynamic moment highlights, areaFocus, and walking/transit notes for a day
 * after any manual drag-reorder, cross-day move, pearl/event drop, or stop deletion.
 */
export function recalculateDay(
  day: ItineraryDay,
  _pace: TripPace,
  hotel?: HotelStay | null
): ItineraryDay {
  const totalStops = day.stops.length;

  const recalculatedStops: ItineraryStop[] = day.stops.map((stop, idx) => {
    let transitNote = "Start fresh right in this neighborhood.";
    if (idx === 0 && hotel) {
      const dist = haversineKm(hotel, stop);
      transitNote =
        dist < 1.2
          ? `~${Math.max(4, Math.round(dist * 13))} min walk from your hotel (${hotel.name})`
          : `~${Math.max(10, Math.round(dist * 4 + 6))} min from ${hotel.name} (${dist.toFixed(1)} km)`;
    } else if (idx > 0) {
      const prev = day.stops[idx - 1];
      const dist = haversineKm(prev, stop);
      transitNote =
        dist < 1.2
          ? `~${Math.max(4, Math.round(dist * 13))} min walk from ${prev.neighborhood}`
          : `~${Math.max(10, Math.round(dist * 4 + 6))} min transit (${dist.toFixed(1)} km)`;
    }

    return {
      ...stop,
      timeBlock: buildStopHighlightLabel(stop, idx, totalStops, {
        preserveCustom: true,
      }),
      transitNote,
    };
  });

  const neighborhoods = Array.from(
    new Set(recalculatedStops.map((s) => s.neighborhood).filter(Boolean))
  );

  return {
    ...day,
    areaFocus:
      neighborhoods.length > 0 ? neighborhoods.join(" · ") : "Open Day — Drop Pearls Here",
    stops: recalculatedStops,
  };
}

/**
 * Dynamically updates every day's morning hop & transit notes whenever the Hotel Base changes.
 */
export function reanchorItineraryWithHotel(
  plan: ItineraryPlan,
  hotel?: HotelStay | null
): ItineraryPlan {
  return {
    ...plan,
    days: plan.days.map((day) => recalculateDay(day, plan.pace, hotel)),
  };
}

export function pearlToItineraryStop(pearl: Pearl): ItineraryStop {
  return {
    pearlId: pearl.id,
    name: pearl.name,
    lat: pearl.lat,
    lng: pearl.lng,
    neighborhood: pearl.neighborhood,
    category: pearl.category,
    timeBlock: buildStopHighlightLabel(
      { category: pearl.category, name: pearl.name, timeBlock: "" },
      0,
      1
    ),
    dwellMins: Math.max(20, pearl.estimatedDurationMins || 60),
    transitNote: "Added manually to your route.",
    tip:
      pearl.summary ||
      (pearl.vibeTags.length
        ? `Enjoy the ${pearl.vibeTags.slice(0, 2).join(" & ").toLowerCase()} vibe.`
        : "Take your time wandering the nearby streets."),
  };
}

export function timelyEventToItineraryStop(event: TimelyEvent): ItineraryStop {
  const highlightLabel = event.category
    ? `Timely · ${event.category}`
    : "Timely Exhibition";
  const tipParts = [
    event.dateWindow ? `${event.dateWindow}.` : "",
    event.whyTimely || event.summary || "",
  ].filter(Boolean);

  return {
    pearlId: `event-${event.id}`,
    name: event.title,
    lat: event.lat,
    lng: event.lng,
    neighborhood: event.neighborhood || event.venue,
    category: event.category || "Exhibition",
    timeBlock: highlightLabel,
    dwellMins: 90,
    transitNote: event.venue ? `Held at ${event.venue}.` : "Added from Timely Events.",
    tip: tipParts.join(" ") || "Limited-time event during your trip window.",
  };
}

export function addTimelyEventToItineraryDay(
  plan: ItineraryPlan,
  event: TimelyEvent,
  targetDayNum: number,
  insertIdx?: number,
  hotel?: HotelStay | null
): ItineraryPlan {
  const newStop = timelyEventToItineraryStop(event);

  const nextDays = plan.days.map((d) => {
    if (d.dayNumber !== targetDayNum) return d;
    const stops = [...d.stops];
    const pos =
      typeof insertIdx === "number"
        ? Math.max(0, Math.min(stops.length, insertIdx))
        : stops.length;
    stops.splice(pos, 0, newStop);
    return recalculateDay({ ...d, stops }, plan.pace, hotel);
  });

  return {
    ...plan,
    days: nextDays,
    generatedAt: new Date().toISOString(),
  };
}

export function moveStopInItinerary(
  plan: ItineraryPlan,
  fromDayNum: number,
  fromIdx: number,
  toDayNum: number,
  toIdx: number,
  hotel?: HotelStay | null
): ItineraryPlan {
  if (fromDayNum === toDayNum && (fromIdx === toIdx || fromIdx + 1 === toIdx)) {
    return plan;
  }

  const nextDays = plan.days.map((d) => ({ ...d, stops: [...d.stops] }));
  const sourceDay = nextDays.find((d) => d.dayNumber === fromDayNum);
  const targetDay = nextDays.find((d) => d.dayNumber === toDayNum);
  if (!sourceDay || !targetDay) return plan;

  const [moved] = sourceDay.stops.splice(fromIdx, 1);
  if (!moved) return plan;

  let insertAt = toIdx;
  if (fromDayNum === toDayNum && fromIdx < toIdx) {
    insertAt = Math.max(0, toIdx - 1);
  }
  insertAt = Math.max(0, Math.min(targetDay.stops.length, insertAt));
  targetDay.stops.splice(insertAt, 0, moved);

  return {
    ...plan,
    days: nextDays.map((d) =>
      d.dayNumber === fromDayNum || d.dayNumber === toDayNum
        ? recalculateDay(d, plan.pace, hotel)
        : d
    ),
    generatedAt: new Date().toISOString(),
  };
}

export function addPearlToItineraryDay(
  plan: ItineraryPlan,
  pearl: Pearl,
  targetDayNum: number,
  insertIdx?: number,
  hotel?: HotelStay | null
): ItineraryPlan {
  const newStop = pearlToItineraryStop(pearl);

  const nextDays = plan.days.map((d) => {
    if (d.dayNumber !== targetDayNum) return d;
    const stops = [...d.stops];
    const pos =
      typeof insertIdx === "number"
        ? Math.max(0, Math.min(stops.length, insertIdx))
        : stops.length;
    stops.splice(pos, 0, newStop);
    return recalculateDay({ ...d, stops }, plan.pace, hotel);
  });

  return {
    ...plan,
    days: nextDays,
    generatedAt: new Date().toISOString(),
  };
}

export function removeStopFromItinerary(
  plan: ItineraryPlan,
  dayNumber: number,
  stopIdx: number,
  hotel?: HotelStay | null
): ItineraryPlan {
  const nextDays = plan.days.map((d) => {
    if (d.dayNumber !== dayNumber) return d;
    const stops = d.stops.filter((_, idx) => idx !== stopIdx);
    return recalculateDay({ ...d, stops }, plan.pace, hotel);
  });

  return {
    ...plan,
    days: nextDays,
    generatedAt: new Date().toISOString(),
  };
}

export function updateStopDetails(
  plan: ItineraryPlan,
  dayNumber: number,
  stopIdx: number,
  patch: Partial<Pick<ItineraryStop, "timeBlock" | "dwellMins" | "tip">>
): ItineraryPlan {
  const nextDays = plan.days.map((d) => {
    if (d.dayNumber !== dayNumber) return d;
    return {
      ...d,
      stops: d.stops.map((s, idx) =>
        idx === stopIdx ? { ...s, ...patch } : s
      ),
    };
  });

  return {
    ...plan,
    days: nextDays,
    generatedAt: new Date().toISOString(),
  };
}

export function addBlankDayToItinerary(plan: ItineraryPlan): ItineraryPlan {
  const nextNum = plan.days.length + 1;
  const newDay: ItineraryDay = {
    dayNumber: nextNum,
    title: `Day ${nextNum} Custom Drift`,
    areaFocus: "Open Day — Drop Pearls Here",
    rationale: "Drag Pearls from the tray above or move stops from other days.",
    stops: [],
  };

  return {
    ...plan,
    durationDays: nextNum,
    days: [...plan.days, newDay],
    generatedAt: new Date().toISOString(),
  };
}

export function removeDayFromItinerary(
  plan: ItineraryPlan,
  dayNumber: number
): ItineraryPlan {
  const remaining = plan.days
    .filter((d) => d.dayNumber !== dayNumber)
    .map((d, idx) => ({
      ...d,
      dayNumber: idx + 1,
    }));

  return {
    ...plan,
    durationDays: Math.max(1, remaining.length),
    days: remaining,
    generatedAt: new Date().toISOString(),
  };
}

export function createBlankItinerary(
  projectBrief: ProjectBrief,
  durationDays: number,
  pace: TripPace,
  focusTags: FocusTag[]
): ItineraryPlan {
  const count = Math.max(1, Math.min(7, durationDays));
  const days: ItineraryDay[] = Array.from({ length: count }, (_, idx) => ({
    dayNumber: idx + 1,
    title: `Day ${idx + 1} Plan`,
    areaFocus: "Open Day — Drop Pearls Here",
    rationale: "Pull and drop Pearls from your tray to shape this day.",
    stops: [],
  }));

  return {
    tripTitle: `${count}-Day ${projectBrief.name || projectBrief.destination}`,
    durationDays: count,
    pace,
    focusTags,
    days,
    generatedAt: new Date().toISOString(),
    aiMode: "demo",
  };
}
