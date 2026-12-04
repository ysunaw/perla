import {
  FocusTag,
  HotelStay,
  ItineraryDay,
  ItineraryPlan,
  ItineraryStop,
  Pearl,
  ProjectBrief,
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

function formatTime(totalMins: number): string {
  const h = Math.floor(totalMins / 60) % 24;
  const m = totalMins % 60;
  return `${String(h).padStart(2, "0")}:${String(m).padStart(2, "0")}`;
}

/**
 * Recalculates realistic time blocks, areaFocus, and walking/transit notes for a day
 * after any manual drag-reorder, cross-day move, pearl drop, or stop deletion.
 */
export function recalculateDay(
  day: ItineraryDay,
  pace: TripPace,
  hotel?: HotelStay | null
): ItineraryDay {
  const startBase =
    pace === "Relaxed" ? 10 * 60 : pace === "Balanced" ? 9 * 60 + 30 : 8 * 60 + 30;
  const buffer = pace === "Relaxed" ? 30 : pace === "Balanced" ? 20 : 15;

  let cursor = startBase;
  const recalculatedStops: ItineraryStop[] = day.stops.map((stop, idx) => {
    const dwell = Math.max(15, stop.dwellMins || 60);
    const start = cursor;
    const end = start + dwell;
    cursor = end + buffer;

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
      timeBlock: `${formatTime(start)} – ${formatTime(end)}`,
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
    timeBlock: "10:00 – 11:00",
    dwellMins: Math.max(20, pearl.estimatedDurationMins || 60),
    transitNote: "Added manually to your route.",
    tip:
      pearl.summary ||
      (pearl.vibeTags.length
        ? `Enjoy the ${pearl.vibeTags.slice(0, 2).join(" & ").toLowerCase()} vibe.`
        : "Take your time wandering the nearby streets."),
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
