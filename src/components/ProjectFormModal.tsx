"use client";

import React, { useEffect, useRef, useState } from "react";
import {
  BedDouble,
  Calendar,
  ChevronDown,
  Compass,
  FileText,
  Loader2,
  MapPin,
  Sparkles,
  X,
} from "lucide-react";
import {
  computeTripDays,
  DateMode,
  formatDateRange,
  HotelStay,
  PROJECT_ACCENTS,
  ProjectAccent,
  TravelProject,
} from "@/types/perla";
import { CreateProjectInput } from "@/hooks/useTravelProjects";
import {
  CITY_STAMP_OPTIONS,
  CityStampIcon,
  CityStampId,
  inferCityStampId,
  resolveCityStampId,
} from "./CityStampIcon";
import { askTravelAgentApi } from "@/lib/apiClient";
import {
  extractUrlFromText,
  ResolvedPlaceHint,
  searchPlaces,
} from "@/lib/urlResolver";
import { DateRangePicker } from "./DateRangePicker";

const ACCENT_OPTIONS: ProjectAccent[] = [
  "violet",
  "magenta",
  "lime",
  "tangerine",
  "cyan",
];

interface ProjectFormModalProps {
  open: boolean;
  mode: "create" | "edit";
  initialProject?: TravelProject | null;
  tourStep?: number;
  onTourNext?: () => void;
  onTourPrev?: () => void;
  onTourEnd?: () => void;
  onClose: () => void;
  onSubmit: (values: CreateProjectInput) => void;
}

const MODAL_TOUR_TIPS: Record<
  number,
  { title: string; body: string; ctaLabel: string }
> = {
  2: {
    title: "Name your trip & pick dates",
    body: "Give your trip folder a title and destination — perla auto-picks a matching city stamp. Click the date bar to choose exact calendar dates or type flexible days.",
    ctaLabel: "Next: Hotel Base",
  },
  3: {
    title: "Pin your hotel / home base",
    body: "Start typing your hotel name to pick from live search results (or paste a Google Maps link). perla uses this pin to rank nearby spots and morning walk times.",
    ctaLabel: "Next: Vibe & Launch",
  },
  4: {
    title: "Add neighborhoods, vibe & launch",
    body: "Jot down neighborhoods and your trip mood, pick a pastel folder tint, then click Create Folder & Open Map to start dropping links and weaving your days!",
    ctaLabel: "Got it — start typing!",
  },
};

export function ProjectFormModal({
  open,
  mode,
  initialProject,
  tourStep = 0,
  onTourNext,
  onTourPrev,
  onTourEnd,
  onClose,
  onSubmit,
}: ProjectFormModalProps) {
  const [name, setName] = useState("");
  const [destination, setDestination] = useState("");
  const [placesToGo, setPlacesToGo] = useState("");
  const [dateMode, setDateMode] = useState<DateMode>("exact");
  const [startDate, setStartDate] = useState("2026-07-10");
  const [endDate, setEndDate] = useState("2026-07-14");
  const [flexibleDays, setFlexibleDays] = useState<number>(4);
  const [flexibleWindow, setFlexibleWindow] = useState<string>("Anytime");
  const [dateDropdownOpen, setDateDropdownOpen] = useState(false);
  const [hotelQuery, setHotelQuery] = useState("");
  const [hotelNotes, setHotelNotes] = useState("");
  const [pinnedHotel, setPinnedHotel] = useState<HotelStay | null>(null);
  const [isFindingHotel, setIsFindingHotel] = useState(false);
  const [hotelSuggestions, setHotelSuggestions] = useState<ResolvedPlaceHint[]>(
    []
  );
  const [hotelError, setHotelError] = useState<string | null>(null);
  const basicsSectionRef = useRef<HTMLDivElement>(null);
  const hotelSectionRef = useRef<HTMLDivElement>(null);
  const vibeSectionRef = useRef<HTMLDivElement>(null);

  // Smoothly scroll the spotlighted modal section into view during the walkthrough
  useEffect(() => {
    if (!open || !tourStep) return;
    const target =
      tourStep === 2
        ? basicsSectionRef.current
        : tourStep === 3
          ? hotelSectionRef.current
          : tourStep === 4
            ? vibeSectionRef.current
            : null;
    target?.scrollIntoView({ behavior: "smooth", block: "nearest" });
  }, [open, tourStep]);
  const [instructions, setInstructions] = useState("");
  const [accent, setAccent] = useState<ProjectAccent>("violet");
  const [stampId, setStampId] = useState<CityStampId>("oyster");
  const [manuallyPickedStamp, setManuallyPickedStamp] = useState(false);

  useEffect(() => {
    if (!open) return;
    setDateDropdownOpen(false);
    if (mode === "edit" && initialProject) {
      setName(initialProject.name);
      setDestination(initialProject.destination);
      setPlacesToGo(initialProject.placesToGo);
      setDateMode(initialProject.dateMode || "exact");
      setStartDate(initialProject.startDate || "2026-07-10");
      setEndDate(initialProject.endDate || "2026-07-14");
      setFlexibleDays(initialProject.flexibleDays || 4);
      setFlexibleWindow(initialProject.flexibleWindow || "Anytime");
      setPinnedHotel(initialProject.hotel || null);
      setHotelQuery(initialProject.hotel?.name || "");
      setHotelNotes(initialProject.hotel?.notes || "");
      setInstructions(initialProject.instructions);
      setAccent(initialProject.accent);
      setStampId(
        resolveCityStampId(
          initialProject.emoji,
          initialProject.destination,
          initialProject.name
        )
      );
      setManuallyPickedStamp(true);
    } else {
      setName("");
      setDestination("");
      setPlacesToGo("");
      setDateMode("exact");
      setStartDate("2026-07-10");
      setEndDate("2026-07-14");
      setFlexibleDays(4);
      setFlexibleWindow("Anytime");
      setPinnedHotel(null);
      setHotelQuery("");
      setHotelNotes("");
      setInstructions("");
      setAccent("violet");
      setStampId("oyster");
      setManuallyPickedStamp(false);
    }
  }, [open, mode, initialProject]);

  // Automatically personalize the city stamp as the user types a destination/name
  useEffect(() => {
    if (!open || manuallyPickedStamp) return;
    const inferred = inferCityStampId(destination, name);
    setStampId(inferred);
  }, [destination, name, open, manuallyPickedStamp]);

  // Live hotel autocomplete search via OpenStreetMap Nominatim
  useEffect(() => {
    if (!open) {
      setHotelSuggestions([]);
      setHotelError(null);
      return;
    }
    const q = hotelQuery.trim();
    if (
      q.length < 3 ||
      extractUrlFromText(q) ||
      (pinnedHotel && pinnedHotel.name.toLowerCase() === q.toLowerCase())
    ) {
      setHotelSuggestions([]);
      return;
    }

    let cancelled = false;
    const timer = window.setTimeout(async () => {
      const results = await searchPlaces(q, destination || undefined, 5);
      if (!cancelled) {
        setHotelSuggestions(results);
      }
    }, 350);

    return () => {
      cancelled = true;
      window.clearTimeout(timer);
    };
  }, [open, hotelQuery, destination, pinnedHotel]);

  if (!open) return null;

  const selectHotelSuggestion = (item: ResolvedPlaceHint) => {
    if (item.lat === undefined || item.lng === undefined) return;
    const resolved: HotelStay = {
      name: item.name || hotelQuery.trim(),
      neighborhood: item.neighborhood || destination.split(",")[0] || "",
      address: item.address,
      lat: item.lat,
      lng: item.lng,
      notes: hotelNotes.trim() || undefined,
    };
    setPinnedHotel(resolved);
    setHotelQuery(resolved.name);
    setHotelSuggestions([]);
    setHotelError(null);
  };

  const resolveHotelFromQuery = async (
    queryText: string
  ): Promise<HotelStay | null> => {
    const q = queryText.trim();
    if (!q) return null;
    setIsFindingHotel(true);
    setHotelError(null);
    setHotelSuggestions([]);
    try {
      const hasUrl = Boolean(extractUrlFromText(q));

      // For plain hotel names, hit live Nominatim search first so any real hotel resolves accurately
      if (!hasUrl) {
        const directMatches = await searchPlaces(q, destination || undefined, 3);
        const top = directMatches[0];
        if (top && top.lat !== undefined && top.lng !== undefined) {
          const resolved: HotelStay = {
            name: top.name || q,
            neighborhood: top.neighborhood || destination.split(",")[0] || "",
            address: top.address,
            lat: top.lat,
            lng: top.lng,
            notes: hotelNotes.trim() || undefined,
          };
          setPinnedHotel(resolved);
          setHotelQuery(resolved.name);
          return resolved;
        }
      }

      // For pasted Google Maps links (including maps.app.goo.gl) or fallback AI resolution
      const data = await askTravelAgentApi({
        message: `My hotel is ${q}`,
        history: [],
        pearls: [],
        projectBrief: {
          name: name || "Trip",
          destination: destination || "Tokyo",
          placesToGo: placesToGo || "",
          startDate,
          endDate,
          instructions,
        },
      });
      if (data.detectedHotel) {
        const resolved: HotelStay = {
          ...data.detectedHotel,
          notes: hotelNotes.trim() || data.detectedHotel.notes,
        };
        setPinnedHotel(resolved);
        setHotelQuery(resolved.name);
        return resolved;
      }
      setHotelError(
        "Couldn't find that hotel yet — try adding the city name or pasting its Google Maps link."
      );
      return null;
    } catch {
      setHotelError("Hotel lookup timed out — please try again.");
      return null;
    } finally {
      setIsFindingHotel(false);
    }
  };

  const handlePinHotel = async () => {
    if (!hotelQuery.trim() || isFindingHotel) return;
    await resolveHotelFromQuery(hotelQuery);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim() || isFindingHotel) return;

    let finalHotel: HotelStay | null = pinnedHotel
      ? {
          ...pinnedHotel,
          notes: hotelNotes.trim() || pinnedHotel.notes,
        }
      : null;

    // Auto-pin the hotel if the user typed a hotel name/link and hit Save directly
    if (
      hotelQuery.trim() &&
      (!finalHotel || finalHotel.name.toLowerCase() !== hotelQuery.trim().toLowerCase())
    ) {
      const autoResolved = await resolveHotelFromQuery(hotelQuery);
      if (autoResolved) finalHotel = autoResolved;
    }

    onSubmit({
      name: name.trim(),
      destination: destination.trim() || name.trim(),
      placesToGo: placesToGo.trim(),
      dateMode,
      startDate: dateMode === "exact" ? startDate : "",
      endDate: dateMode === "exact" ? endDate : "",
      flexibleDays: dateMode === "flexible" ? flexibleDays : undefined,
      flexibleWindow: dateMode === "flexible" ? flexibleWindow : undefined,
      hotel: finalHotel,
      instructions: instructions.trim(),
      accent,
      emoji: stampId,
    });
  };

  const currentAccent = PROJECT_ACCENTS[accent];
  const computedDays = computeTripDays(
    startDate,
    endDate,
    dateMode,
    flexibleDays
  );
  const formattedSummary = formatDateRange(
    startDate,
    endDate,
    dateMode,
    flexibleDays,
    flexibleWindow
  );

  return (
    <div
      className="fixed inset-0 z-[1000] flex items-center justify-center bg-plum/30 p-4 backdrop-blur-sm"
      role="dialog"
      aria-modal="true"
      aria-label={mode === "create" ? "New Travel Project" : "Edit Travel Project"}
    >
      <div className="relative max-h-[92vh] w-full max-w-xl overflow-y-auto rounded-3xl border border-lilac-200 bg-white shadow-soft-hover">
        {/* Soft pastel header */}
        <div
          className={`flex items-center justify-between border-b px-6 py-4 ${currentAccent.bg} ${currentAccent.border} ${currentAccent.text}`}
        >
          <div className="flex items-center gap-3">
            <span className="flex h-11 w-11 items-center justify-center rounded-2xl bg-white/90 shadow-soft-sm">
              <CityStampIcon
                stamp={stampId}
                destination={destination}
                name={name}
                size={32}
              />
            </span>
            <div>
              <span className="text-[11px] font-semibold opacity-75">
                {mode === "create" ? "New Travel Folder" : "Edit Trip Brief"}
              </span>
              <h2 className="font-display text-xl font-medium leading-tight">
                {mode === "create"
                  ? "Start a Travel Plan"
                  : "Update Dates & Brief"}
              </h2>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close modal"
            className="flex h-8 w-8 items-center justify-center rounded-full bg-white/80 text-plum transition hover:bg-white"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {/* Sticky Interactive Walkthrough Tooltip Card (Steps 2–4) */}
        {tourStep >= 2 && tourStep <= 4 && MODAL_TOUR_TIPS[tourStep] && (
          <div className="sticky top-0 z-20 border-b border-lavender/25 bg-plum px-5 py-3.5 text-white shadow-soft">
            <div className="flex items-start justify-between gap-3">
              <div className="min-w-0">
                <div className="mb-1 flex items-center gap-2">
                  <span className="rounded-full bg-white/15 px-2 py-0.5 font-mono text-[10px] font-medium text-lilac-200">
                    Step {tourStep} of 4
                  </span>
                  <div className="flex items-center gap-1">
                    {[1, 2, 3, 4].map((n) => (
                      <span
                        key={n}
                        className={`h-1.5 rounded-full transition-all ${
                          n === tourStep
                            ? "w-4 bg-white"
                            : n < tourStep
                              ? "w-1.5 bg-lilac-300"
                              : "w-1.5 bg-white/25"
                        }`}
                      />
                    ))}
                  </div>
                </div>
                <p className="font-display text-xl font-normal leading-snug text-white">
                  {MODAL_TOUR_TIPS[tourStep].title}
                </p>
                <p className="mt-0.5 text-xs leading-relaxed text-lilac-100/90">
                  {MODAL_TOUR_TIPS[tourStep].body}
                </p>
              </div>
              <button
                type="button"
                onClick={onTourEnd}
                aria-label="Close tour"
                className="shrink-0 rounded-full p-1 text-lilac-200 transition hover:bg-white/10 hover:text-white"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
            <div className="mt-3 flex items-center justify-between gap-2">
              <button
                type="button"
                onClick={onTourPrev}
                className="rounded-full border border-white/20 px-3 py-1 text-[11px] font-semibold text-lilac-100 transition hover:bg-white/10"
              >
                ← Back
              </button>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={onTourEnd}
                  className="text-[11px] font-medium text-lilac-200 hover:text-white"
                >
                  Skip
                </button>
                <button
                  type="button"
                  onClick={tourStep === 4 ? onTourEnd : onTourNext}
                  className="rounded-full bg-white px-3.5 py-1.5 text-[11px] font-bold text-plum shadow-soft-sm transition hover:bg-lilac-100"
                >
                  {MODAL_TOUR_TIPS[tourStep].ctaLabel}
                </button>
              </div>
            </div>
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-4 p-6">
          {/* Name + Destination + Dates (Step 2 Spotlight) */}
          <div
            ref={basicsSectionRef}
            className={`space-y-4 rounded-2xl transition-all ${
              tourStep === 2
                ? "bg-lilac-50/70 p-3 ring-2 ring-lavender ring-offset-2"
                : ""
            }`}
          >
          {/* Name + Destination */}
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <div>
              <label
                htmlFor="proj-name"
                className="mb-1 flex items-center gap-1.5 text-xs font-semibold text-plum-700"
              >
                <Sparkles className="h-3.5 w-3.5 text-lavender" />
                Project Name *
              </label>
              <input
                id="proj-name"
                type="text"
                required
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="e.g. Kyoto Matcha & Shrines"
                className="w-full rounded-2xl border border-lilac-200 bg-lilac-50/60 px-3.5 py-2.5 text-sm text-plum placeholder:text-plum-400 focus:border-lavender focus:bg-white focus:outline-none focus:ring-2 focus:ring-lavender/15"
              />
            </div>

            <div>
              <label
                htmlFor="proj-dest"
                className="mb-1 flex items-center gap-1.5 text-xs font-semibold text-plum-700"
              >
                <Compass className="h-3.5 w-3.5 text-rose-accent" />
                City / Region *
              </label>
              <input
                id="proj-dest"
                type="text"
                required
                value={destination}
                onChange={(e) => setDestination(e.target.value)}
                placeholder="e.g. Kyoto, Japan"
                className="w-full rounded-2xl border border-lilac-200 bg-lilac-50/60 px-3.5 py-2.5 text-sm text-plum placeholder:text-plum-400 focus:border-lavender focus:bg-white focus:outline-none focus:ring-2 focus:ring-lavender/15"
              />
            </div>
          </div>

          {/* Dropdown Selection for Date Range OR Flexible Days */}
          <div className="relative">
            <span className="mb-1 flex items-center gap-1.5 text-xs font-semibold text-plum-700">
              <Calendar className="h-3.5 w-3.5 text-lavender" />
              Travel Dates &amp; Trip Length
            </span>

            <button
              type="button"
              onClick={() => setDateDropdownOpen((o) => !o)}
              aria-expanded={dateDropdownOpen}
              className="flex w-full items-center justify-between gap-2 rounded-2xl border border-lilac-200 bg-lilac-50/60 px-3.5 py-2.5 text-left transition hover:border-lavender hover:bg-white focus:border-lavender focus:outline-none focus:ring-2 focus:ring-lavender/15"
            >
              <div className="flex flex-wrap items-center gap-2">
                <span className="rounded-full bg-lilac-200/80 px-2.5 py-0.5 text-[10px] font-semibold text-plum">
                  {dateMode === "flexible" ? "Flexible" : "Exact Dates"}
                </span>
                <span className="font-mono text-xs text-plum">
                  {formattedSummary}
                </span>
                {dateMode === "exact" && (
                  <span className="rounded-full bg-white px-2 py-0.5 font-mono text-[10px] text-plum-600">
                    {computedDays}d
                  </span>
                )}
              </div>
              <ChevronDown
                className={`h-4 w-4 shrink-0 text-plum-600 transition-transform ${
                  dateDropdownOpen ? "rotate-180" : ""
                }`}
              />
            </button>

            {dateDropdownOpen && (
              <div className="mt-2">
                <DateRangePicker
                  value={{
                    dateMode,
                    startDate,
                    endDate,
                    flexibleDays,
                    flexibleWindow,
                  }}
                  onChange={(next) => {
                    setDateMode(next.dateMode);
                    setStartDate(next.startDate);
                    setEndDate(next.endDate);
                    setFlexibleDays(next.flexibleDays);
                    setFlexibleWindow(next.flexibleWindow);
                  }}
                  onDone={() => setDateDropdownOpen(false)}
                />
              </div>
            )}
          </div>

          </div>

          {/* Hotel / Home Base (Optional) (Step 3 Spotlight) */}
          <div
            ref={hotelSectionRef}
            className={`rounded-2xl border border-lilac-200 bg-butter-soft/35 p-3.5 transition-all ${
              tourStep === 3 ? "ring-2 ring-lavender ring-offset-2" : ""
            }`}
          >
            <div className="mb-1.5 flex items-center justify-between">
              <label
                htmlFor="proj-hotel"
                className="flex items-center gap-1.5 text-xs font-bold text-plum"
              >
                <BedDouble className="h-3.5 w-3.5 text-butter-ink" />
                Hotel / Home Base (Optional)
              </label>
              {pinnedHotel && (
                <button
                  type="button"
                  onClick={() => {
                    setPinnedHotel(null);
                    setHotelQuery("");
                    setHotelNotes("");
                  }}
                  className="text-[11px] font-semibold text-plum-600 hover:text-rose-ink"
                >
                  Clear
                </button>
              )}
            </div>
            <p className="mb-2 text-[11px] text-plum-600">
              Search any hotel name or paste a Google Maps link — perla dynamically
              updates distances, routes, and nearby picks around it.
            </p>
            <div className="relative">
              <div className="flex gap-2">
                <input
                  id="proj-hotel"
                  type="text"
                  value={hotelQuery}
                  onChange={(e) => {
                    setHotelQuery(e.target.value);
                    setHotelError(null);
                  }}
                  onKeyDown={(e) => {
                    if (e.key === "Enter") {
                      e.preventDefault();
                      handlePinHotel();
                    }
                  }}
                  placeholder="Type a hotel name (e.g. Park Hyatt Tokyo) or paste a Maps link"
                  className="flex-1 rounded-xl border border-lilac-200 bg-white px-3 py-2 text-xs text-plum placeholder:text-plum-400 focus:border-lavender focus:outline-none"
                />
                <button
                  type="button"
                  onClick={handlePinHotel}
                  disabled={!hotelQuery.trim() || isFindingHotel}
                  className="inline-flex shrink-0 items-center gap-1 rounded-xl bg-plum px-3 py-2 text-xs font-bold text-white transition hover:bg-lavender disabled:opacity-45"
                >
                  {isFindingHotel ? (
                    <Loader2 className="h-3.5 w-3.5 animate-spin" />
                  ) : (
                    <MapPin className="h-3.5 w-3.5" />
                  )}
                  Pin Hotel
                </button>
              </div>

              {/* Live Autocomplete Dropdown */}
              {hotelSuggestions.length > 0 && (
                <div className="mt-1.5 overflow-hidden rounded-2xl border border-lilac-200 bg-white shadow-soft">
                  {hotelSuggestions.map((item, idx) => (
                    <button
                      key={`${item.name}-${idx}`}
                      type="button"
                      onClick={() => selectHotelSuggestion(item)}
                      className="flex w-full items-start gap-2 border-b border-lilac-100 px-3 py-2 text-left transition last:border-b-0 hover:bg-lilac-50"
                    >
                      <MapPin className="mt-0.5 h-3.5 w-3.5 shrink-0 text-lavender" />
                      <div className="min-w-0">
                        <p className="truncate text-xs font-semibold text-plum">
                          {item.name}
                        </p>
                        {item.address && (
                          <p className="truncate text-[10px] text-plum-500">
                            {item.address}
                          </p>
                        )}
                      </div>
                    </button>
                  ))}
                </div>
              )}
            </div>
            {hotelError && (
              <p className="mt-1.5 text-[11px] font-medium text-rose-ink">
                {hotelError}
              </p>
            )}
            {pinnedHotel && (
              <div className="mt-2 space-y-1.5">
                <p className="flex items-center gap-1.5 text-[11px] font-semibold text-matcha-ink">
                  <Sparkles className="h-3 w-3" />
                  Pinned: {pinnedHotel.name}
                  {pinnedHotel.neighborhood
                    ? ` (${pinnedHotel.neighborhood})`
                    : ""}
                </p>
                <input
                  type="text"
                  value={hotelNotes}
                  onChange={(e) => setHotelNotes(e.target.value)}
                  placeholder="Optional hotel note (e.g. check-in 3pm, near Ginza line)"
                  className="w-full rounded-xl border border-lilac-200 bg-white/90 px-3 py-1.5 text-[11px] text-plum placeholder:text-plum-400 focus:border-lavender focus:outline-none"
                />
              </div>
            )}
          </div>

          {/* Places to go + Vibe + Launch (Step 4 Spotlight) */}
          <div
            ref={vibeSectionRef}
            className={`space-y-4 rounded-2xl transition-all ${
              tourStep === 4
                ? "bg-lilac-50/70 p-3 ring-2 ring-lavender ring-offset-2"
                : ""
            }`}
          >
          {/* Places to go */}
          <div>
            <label
              htmlFor="proj-places"
              className="mb-1 flex items-center gap-1.5 text-xs font-semibold text-plum-700"
            >
              <MapPin className="h-3.5 w-3.5 text-lavender" />
              Neighborhoods &amp; Places to Go
            </label>
            <input
              id="proj-places"
              type="text"
              value={placesToGo}
              onChange={(e) => setPlacesToGo(e.target.value)}
              placeholder="e.g. Gion, Arashiyama, Higashiyama, Nakagyo"
              className="w-full rounded-2xl border border-lilac-200 bg-lilac-50/60 px-3.5 py-2.5 text-sm text-plum placeholder:text-plum-400 focus:border-lavender focus:bg-white focus:outline-none focus:ring-2 focus:ring-lavender/15"
            />
          </div>

          {/* High-level Instructions */}
          <div>
            <label
              htmlFor="proj-instructions"
              className="mb-1 flex items-center gap-1.5 text-xs font-semibold text-plum-700"
            >
              <FileText className="h-3.5 w-3.5 text-lavender" />
              High-Level Brief &amp; Trip Instructions
            </label>
            <textarea
              id="proj-instructions"
              rows={3}
              value={instructions}
              onChange={(e) => setInstructions(e.target.value)}
              placeholder="Share the pace, dream cafes, stationery shops, or things to avoid so PERLA tailors your route and Hidden Pearls…"
              className="w-full resize-none rounded-2xl border border-lilac-200 bg-lilac-50/60 px-3.5 py-2.5 text-sm leading-relaxed text-plum placeholder:text-plum-400 focus:border-lavender focus:bg-white focus:outline-none focus:ring-2 focus:ring-lavender/15"
            />
          </div>

          {/* Pastel Folder Tint */}
          <div>
            <span className="mb-1.5 block text-xs font-semibold text-plum-700">
              Pastel Folder Tint
            </span>
            <div className="flex items-center gap-2">
              {ACCENT_OPTIONS.map((key) => {
                const active = accent === key;
                return (
                  <button
                    key={key}
                    type="button"
                    onClick={() => setAccent(key)}
                    title={PROJECT_ACCENTS[key].label}
                    className={`h-8 w-8 rounded-full border transition ${
                      PROJECT_ACCENTS[key].bg
                    } ${PROJECT_ACCENTS[key].border} ${
                      active
                        ? "scale-110 ring-2 ring-lavender ring-offset-2"
                        : "opacity-80 hover:opacity-100"
                    }`}
                  />
                );
              })}
            </div>
          </div>

          {/* Personalized City Icon Stamp Picker */}
          <div>
            <div className="mb-1.5 flex items-center justify-between">
              <span className="text-xs font-semibold text-plum-700">
                Personalized City Stamp
              </span>
              <span className="text-[11px] text-plum-400">
                Auto-matches city, or pick your favorite
              </span>
            </div>
            <div className="grid grid-cols-4 gap-2 sm:grid-cols-6">
              {CITY_STAMP_OPTIONS.map((opt) => {
                const active = stampId === opt.id;
                return (
                  <button
                    key={opt.id}
                    type="button"
                    onClick={() => {
                      setStampId(opt.id);
                      setManuallyPickedStamp(true);
                    }}
                    title={`${opt.label} (${opt.cityHint})`}
                    className={`flex flex-col items-center justify-center gap-1 rounded-2xl border px-1.5 py-2 transition ${
                      active
                        ? "border-lavender bg-lilac-100 shadow-soft-sm ring-1 ring-lavender/30"
                        : "border-lilac-200 bg-white hover:border-lilac-300 hover:bg-lilac-50"
                    }`}
                  >
                    <CityStampIcon stamp={opt.id} size={28} />
                    <span className="max-w-full truncate text-[10px] font-medium text-plum-700">
                      {opt.label}
                    </span>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Actions */}
          <div className="flex items-center justify-end gap-2.5 border-t border-lilac-100 pt-4">
            <button
              type="button"
              onClick={onClose}
              className="rounded-full border border-lilac-200 bg-white px-4 py-2 text-xs font-semibold text-plum-700 transition hover:bg-lilac-50"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="inline-flex items-center gap-1.5 rounded-full bg-lavender px-5 py-2.5 text-xs font-semibold text-white shadow-soft-sm transition hover:bg-lavender-700"
            >
              <Sparkles className="h-3.5 w-3.5" />
              {mode === "create"
                ? "Create Folder & Open Map"
                : "Save Changes"}
            </button>
          </div>
          </div>
        </form>
      </div>
    </div>
  );
}
