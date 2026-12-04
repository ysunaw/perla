"use client";

import React, { useEffect, useState } from "react";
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

const ACCENT_OPTIONS: ProjectAccent[] = [
  "violet",
  "magenta",
  "lime",
  "tangerine",
  "cyan",
];

const FLEXIBLE_WINDOWS = [
  "Anytime",
  "Spring 2026",
  "Summer 2026",
  "Autumn 2026",
  "Winter 2026",
  "Spring 2027",
];

const QUICK_FLEX_DAYS = [2, 3, 4, 5, 7, 10];

function addDaysIso(startIso: string, deltaDays: number): string {
  const base = startIso ? new Date(`${startIso}T12:00:00`) : new Date();
  if (Number.isNaN(base.getTime())) return startIso;
  base.setDate(base.getDate() + deltaDays);
  return base.toISOString().slice(0, 10);
}

interface ProjectFormModalProps {
  open: boolean;
  mode: "create" | "edit";
  initialProject?: TravelProject | null;
  onClose: () => void;
  onSubmit: (values: CreateProjectInput) => void;
}

export function ProjectFormModal({
  open,
  mode,
  initialProject,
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

  if (!open) return null;

  const handlePinHotel = async () => {
    const q = hotelQuery.trim();
    if (!q || isFindingHotel) return;
    setIsFindingHotel(true);
    try {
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
        setPinnedHotel({
          ...data.detectedHotel,
          notes: hotelNotes.trim() || data.detectedHotel.notes,
        });
        setHotelQuery(data.detectedHotel.name);
      }
    } finally {
      setIsFindingHotel(false);
    }
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim()) return;
    const finalHotel: HotelStay | null = pinnedHotel
      ? {
          ...pinnedHotel,
          notes: hotelNotes.trim() || pinnedHotel.notes,
        }
      : null;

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

        <form onSubmit={handleSubmit} className="space-y-4 p-6">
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
              <div className="mt-2 rounded-2xl border border-lilac-200 bg-lilac-50/90 p-4 shadow-soft">
                {/* Mode Toggle: Exact Dates vs Flexible */}
                <div className="mb-3.5 grid grid-cols-2 gap-1.5 rounded-full border border-lilac-200 bg-white p-1">
                  <button
                    type="button"
                    onClick={() => setDateMode("exact")}
                    className={`rounded-full py-1.5 text-xs font-semibold transition ${
                      dateMode === "exact"
                        ? "bg-lavender text-white shadow-soft-sm"
                        : "text-plum-600 hover:text-plum"
                    }`}
                  >
                    Input Exact Dates
                  </button>
                  <button
                    type="button"
                    onClick={() => setDateMode("flexible")}
                    className={`rounded-full py-1.5 text-xs font-semibold transition ${
                      dateMode === "flexible"
                        ? "bg-lavender text-white shadow-soft-sm"
                        : "text-plum-600 hover:text-plum"
                    }`}
                  >
                    My Dates Are Flexible
                  </button>
                </div>

                {dateMode === "exact" ? (
                  <div className="space-y-3">
                    <div className="grid grid-cols-2 gap-3">
                      <div>
                        <label
                          htmlFor="proj-start"
                          className="mb-1 block text-[11px] font-semibold text-plum-600"
                        >
                          Start Date
                        </label>
                        <input
                          id="proj-start"
                          type="date"
                          value={startDate}
                          onChange={(e) => {
                            const nextStart = e.target.value;
                            setStartDate(nextStart);
                            if (endDate && nextStart > endDate) {
                              setEndDate(addDaysIso(nextStart, 3));
                            }
                          }}
                          className="w-full rounded-xl border border-lilac-200 bg-white px-3 py-2 font-mono text-xs text-plum focus:border-lavender focus:outline-none"
                        />
                      </div>
                      <div>
                        <label
                          htmlFor="proj-end"
                          className="mb-1 block text-[11px] font-semibold text-plum-600"
                        >
                          End Date
                        </label>
                        <input
                          id="proj-end"
                          type="date"
                          min={startDate || undefined}
                          value={endDate}
                          onChange={(e) => setEndDate(e.target.value)}
                          className="w-full rounded-xl border border-lilac-200 bg-white px-3 py-2 font-mono text-xs text-plum focus:border-lavender focus:outline-none"
                        />
                      </div>
                    </div>

                    <div className="flex flex-wrap items-center gap-1.5">
                      <span className="text-[11px] text-plum-600">Quick range:</span>
                      {[
                        { label: "Weekend (3d)", delta: 2 },
                        { label: "5 Days", delta: 4 },
                        { label: "1 Week", delta: 6 },
                      ].map((preset) => (
                        <button
                          key={preset.label}
                          type="button"
                          onClick={() =>
                            setEndDate(addDaysIso(startDate, preset.delta))
                          }
                          className="rounded-full border border-lilac-200 bg-white px-2.5 py-0.5 text-[11px] font-medium text-plum-700 transition hover:border-lavender hover:bg-lilac-100"
                        >
                          {preset.label}
                        </button>
                      ))}
                    </div>
                  </div>
                ) : (
                  <div className="space-y-3">
                    <div>
                      <div className="mb-1.5 flex items-center justify-between">
                        <label
                          htmlFor="proj-flex-days"
                          className="text-[11px] font-semibold text-plum-700"
                        >
                          How many days do you plan to be there?
                        </label>
                        <span className="rounded-full bg-white px-2.5 py-0.5 font-mono text-[11px] font-medium text-lavender-700">
                          {flexibleDays} {flexibleDays === 1 ? "day" : "days"}
                        </span>
                      </div>

                      <div className="flex flex-wrap items-center gap-1.5">
                        {QUICK_FLEX_DAYS.map((d) => (
                          <button
                            key={d}
                            type="button"
                            onClick={() => setFlexibleDays(d)}
                            className={`rounded-full border px-3 py-1 font-mono text-xs font-medium transition ${
                              flexibleDays === d
                                ? "border-lavender bg-lavender text-white shadow-soft-sm"
                                : "border-lilac-200 bg-white text-plum-700 hover:border-lavender"
                            }`}
                          >
                            {d}d
                          </button>
                        ))}
                        <select
                          id="proj-flex-days"
                          aria-label="Exact number of flexible days"
                          value={flexibleDays}
                          onChange={(e) =>
                            setFlexibleDays(Number(e.target.value))
                          }
                          className="rounded-full border border-lilac-200 bg-white px-3 py-1 font-mono text-xs text-plum focus:border-lavender focus:outline-none"
                        >
                          {Array.from({ length: 14 }, (_, i) => i + 1).map(
                            (d) => (
                              <option key={d} value={d}>
                                {d} {d === 1 ? "day" : "days"}
                              </option>
                            )
                          )}
                        </select>
                      </div>
                    </div>

                    <div>
                      <label
                        htmlFor="proj-flex-window"
                        className="mb-1 block text-[11px] font-semibold text-plum-600"
                      >
                        Approximate season or window (optional)
                      </label>
                      <select
                        id="proj-flex-window"
                        value={flexibleWindow}
                        onChange={(e) => setFlexibleWindow(e.target.value)}
                        className="w-full rounded-xl border border-lilac-200 bg-white px-3 py-2 text-xs font-medium text-plum focus:border-lavender focus:outline-none"
                      >
                        {FLEXIBLE_WINDOWS.map((win) => (
                          <option key={win} value={win}>
                            {win}
                          </option>
                        ))}
                      </select>
                    </div>
                  </div>
                )}

                <div className="mt-3.5 flex justify-end">
                  <button
                    type="button"
                    onClick={() => setDateDropdownOpen(false)}
                    className="rounded-full bg-plum px-3.5 py-1 text-[11px] font-semibold text-white transition hover:bg-lavender"
                  >
                    Done
                  </button>
                </div>
              </div>
            )}
          </div>

          {/* Hotel / Home Base (Optional) */}
          <div className="rounded-2xl border border-lilac-200 bg-butter-soft/35 p-3.5">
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
              Pin where you’re staying so PERLA recommends nearby gems and
              prioritizes convenient routes.
            </p>
            <div className="flex gap-2">
              <input
                id="proj-hotel"
                type="text"
                value={hotelQuery}
                onChange={(e) => setHotelQuery(e.target.value)}
                placeholder="e.g. TRUNK Hotel Shibuya, or paste a Maps link"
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
        </form>
      </div>
    </div>
  );
}
