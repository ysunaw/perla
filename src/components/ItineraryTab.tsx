"use client";

import React, { useEffect, useMemo, useState } from "react";
import {
  ArrowDown,
  ArrowUp,
  Calendar,
  Check,
  Clock,
  Edit3,
  ExternalLink,
  Footprints,
  GripVertical,
  Link2,
  Loader2,
  MapPin,
  Plus,
  Route,
  Sparkles,
  Ticket,
  Trash2,
  X,
} from "lucide-react";
import {
  computeTripDays,
  FocusTag,
  formatDateRange,
  getDayColor,
  ItineraryPlan,
  ItineraryStop,
  Pearl,
  ProjectBrief,
  TimelyEvent,
  TimelyEventsBundle,
  TripPace,
} from "@/types/perla";
import {
  addBlankDayToItinerary,
  addPearlToItineraryDay,
  addTimelyEventToItineraryDay,
  createBlankItinerary,
  formatStopHighlight,
  moveStopInItinerary,
  removeDayFromItinerary,
  removeStopFromItinerary,
  updateStopDetails,
} from "@/lib/itineraryEditor";
import { buildItineraryApi, researchTimelyEventsApi } from "@/lib/apiClient";
import {
  buildSinglePinGoogleMapsUrl,
  extractFirstUrl,
  getSourceLinkLabel,
} from "@/lib/exportTrip";

const PACES: { value: TripPace; desc: string }[] = [
  { value: "Relaxed", desc: "3–4 unhurried stops" },
  { value: "Balanced", desc: "5–6 curated stops" },
  { value: "Packed", desc: "7–10+ full day (AM–night)" },
];

const FOCUS_TAGS: FocusTag[] = [
  "Food",
  "Culture",
  "Hidden Gems",
  "Architecture",
  "Nightlife",
  "Nature",
];

type DragPayload =
  | { type: "stop"; dayNumber: number; stopIndex: number }
  | { type: "pearl"; pearlId: string }
  | { type: "event"; eventId: string };

interface ItineraryTabProps {
  projectBrief: ProjectBrief;
  pearls: Pearl[];
  itinerary: ItineraryPlan | null;
  timelyEvents: TimelyEventsBundle | null;
  selectedDay: number | "all";
  onSelectDay: (day: number | "all") => void;
  onItineraryGenerated: (plan: ItineraryPlan) => void;
  onTimelyEventsLoaded: (bundle: TimelyEventsBundle) => void;
  onFocusStop: (dayNumber: number, stop: ItineraryStop, index: number) => void;
  onFocusEvent: (event: TimelyEvent) => void;
  onSaveEventAsPearl: (event: TimelyEvent) => void;
  onAiModeDetected: (mode: "gemini" | "demo") => void;
}

export function ItineraryTab({
  projectBrief,
  pearls,
  itinerary,
  timelyEvents,
  selectedDay,
  onSelectDay,
  onItineraryGenerated,
  onTimelyEventsLoaded,
  onFocusStop,
  onFocusEvent,
  onSaveEventAsPearl,
  onAiModeDetected,
}: ItineraryTabProps) {
  const defaultDays = Math.min(
    7,
    computeTripDays(
      projectBrief.startDate,
      projectBrief.endDate,
      projectBrief.dateMode,
      projectBrief.flexibleDays
    )
  );
  const [durationDays, setDurationDays] = useState<number>(
    itinerary?.durationDays || defaultDays
  );
  const [pace, setPace] = useState<TripPace>(itinerary?.pace || "Balanced");
  const [focusTags, setFocusTags] = useState<FocusTag[]>(
    itinerary?.focusTags || ["Food", "Hidden Gems"]
  );
  const [includeTimelyResearch, setIncludeTimelyResearch] = useState(true);
  const [isGenerating, setIsGenerating] = useState(false);
  const [isResearchingEvents, setIsResearchingEvents] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [eventsError, setEventsError] = useState<string | null>(null);

  // Drag-and-drop & manual editing state
  const [dragging, setDragging] = useState<DragPayload | null>(null);
  const [dropTarget, setDropTarget] = useState<{
    dayNumber: number;
    insertIdx: number | null;
  } | null>(null);
  const [showAllPearlsTray, setShowAllPearlsTray] = useState(false);
  const [quickAddDay, setQuickAddDay] = useState<number>(1);
  const [editingStop, setEditingStop] = useState<{
    dayNumber: number;
    targetDayNumber: number;
    stopIdx: number;
    timeBlock: string;
    dwellMins: string;
    tip: string;
  } | null>(null);

  useEffect(() => {
    if (!itinerary) {
      setDurationDays(defaultDays);
    } else if (quickAddDay > itinerary.days.length) {
      setQuickAddDay(Math.max(1, itinerary.days.length));
    }
  }, [defaultDays, itinerary, quickAddDay]);

  const scheduledPearlIds = useMemo(() => {
    const ids = new Set<string>();
    itinerary?.days.forEach((d) =>
      d.stops.forEach((s) => ids.add(s.pearlId))
    );
    return ids;
  }, [itinerary]);

  const scheduledEventDayMap = useMemo(() => {
    const map = new Map<string, number>();
    itinerary?.days.forEach((d) => {
      d.stops.forEach((s) => {
        if (s.pearlId.startsWith("event-")) {
          map.set(s.pearlId.slice(6), d.dayNumber);
        }
      });
    });
    return map;
  }, [itinerary]);

  const unscheduledPearls = useMemo(
    () => pearls.filter((p) => !scheduledPearlIds.has(p.id)),
    [pearls, scheduledPearlIds]
  );

  const trayPearls = showAllPearlsTray ? pearls : unscheduledPearls;

  const toggleFocus = (tag: FocusTag) => {
    setFocusTags((prev) =>
      prev.includes(tag) ? prev.filter((t) => t !== tag) : [...prev, tag]
    );
  };

  const fetchTimelyEvents = async () => {
    setIsResearchingEvents(true);
    setEventsError(null);
    try {
      const data = await researchTimelyEventsApi({
        pearls,
        projectBrief,
      });
      if (data.timelyEvents?.aiMode) {
        onAiModeDetected(data.timelyEvents.aiMode);
      }
      onTimelyEventsLoaded(data.timelyEvents);
    } catch (err) {
      setEventsError(
        err instanceof Error
          ? err.message
          : "Something went wrong while researching timely events."
      );
    } finally {
      setIsResearchingEvents(false);
    }
  };

  const handleGenerate = async () => {
    if (pearls.length === 0 || isGenerating) return;
    setIsGenerating(true);
    setError(null);

    try {
      const routePromise = buildItineraryApi({
        pearls,
        durationDays,
        pace,
        focusTags,
        projectBrief,
      });

      const tasks: Promise<unknown>[] = [routePromise];
      if (includeTimelyResearch) {
        tasks.push(fetchTimelyEvents());
      }

      const [routeData] = await Promise.all([
        routePromise,
        ...(includeTimelyResearch ? [tasks[1]] : []),
      ]);

      if (routeData.itinerary?.aiMode) {
        onAiModeDetected(routeData.itinerary.aiMode);
      }

      onItineraryGenerated(routeData.itinerary);
      onSelectDay("all");
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "Something went wrong while planning your route."
      );
    } finally {
      setIsGenerating(false);
    }
  };

  // --- Drag & Drop Handlers ---
  const handleDragStartStop = (
    e: React.DragEvent,
    dayNumber: number,
    stopIndex: number
  ) => {
    const payload: DragPayload = { type: "stop", dayNumber, stopIndex };
    setDragging(payload);
    e.dataTransfer.effectAllowed = "move";
    e.dataTransfer.setData("application/perla-dnd", JSON.stringify(payload));
  };

  const handleDragStartPearl = (e: React.DragEvent, pearlId: string) => {
    const payload: DragPayload = { type: "pearl", pearlId };
    setDragging(payload);
    e.dataTransfer.effectAllowed = "copyMove";
    e.dataTransfer.setData("application/perla-dnd", JSON.stringify(payload));
  };

  const handleDragStartEvent = (e: React.DragEvent, eventId: string) => {
    const payload: DragPayload = { type: "event", eventId };
    setDragging(payload);
    e.dataTransfer.effectAllowed = "copyMove";
    e.dataTransfer.setData("application/perla-dnd", JSON.stringify(payload));
  };

  const handleDragEnd = () => {
    setDragging(null);
    setDropTarget(null);
  };

  const readPayload = (e: React.DragEvent): DragPayload | null => {
    if (dragging) return dragging;
    try {
      const raw = e.dataTransfer.getData("application/perla-dnd");
      if (raw) return JSON.parse(raw) as DragPayload;
    } catch {
      // ignore
    }
    return null;
  };

  const handleDropOnTarget = (
    e: React.DragEvent,
    targetDayNum: number,
    insertIdx?: number
  ) => {
    e.preventDefault();
    e.stopPropagation();
    const payload = readPayload(e);
    setDragging(null);
    setDropTarget(null);
    if (!payload) return;

    const basePlan =
      itinerary ||
      createBlankItinerary(projectBrief, durationDays, pace, focusTags);

    if (payload.type === "stop") {
      if (!itinerary) return;
      const targetDay = itinerary.days.find(
        (d) => d.dayNumber === targetDayNum
      );
      const idx =
        typeof insertIdx === "number"
          ? insertIdx
          : targetDay?.stops.length || 0;
      const updated = moveStopInItinerary(
        itinerary,
        payload.dayNumber,
        payload.stopIndex,
        targetDayNum,
        idx,
        projectBrief.hotel
      );
      onItineraryGenerated(updated);
    } else if (payload.type === "pearl") {
      const pearl = pearls.find((p) => p.id === payload.pearlId);
      if (!pearl) return;
      const target = Math.min(targetDayNum, basePlan.days.length);
      const updated = addPearlToItineraryDay(
        basePlan,
        pearl,
        target,
        insertIdx,
        projectBrief.hotel
      );
      onItineraryGenerated(updated);
    } else if (payload.type === "event") {
      const ev = timelyEvents?.events.find((item) => item.id === payload.eventId);
      if (!ev) return;
      const target = Math.min(targetDayNum, basePlan.days.length);
      const updated = addTimelyEventToItineraryDay(
        basePlan,
        ev,
        target,
        insertIdx,
        projectBrief.hotel
      );
      onItineraryGenerated(updated);
    }
  };

  const handleQuickAddPearl = (pearl: Pearl, dayNum: number) => {
    const basePlan =
      itinerary ||
      createBlankItinerary(projectBrief, durationDays, pace, focusTags);
    const target = Math.min(dayNum, basePlan.days.length);
    const updated = addPearlToItineraryDay(
      basePlan,
      pearl,
      target,
      undefined,
      projectBrief.hotel
    );
    onItineraryGenerated(updated);
  };

  const handleQuickAddEvent = (ev: TimelyEvent, dayNum: number) => {
    const basePlan =
      itinerary ||
      createBlankItinerary(projectBrief, durationDays, pace, focusTags);
    const target = Math.min(dayNum, basePlan.days.length);
    const updated = addTimelyEventToItineraryDay(
      basePlan,
      ev,
      target,
      undefined,
      projectBrief.hotel
    );
    onItineraryGenerated(updated);
  };

  const handleRemoveStop = (
    dayNumber: number,
    stopIdx: number,
    e: React.MouseEvent
  ) => {
    e.stopPropagation();
    if (!itinerary) return;
    const updated = removeStopFromItinerary(
      itinerary,
      dayNumber,
      stopIdx,
      projectBrief.hotel
    );
    onItineraryGenerated(updated);
  };

  const handleStepMove = (
    dayNumber: number,
    stopIdx: number,
    delta: -1 | 1,
    e: React.MouseEvent
  ) => {
    e.stopPropagation();
    if (!itinerary) return;
    const toIdx = delta < 0 ? stopIdx - 1 : stopIdx + 2;
    const updated = moveStopInItinerary(
      itinerary,
      dayNumber,
      stopIdx,
      dayNumber,
      toIdx,
      projectBrief.hotel
    );
    onItineraryGenerated(updated);
  };

  const handleSaveStopEdit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!itinerary || !editingStop) return;
    const dwell = Math.max(
      15,
      Math.min(360, parseInt(editingStop.dwellMins, 10) || 60)
    );
    let updated = updateStopDetails(
      itinerary,
      editingStop.dayNumber,
      editingStop.stopIdx,
      {
        timeBlock: editingStop.timeBlock.trim() || "Morning stroll",
        dwellMins: dwell,
        tip: editingStop.tip.trim(),
      }
    );
    if (editingStop.targetDayNumber !== editingStop.dayNumber) {
      const targetDay = updated.days.find(
        (d) => d.dayNumber === editingStop.targetDayNumber
      );
      updated = moveStopInItinerary(
        updated,
        editingStop.dayNumber,
        editingStop.stopIdx,
        editingStop.targetDayNumber,
        targetDay?.stops.length || 0,
        projectBrief.hotel
      );
    }
    onItineraryGenerated(updated);
    setEditingStop(null);
  };

  const handleAddDay = () => {
    if (!itinerary) {
      onItineraryGenerated(
        createBlankItinerary(projectBrief, durationDays, pace, focusTags)
      );
      return;
    }
    if (itinerary.days.length >= 7) return;
    const updated = addBlankDayToItinerary(itinerary);
    onItineraryGenerated(updated);
  };

  const handleDeleteDay = (dayNumber: number, e: React.MouseEvent) => {
    e.stopPropagation();
    if (!itinerary || itinerary.days.length <= 1) return;
    const updated = removeDayFromItinerary(itinerary, dayNumber);
    onItineraryGenerated(updated);
    if (selectedDay === dayNumber) {
      onSelectDay("all");
    }
  };

  const visibleDays =
    itinerary?.days.filter(
      (d) => selectedDay === "all" || d.dayNumber === selectedDay
    ) || [];

  const dateWindowLabel = formatDateRange(
    projectBrief.startDate,
    projectBrief.endDate,
    projectBrief.dateMode,
    projectBrief.flexibleDays,
    projectBrief.flexibleWindow
  );

  return (
    <div className="flex flex-col gap-4 pb-4">
      {/* Soft Route Weaver Card — Taped Journal Planner */}
      <div className="relative mt-1 rounded-2xl border border-lilac-200 bg-white p-4 pt-5 shadow-soft">
        <span
          aria-hidden="true"
          className="perla-washi-lilac pointer-events-none absolute -top-2 right-7 h-4 w-16 rotate-2"
        />
        <div className="mb-3 flex items-center justify-between">
          <span className="flex items-center gap-1.5 text-xs font-semibold text-plum">
            <Route className="h-3.5 w-3.5 text-lavender" />
            Route Weaver
          </span>
          <span className="rounded-full bg-lilac-100 px-2.5 py-0.5 font-mono text-[10px] text-plum-700">
            {pearls.length} {pearls.length === 1 ? "pearl" : "pearls"}
          </span>
        </div>

        {/* Duration 1-7 days */}
        <div className="mb-4">
          <div className="mb-1.5 flex items-center justify-between text-xs">
            <span className="font-semibold text-plum-700">Trip Duration</span>
            <span className="rounded-full bg-lilac-100 px-2.5 py-0.5 font-mono text-[10px] font-medium text-lavender-700">
              {durationDays} {durationDays === 1 ? "day" : "days"}
            </span>
          </div>
          <div className="grid grid-cols-7 gap-1 sm:gap-1.5">
            {[1, 2, 3, 4, 5, 6, 7].map((d) => (
              <button
                key={d}
                type="button"
                onClick={() => setDurationDays(d)}
                className={`rounded-xl border py-2 font-mono text-xs font-medium transition sm:py-1.5 ${
                  durationDays === d
                    ? "border-lavender bg-lavender text-white shadow-soft-sm"
                    : "border-lilac-200 bg-lilac-50 text-plum-700 hover:border-lilac-300 hover:bg-lilac-100"
                }`}
              >
                {d}
              </button>
            ))}
          </div>
        </div>

        {/* Pace */}
        <div className="mb-4">
          <span className="mb-1.5 block text-xs font-semibold text-plum-700">
            Pace
          </span>
          <div className="grid grid-cols-1 gap-1.5 sm:grid-cols-3">
            {PACES.map((item) => {
              const active = pace === item.value;
              return (
                <button
                  key={item.value}
                  type="button"
                  onClick={() => setPace(item.value)}
                  className={`flex flex-row items-center justify-between gap-2 rounded-2xl border px-3 py-2.5 text-left transition sm:flex-col sm:items-start sm:justify-start sm:gap-0 sm:px-2.5 sm:py-2 ${
                    active
                      ? "border-lavender bg-lilac-100 text-plum shadow-soft-sm"
                      : "border-lilac-200 bg-lilac-50/70 text-plum-700 hover:border-lilac-300"
                  }`}
                >
                  <span className="text-xs font-semibold">{item.value}</span>
                  <span className="text-[11px] leading-tight text-plum-600 sm:mt-0.5 sm:text-[10px]">
                    {item.desc}
                  </span>
                </button>
              );
            })}
          </div>
        </div>

        {/* Focus Tags */}
        <div className="mb-4">
          <span className="mb-1.5 block text-xs font-semibold text-plum-700">
            Focus Tags
          </span>
          <div className="flex flex-wrap gap-1.5">
            {FOCUS_TAGS.map((tag) => {
              const active = focusTags.includes(tag);
              return (
                <button
                  key={tag}
                  type="button"
                  onClick={() => toggleFocus(tag)}
                  className={`rounded-full border px-3 py-1.5 text-xs font-medium transition sm:py-1 ${
                    active
                      ? "border-lavender bg-lilac-200 text-plum shadow-soft-sm"
                      : "border-lilac-200 bg-white text-plum-600 hover:border-lilac-300 hover:bg-lilac-50"
                  }`}
                >
                  {tag}
                </button>
              );
            })}
          </div>
        </div>

        {/* Research Timely Events & Special Exhibitions Option */}
        <label className="mb-4 flex cursor-pointer items-start gap-2.5 rounded-2xl border border-lilac-200 bg-pearl-mist/60 px-3 py-2.5 transition hover:border-lavender/60">
          <input
            type="checkbox"
            checked={includeTimelyResearch}
            onChange={(e) => setIncludeTimelyResearch(e.target.checked)}
            className="mt-0.5 h-4 w-4 rounded border-lilac-300 accent-lavender"
          />
          <div className="min-w-0 flex-1">
            <span className="flex items-center gap-1.5 text-xs font-semibold text-plum">
              <Ticket className="h-3.5 w-3.5 shrink-0 text-lavender" />
              Research timely events &amp; special exhibitions
            </span>
            <p className="mt-0.5 text-[11px] leading-snug text-plum-600">
              Scout museum exhibitions, pop-ups &amp; markets happening during{" "}
              <span className="font-mono text-[10px] font-medium text-plum">
                {dateWindowLabel}
              </span>
            </p>
          </div>
        </label>

        {error && (
          <div className="mb-3 rounded-2xl border border-rose-accent/30 bg-rose-soft/60 px-3 py-2 text-xs text-rose-ink">
            {error}
          </div>
        )}

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={handleGenerate}
            disabled={pearls.length === 0 || isGenerating}
            className="flex min-h-[42px] flex-1 items-center justify-center gap-2 rounded-full bg-iris-grad px-4 py-2.5 text-xs font-semibold text-white shadow-soft-sm transition hover:brightness-105 disabled:cursor-not-allowed disabled:opacity-50"
          >
            {isGenerating ? (
              <>
                <Loader2 className="h-4 w-4 animate-spin" />
                Building itinerary…
              </>
            ) : (
              <>
                <Sparkles className="h-4 w-4" />
                {itinerary ? "Rebuild Itinerary" : "Build Itinerary"}
              </>
            )}
          </button>

          <button
            type="button"
            onClick={fetchTimelyEvents}
            disabled={isResearchingEvents}
            title="Find timely events & exhibitions happening during your trip dates"
            className="inline-flex min-h-[42px] shrink-0 items-center gap-1.5 rounded-full border border-lilac-300 bg-white px-3.5 py-2.5 text-xs font-semibold text-plum shadow-soft-sm transition hover:border-lavender hover:bg-lilac-50 disabled:opacity-50"
          >
            {isResearchingEvents ? (
              <Loader2 className="h-3.5 w-3.5 animate-spin text-lavender" />
            ) : (
              <Ticket className="h-3.5 w-3.5 text-lavender" />
            )}
            <span>Events</span>
          </button>
        </div>
      </div>

      {/* Add & Reorder Spots Tray — Drag Pearls into any Day or Tap + Add */}
      {pearls.length > 0 && (
        <div className="rounded-2xl border border-lilac-200 bg-paper-cream p-3.5 shadow-soft-sm">
          <div className="mb-2.5 flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
            <div>
              <h3 className="flex items-center gap-1.5 text-xs font-semibold text-plum">
                <GripVertical className="h-3.5 w-3.5 text-lavender" />
                Add &amp; Reorder Spots
              </h3>
              <p className="mt-0.5 text-[11px] text-plum-600">
                <span className="lg:hidden">
                  Pick a day and tap + to add any spot.
                </span>
                <span className="hidden lg:inline">
                  Drag any pearl onto a day below, or click + to add it.
                </span>
              </p>
            </div>
            <div className="flex flex-wrap items-center gap-1.5">
              {itinerary && itinerary.days.length > 0 && (
                <select
                  aria-label="Target day for quick add"
                  value={quickAddDay}
                  onChange={(e) => setQuickAddDay(Number(e.target.value))}
                  className="perla-compact-control rounded-full border border-lilac-200 bg-white px-2.5 py-1 font-mono text-[11px] font-medium text-plum focus:border-lavender focus:outline-none sm:text-[10px]"
                >
                  {itinerary.days.map((d) => (
                    <option key={d.dayNumber} value={d.dayNumber}>
                      → Day {d.dayNumber}
                    </option>
                  ))}
                </select>
              )}
              <button
                type="button"
                onClick={() => setShowAllPearlsTray((v) => !v)}
                className="rounded-full border border-lilac-200 bg-white px-2.5 py-1 text-[11px] font-bold text-plum-600 transition hover:border-lavender hover:text-plum sm:text-[10px]"
              >
                {showAllPearlsTray
                  ? `Unscheduled (${unscheduledPearls.length})`
                  : `All (${pearls.length})`}
              </button>
            </div>
          </div>

          {trayPearls.length === 0 ? (
            <p className="rounded-xl bg-matcha-soft/55 px-3 py-2 text-[11px] font-medium text-matcha-ink">
              All {pearls.length} saved Pearls are on your itinerary! Use the
              arrows or Edit on any stop to reorder or move days, or tap{" "}
              <strong>All ({pearls.length})</strong> to add another copy.
            </p>
          ) : (
            <div className="flex flex-wrap gap-1.5">
              {trayPearls.map((pearl) => (
                <div
                  key={pearl.id}
                  draggable
                  onDragStart={(e) => handleDragStartPearl(e, pearl.id)}
                  onDragEnd={handleDragEnd}
                  title="Drag onto any day below, or tap + to add"
                  className="group inline-flex max-w-full cursor-grab items-center gap-1.5 rounded-full border border-lilac-200 bg-white py-1 pl-2.5 pr-1 text-[11px] font-semibold text-plum shadow-soft-sm transition hover:border-lavender hover:bg-lilac-50 active:cursor-grabbing"
                >
                  <GripVertical className="hidden h-3 w-3 text-plum-400 group-hover:text-lavender lg:inline" />
                  <span className="max-w-[140px] truncate">{pearl.name}</span>
                  <span className="hidden text-[10px] font-normal text-plum-400 sm:inline">
                    {pearl.neighborhood}
                  </span>
                  <button
                    type="button"
                    onClick={() => handleQuickAddPearl(pearl, quickAddDay)}
                    aria-label={`Add ${pearl.name} to Day ${quickAddDay}`}
                    title={`Add to Day ${quickAddDay}`}
                    className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-lilac-100 text-lavender transition hover:bg-lavender hover:text-white sm:h-5 sm:w-5"
                  >
                    <Plus className="h-3.5 w-3.5 sm:h-3 sm:w-3" />
                  </button>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {/* Timely Events & Special Exhibitions Card — Draggable into any Day */}
      {(timelyEvents || eventsError || isResearchingEvents) && (
        <div className="overflow-hidden rounded-2xl border border-lilac-200 bg-white shadow-soft">
          <div className="flex flex-wrap items-center justify-between gap-2 border-b border-dashed border-lilac-200 bg-pearl-blush px-4 py-3">
            <div>
              <div className="flex items-center gap-1.5">
                <Ticket className="h-3.5 w-3.5 text-lavender-700" />
                <h3 className="font-display text-sm font-medium text-plum">
                  Timely Events &amp; Exhibitions
                </h3>
              </div>
              <p className="mt-0.5 font-mono text-[10px] text-plum-600">
                {timelyEvents?.dateSummary || dateWindowLabel}
              </p>
              <p className="mt-0.5 text-[10.5px] text-plum-600">
                Tap + Day to schedule or tap card to preview on map
              </p>
            </div>
            <button
              type="button"
              onClick={fetchTimelyEvents}
              disabled={isResearchingEvents}
              className="rounded-full border border-white bg-white/85 px-3 py-1.5 text-[11px] font-semibold text-plum-700 shadow-soft-sm transition hover:bg-white disabled:opacity-50 sm:px-2.5 sm:py-1 sm:text-[10px]"
            >
              {isResearchingEvents ? "Scouting…" : "Refresh"}
            </button>
          </div>

          {eventsError && (
            <div className="p-3 text-xs text-rose-ink">{eventsError}</div>
          )}

          {isResearchingEvents && !timelyEvents && (
            <div className="flex items-center gap-2 p-4 text-xs text-plum-600">
              <Loader2 className="h-4 w-4 animate-spin text-lavender" />
              Scouting exhibitions, seasonal markets &amp; pop-ups…
            </div>
          )}

          {timelyEvents && (
            <div className="divide-y divide-lilac-100">
              {timelyEvents.events.map((ev) => {
                const isDraggingEvent =
                  dragging?.type === "event" && dragging.eventId === ev.id;
                const scheduledDay = scheduledEventDayMap.get(ev.id);

                return (
                  <div
                    key={ev.id}
                    draggable
                    onDragStart={(e) => handleDragStartEvent(e, ev.id)}
                    onDragEnd={handleDragEnd}
                    role="button"
                    tabIndex={0}
                    onClick={() => onFocusEvent(ev)}
                    onKeyDown={(e) => {
                      if (e.key === "Enter" || e.key === " ") {
                        e.preventDefault();
                        onFocusEvent(ev);
                      }
                    }}
                    title="Drag onto any day below, or tap to preview on the map"
                    className={`group flex cursor-grab gap-2 p-3.5 transition active:cursor-grabbing ${
                      isDraggingEvent
                        ? "opacity-45 bg-lilac-50"
                        : "hover:bg-lilac-50/70"
                    }`}
                  >
                    <span
                      aria-hidden="true"
                      className="mt-0.5 hidden shrink-0 text-plum-400 opacity-65 transition group-hover:text-lavender group-hover:opacity-100 lg:inline-flex"
                    >
                      <GripVertical className="h-3.5 w-3.5" />
                    </span>

                    <div className="min-w-0 flex-1">
                      <div className="flex items-start justify-between gap-2">
                        <div className="min-w-0">
                          <div className="mb-1 flex flex-wrap items-center gap-1.5">
                            <span className="rounded-full bg-rose-soft px-2 py-0.5 text-[10px] font-semibold text-rose-ink">
                              {ev.category}
                            </span>
                            <span className="font-mono text-[10px] text-plum-600">
                              {ev.dateWindow}
                            </span>
                            {scheduledDay && (
                              <span className="rounded-full bg-matcha-soft px-2 py-0.5 font-mono text-[9.5px] font-semibold text-matcha-ink">
                                In Day {scheduledDay}
                              </span>
                            )}
                          </div>
                          <h4 className="font-display text-sm font-medium text-plum group-hover:text-lavender-700">
                            {ev.title}
                          </h4>
                          <p className="mt-0.5 flex items-center gap-1 text-[11px] text-plum-600">
                            <MapPin className="h-3 w-3 shrink-0 text-lavender" />
                            <span className="truncate">
                              {ev.venue} · {ev.neighborhood}
                            </span>
                          </p>
                        </div>

                        <div className="flex shrink-0 flex-col items-end gap-1.5">
                          <button
                            type="button"
                            onClick={(e) => {
                              e.stopPropagation();
                              handleQuickAddEvent(ev, quickAddDay);
                            }}
                            title={`Add "${ev.title}" to Day ${quickAddDay}`}
                            className="inline-flex items-center gap-1 rounded-full bg-lavender px-3 py-1.5 text-[10.5px] font-semibold text-white shadow-soft-sm transition hover:bg-lavender-700 sm:px-2.5 sm:py-1 sm:text-[10px]"
                          >
                            <Plus className="h-3 w-3" />
                            Day {quickAddDay}
                          </button>
                          <button
                            type="button"
                            onClick={(e) => {
                              e.stopPropagation();
                              onSaveEventAsPearl(ev);
                            }}
                            title="Also save this event to your Pearls list"
                            className="inline-flex items-center gap-1 rounded-full border border-lilac-200 bg-white px-2.5 py-1 text-[10.5px] font-semibold text-plum-700 transition hover:border-lavender hover:bg-lilac-50 sm:px-2 sm:py-0.5 sm:text-[10px]"
                          >
                            Pin
                          </button>
                        </div>
                      </div>

                      <p className="mt-1.5 text-xs leading-relaxed text-plum-700">
                        {ev.summary}
                      </p>
                      <p className="mt-1.5 rounded-xl bg-paper-warm px-2.5 py-1.5 font-hand text-[14px] leading-snug text-plum-800">
                        <span className="font-sans text-[11px] font-bold text-plum">
                          Why now:
                        </span>{" "}
                        {ev.whyTimely}
                      </p>
                      {ev.sourceUrl && (
                        <a
                          href={ev.sourceUrl}
                          target="_blank"
                          rel="noreferrer"
                          onClick={(e) => e.stopPropagation()}
                          className="mt-1.5 inline-flex items-center gap-1 text-[11px] font-medium text-lavender-700 hover:underline"
                        >
                          Event details
                          <ExternalLink className="h-3 w-3" />
                        </a>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      )}

      {/* Generated or Custom Drag-and-Drop Itinerary */}
      {!itinerary ? (
        <div
          onDragOver={(e) => {
            e.preventDefault();
          }}
          onDrop={(e) => handleDropOnTarget(e, 1)}
          className={`rounded-2xl border border-dashed p-6 text-center transition ${
            dragging
              ? "border-2 border-lavender bg-lilac-50/80 shadow-soft-glow"
              : "border-lilac-300 bg-white/75"
          }`}
        >
          <Calendar className="mx-auto mb-2 h-6 w-6 text-lavender" />
          <p className="font-display text-base font-medium text-plum">
            {dragging ? "Drop here to start Day 01" : "Ready to map your rhythm"}
          </p>
          <p className="mt-1 text-xs leading-relaxed text-plum-600">
            Auto-weave your Pearls with AI above, or start a blank canvas to
            organize your days manually.
          </p>
          <button
            type="button"
            onClick={() =>
              onItineraryGenerated(
                createBlankItinerary(projectBrief, durationDays, pace, focusTags)
              )
            }
            className="mt-3 inline-flex min-h-[40px] items-center gap-1.5 rounded-full border border-lilac-300 bg-white px-4 py-2 text-xs font-bold text-plum shadow-soft-sm transition hover:border-lavender hover:bg-lilac-50"
          >
            <Plus className="h-3.5 w-3.5 text-lavender" />
            Build Blank {durationDays}-Day Canvas
          </button>
        </div>
      ) : (
        <div className="flex flex-col gap-4">
          <div className="flex flex-wrap items-start justify-between gap-2">
            <div>
              <h2 className="font-display text-lg font-semibold text-plum">
                {itinerary.tripTitle}
              </h2>
              <p className="text-xs text-plum-600">
                {itinerary.days.length}{" "}
                {itinerary.days.length === 1 ? "day" : "days"} ·{" "}
                {itinerary.pace} pace ·{" "}
                <span className="lg:hidden">tap arrows or edit to reorder</span>
                <span className="hidden lg:inline">
                  drag stops to reorder or move days
                </span>
              </p>
            </div>
            {selectedDay !== "all" && (
              <button
                type="button"
                onClick={() => onSelectDay("all")}
                className="rounded-full border border-lilac-200 bg-white px-3 py-1.5 text-[11px] font-semibold text-plum-700 hover:border-lavender"
              >
                All Days
              </button>
            )}
          </div>

          {visibleDays.map((day) => {
            const color = getDayColor(day.dayNumber);
            const isDayDropHover =
              dropTarget?.dayNumber === day.dayNumber &&
              dropTarget.insertIdx === null;

            return (
              <div
                key={day.dayNumber}
                onDragOver={(e) => {
                  e.preventDefault();
                  if (
                    dropTarget?.dayNumber !== day.dayNumber ||
                    dropTarget.insertIdx !== null
                  ) {
                    setDropTarget({
                      dayNumber: day.dayNumber,
                      insertIdx: null,
                    });
                  }
                }}
                onDrop={(e) => handleDropOnTarget(e, day.dayNumber)}
                className={`overflow-hidden rounded-2xl border bg-white transition-all ${
                  isDayDropHover
                    ? "border-2 border-dashed border-lavender bg-lilac-50/70 shadow-soft-glow"
                    : "border-lilac-200 shadow-soft"
                }`}
              >
                {/* Day Header — Perforated Boarding-Pass / Journal Page Stub */}
                <div className="relative flex items-start justify-between gap-2 border-b border-dashed border-lilac-300/80 bg-lilac-50/75 px-4 py-3">
                  <span
                    aria-hidden="true"
                    className="pointer-events-none absolute -bottom-1.5 -left-1.5 h-3 w-3 rounded-full border border-lilac-200 bg-paper"
                  />
                  <span
                    aria-hidden="true"
                    className="pointer-events-none absolute -bottom-1.5 -right-1.5 h-3 w-3 rounded-full border border-lilac-200 bg-paper"
                  />
                  <button
                    type="button"
                    onClick={() =>
                      onSelectDay(
                        selectedDay === day.dayNumber ? "all" : day.dayNumber
                      )
                    }
                    className="min-w-0 flex-1 text-left"
                  >
                    <div className="flex flex-wrap items-center gap-2">
                      <span
                        className="inline-flex items-center rounded-full px-2.5 py-0.5 font-mono text-[10px] font-medium text-white"
                        style={{ backgroundColor: color }}
                      >
                        Day {String(day.dayNumber).padStart(2, "0")}
                      </span>
                      <span className="text-[11px] font-medium text-plum-600">
                        {day.areaFocus}
                      </span>
                    </div>
                    <h3 className="mt-1.5 font-display text-base font-medium text-plum">
                      {day.title}
                    </h3>
                    <p className="mt-0.5 text-xs leading-relaxed text-plum-700">
                      {day.rationale}
                    </p>
                  </button>

                  {itinerary.days.length > 1 && (
                    <button
                      type="button"
                      onClick={(e) => handleDeleteDay(day.dayNumber, e)}
                      aria-label={`Delete Day ${day.dayNumber}`}
                      title={`Delete Day ${day.dayNumber} (stops return to Pearl tray)`}
                      className="shrink-0 rounded-lg p-2 text-plum-400 transition hover:bg-rose-soft hover:text-rose-ink sm:p-1.5"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  )}
                </div>

                {/* Stops Timeline (Draggable & Touch-Friendly) */}
                {day.stops.length === 0 ? (
                  <div className="flex flex-col items-center justify-center px-4 py-6 text-center">
                    <p className="font-hand text-base text-plum-600">
                      Add a Pearl from the tray above to fill Day {day.dayNumber}~
                    </p>
                  </div>
                ) : (
                  <div className="divide-y divide-lilac-100">
                    {day.stops.map((stop, idx) => {
                      const isDraggingThis =
                        dragging?.type === "stop" &&
                        dragging.dayNumber === day.dayNumber &&
                        dragging.stopIndex === idx;
                      const isDropBefore =
                        dropTarget?.dayNumber === day.dayNumber &&
                        dropTarget.insertIdx === idx;
                      const isEditingThis =
                        editingStop?.dayNumber === day.dayNumber &&
                        editingStop.stopIdx === idx;

                      if (isEditingThis && editingStop) {
                        return (
                          <form
                            key={`edit-${day.dayNumber}-${idx}`}
                            onSubmit={handleSaveStopEdit}
                            className="space-y-3 bg-lilac-50/85 p-4"
                          >
                            <div className="flex items-center justify-between gap-2">
                              <span className="font-display text-base font-medium text-plum">
                                Edit {stop.name}
                              </span>
                              <button
                                type="button"
                                onClick={() => setEditingStop(null)}
                                aria-label="Cancel stop edit"
                                className="rounded-full p-1.5 text-plum-600 hover:bg-white"
                              >
                                <X className="h-4 w-4" />
                              </button>
                            </div>

                            <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
                              <div>
                                <label className="mb-1 block text-[11px] font-semibold text-plum-700">
                                  Time / Highlight
                                </label>
                                <input
                                  type="text"
                                  value={editingStop.timeBlock}
                                  onChange={(e) =>
                                    setEditingStop({
                                      ...editingStop,
                                      timeBlock: e.target.value,
                                    })
                                  }
                                  placeholder="e.g. Morning stroll, sunset walk"
                                  className="w-full rounded-xl border border-lilac-200 bg-white px-3 py-2 text-xs text-plum focus:border-lavender focus:outline-none"
                                />
                              </div>
                              <div>
                                <label className="mb-1 block text-[11px] font-semibold text-plum-700">
                                  Duration (mins)
                                </label>
                                <input
                                  type="number"
                                  min={15}
                                  max={360}
                                  inputMode="numeric"
                                  value={editingStop.dwellMins}
                                  onChange={(e) =>
                                    setEditingStop({
                                      ...editingStop,
                                      dwellMins: e.target.value,
                                    })
                                  }
                                  placeholder="Minutes"
                                  className="w-full rounded-xl border border-lilac-200 bg-white px-3 py-2 font-mono text-xs text-plum focus:border-lavender focus:outline-none"
                                />
                              </div>
                            </div>

                            {itinerary.days.length > 1 && (
                              <div>
                                <label className="mb-1 block text-[11px] font-semibold text-plum-700">
                                  Scheduled Day
                                </label>
                                <select
                                  value={editingStop.targetDayNumber}
                                  onChange={(e) =>
                                    setEditingStop({
                                      ...editingStop,
                                      targetDayNumber: Number(e.target.value),
                                    })
                                  }
                                  className="w-full rounded-xl border border-lilac-200 bg-white px-3 py-2 text-xs font-medium text-plum focus:border-lavender focus:outline-none"
                                >
                                  {itinerary.days.map((d) => (
                                    <option key={d.dayNumber} value={d.dayNumber}>
                                      Day {d.dayNumber} — {d.title}
                                    </option>
                                  ))}
                                </select>
                              </div>
                            )}

                            <div>
                              <label className="mb-1 block text-[11px] font-semibold text-plum-700">
                                Note or Tip
                              </label>
                              <textarea
                                rows={2}
                                value={editingStop.tip}
                                onChange={(e) =>
                                  setEditingStop({
                                    ...editingStop,
                                    tip: e.target.value,
                                  })
                                }
                                placeholder="Your note or tip for this stop"
                                className="w-full resize-none rounded-xl border border-lilac-200 bg-white px-3 py-2 text-xs text-plum focus:border-lavender focus:outline-none"
                              />
                            </div>

                            <div className="flex flex-col-reverse gap-2 pt-1 sm:flex-row sm:justify-end">
                              <button
                                type="button"
                                onClick={() => setEditingStop(null)}
                                className="min-h-[40px] rounded-full border border-lilac-200 bg-white px-4 py-2 text-xs font-semibold text-plum-600 hover:bg-lilac-50 sm:min-h-0 sm:border-0 sm:bg-transparent sm:py-1.5"
                              >
                                Cancel
                              </button>
                              <button
                                type="submit"
                                className="inline-flex min-h-[40px] items-center justify-center gap-1 rounded-full bg-lavender px-4 py-2 text-xs font-bold text-white hover:bg-lavender-700 sm:min-h-0 sm:py-1.5"
                              >
                                <Check className="h-3.5 w-3.5" />
                                Save Stop
                              </button>
                            </div>
                          </form>
                        );
                      }

                      return (
                        <div
                          key={`${day.dayNumber}-${stop.pearlId}-${idx}`}
                          draggable
                          onDragStart={(e) =>
                            handleDragStartStop(e, day.dayNumber, idx)
                          }
                          onDragEnd={handleDragEnd}
                          onDragOver={(e) => {
                            e.preventDefault();
                            e.stopPropagation();
                            if (
                              dropTarget?.dayNumber !== day.dayNumber ||
                              dropTarget.insertIdx !== idx
                            ) {
                              setDropTarget({
                                dayNumber: day.dayNumber,
                                insertIdx: idx,
                              });
                            }
                          }}
                          onDrop={(e) =>
                            handleDropOnTarget(e, day.dayNumber, idx)
                          }
                          onClick={() => onFocusStop(day.dayNumber, stop, idx)}
                          className={`group relative flex cursor-pointer gap-2.5 px-3.5 py-3 text-left transition ${
                            isDraggingThis
                              ? "opacity-40"
                              : "hover:bg-lilac-50/70"
                          } ${
                            isDropBefore
                              ? "border-t-2 border-t-lavender bg-lilac-50/60"
                              : ""
                          }`}
                        >
                          {/* Drag Handle (desktop) + Stop Number */}
                          <div className="flex flex-col items-center pt-0.5">
                            <span
                              title="Drag to reorder or move to another day"
                              className="mb-1 hidden cursor-grab text-plum-400 opacity-60 transition group-hover:text-lavender group-hover:opacity-100 active:cursor-grabbing lg:inline-flex"
                            >
                              <GripVertical className="h-3.5 w-3.5" />
                            </span>
                            <span
                              className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full font-mono text-xs font-medium text-white shadow-soft-sm"
                              style={{ backgroundColor: color }}
                            >
                              {idx + 1}
                            </span>
                            {idx < day.stops.length - 1 && (
                              <span className="mt-1.5 h-full w-px border-l border-dashed border-lilac-300" />
                            )}
                          </div>

                          {/* Stop Content */}
                          <div className="min-w-0 flex-1">
                            <div className="flex flex-wrap items-center justify-between gap-1.5">
                              <div className="flex flex-wrap items-center gap-1.5">
                                <span
                                  className={`inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-[10.5px] font-semibold ${
                                    stop.pearlId.startsWith("event-")
                                      ? "bg-rose-soft text-rose-ink"
                                      : "bg-lilac-100/90 text-lavender-700"
                                  }`}
                                >
                                  {stop.pearlId.startsWith("event-") ? (
                                    <Ticket className="h-2.5 w-2.5 shrink-0" />
                                  ) : (
                                    <Sparkles className="h-2.5 w-2.5 shrink-0" />
                                  )}
                                  {formatStopHighlight(
                                    stop,
                                    idx,
                                    day.stops.length
                                  )}
                                </span>
                                <span className="inline-flex items-center gap-1 rounded-full bg-lilac-50 px-2 py-0.5 font-mono text-[10px] text-plum-600">
                                  <Clock className="h-2.5 w-2.5 text-lavender" />
                                  {stop.dwellMins}m
                                </span>
                              </div>

                              {/* Quick Modify Controls: Up / Down / Edit / Remove */}
                              <div className="flex shrink-0 items-center gap-0.5">
                                <button
                                  type="button"
                                  disabled={idx === 0}
                                  onClick={(e) =>
                                    handleStepMove(day.dayNumber, idx, -1, e)
                                  }
                                  aria-label={`Move ${stop.name} earlier`}
                                  title="Move earlier"
                                  className="rounded-lg p-1.5 text-plum-500 transition hover:bg-lilac-100 hover:text-plum disabled:opacity-25 sm:p-1"
                                >
                                  <ArrowUp className="h-3.5 w-3.5 sm:h-3 sm:w-3" />
                                </button>
                                <button
                                  type="button"
                                  disabled={idx === day.stops.length - 1}
                                  onClick={(e) =>
                                    handleStepMove(day.dayNumber, idx, 1, e)
                                  }
                                  aria-label={`Move ${stop.name} later`}
                                  title="Move later"
                                  className="rounded-lg p-1.5 text-plum-500 transition hover:bg-lilac-100 hover:text-plum disabled:opacity-25 sm:p-1"
                                >
                                  <ArrowDown className="h-3.5 w-3.5 sm:h-3 sm:w-3" />
                                </button>
                                <button
                                  type="button"
                                  onClick={(e) => {
                                    e.stopPropagation();
                                    setEditingStop({
                                      dayNumber: day.dayNumber,
                                      targetDayNumber: day.dayNumber,
                                      stopIdx: idx,
                                      timeBlock: formatStopHighlight(
                                        stop,
                                        idx,
                                        day.stops.length
                                      ),
                                      dwellMins: String(stop.dwellMins),
                                      tip: stop.tip,
                                    });
                                  }}
                                  aria-label={`Edit ${stop.name}`}
                                  title="Edit highlight, day, or tip"
                                  className="rounded-lg p-1.5 text-plum-500 transition hover:bg-lilac-100 hover:text-plum sm:p-1"
                                >
                                  <Edit3 className="h-3.5 w-3.5 sm:h-3 sm:w-3" />
                                </button>
                                <button
                                  type="button"
                                  onClick={(e) =>
                                    handleRemoveStop(day.dayNumber, idx, e)
                                  }
                                  aria-label={`Remove ${stop.name} from Day ${day.dayNumber}`}
                                  title="Remove from itinerary"
                                  className="rounded-lg p-1.5 text-plum-500 transition hover:bg-rose-soft hover:text-rose-ink sm:p-1"
                                >
                                  <Trash2 className="h-3.5 w-3.5 sm:h-3 sm:w-3" />
                                </button>
                              </div>
                            </div>

                            <p className="mt-1 break-words font-pearl text-[21px] font-normal italic leading-tight text-plum transition-colors group-hover:text-lavender-700 sm:text-[22px]">
                              {stop.name}
                            </p>
                            <p className="mt-0.5 flex items-center gap-1 text-[11px] text-plum-600">
                              <MapPin className="h-3 w-3 shrink-0 text-lavender" />
                              <span className="truncate">
                                {stop.neighborhood} · {stop.category}
                              </span>
                            </p>
                            <p className="mt-1.5 text-xs leading-relaxed text-plum-700">
                              {stop.tip}
                            </p>
                            <p className="mt-1.5 flex items-center gap-1.5 text-[11px] font-medium text-lavender-700">
                              <Footprints className="h-3 w-3 shrink-0" />
                              <span>{stop.transitNote}</span>
                            </p>

                            {(() => {
                              const linkedPearl = pearls.find(
                                (p) => p.id === stop.pearlId
                              );
                              const pastedUrl =
                                linkedPearl?.sourceUrl ||
                                extractFirstUrl(linkedPearl?.sourceNote);
                              const mapsUrl = buildSinglePinGoogleMapsUrl(
                                stop.name,
                                stop.lat,
                                stop.lng,
                                stop.neighborhood || projectBrief.destination
                              );

                              return (
                                <div className="mt-2.5 flex flex-wrap items-center gap-1.5">
                                  <a
                                    href={mapsUrl}
                                    target="_blank"
                                    rel="noopener noreferrer"
                                    onClick={(e) => e.stopPropagation()}
                                    className="inline-flex items-center gap-1 rounded-full border border-lilac-200 bg-lilac-50 px-2.5 py-1 text-[10px] font-bold text-plum hover:border-lavender hover:bg-lilac-100"
                                  >
                                    <MapPin className="h-2.5 w-2.5 text-lavender" />
                                    Google Maps
                                    <ExternalLink className="h-2.5 w-2.5 opacity-70" />
                                  </a>
                                  {pastedUrl && (
                                    <a
                                      href={pastedUrl}
                                      target="_blank"
                                      rel="noopener noreferrer"
                                      onClick={(e) => e.stopPropagation()}
                                      className="inline-flex items-center gap-1 rounded-full bg-rose-soft/65 px-2.5 py-1 text-[10px] font-bold text-rose-ink hover:bg-rose-soft"
                                    >
                                      <Link2 className="h-2.5 w-2.5" />
                                      {getSourceLinkLabel(pastedUrl)}
                                      <ExternalLink className="h-2.5 w-2.5 opacity-70" />
                                    </a>
                                  )}
                                </div>
                              );
                            })()}
                          </div>
                        </div>
                      );
                    })}
                  </div>
                )}
              </div>
            );
          })}

          {/* Add Another Day Button */}
          {itinerary.days.length < 7 && (
            <button
              type="button"
              onClick={handleAddDay}
              className="flex min-h-[42px] w-full items-center justify-center gap-1.5 rounded-2xl border border-dashed border-lilac-300 bg-white/80 py-2.5 text-xs font-bold text-plum-700 transition hover:border-lavender hover:bg-lilac-50 hover:text-lavender-700"
            >
              <Plus className="h-3.5 w-3.5 text-lavender" />
              Add Day {itinerary.days.length + 1}
            </button>
          )}
        </div>
      )}
    </div>
  );
}
