"use client";

import React, { useEffect, useMemo, useRef, useState } from "react";
import {
  ArrowUpRight,
  Check,
  Clock,
  Edit3,
  ExternalLink,
  Globe,
  Link2,
  Loader2,
  MapPin,
  NotebookPen,
  RefreshCw,
  RotateCcw,
  Search,
  Sparkles,
  Trash2,
  X,
} from "lucide-react";
import {
  Pearl,
  PearlCategory,
  PROJECT_ACCENTS,
  ProjectAccent,
  ProjectBrief,
} from "@/types/perla";
import { extractPearlApi, getSpotSuggestionsApi } from "@/lib/apiClient";
import {
  buildSinglePinGoogleMapsUrl,
  extractFirstUrl,
  getSourceLinkLabel,
} from "@/lib/exportTrip";
import {
  getDynamicSpotSuggestions,
  SpotSuggestion,
} from "@/lib/spotSuggestions";
import {
  getCategoryStampStyle,
  getCategorySwatchColor,
  HandDrawnUnderline,
} from "./JournalOrnaments";
import { JournalSelect } from "./JournalSelect";
import { PearlDetailView } from "./PearlDetailView";

const CATEGORIES: PearlCategory[] = [
  "Coffee & Tea",
  "Dining",
  "Culture & Art",
  "Hidden Gem",
  "Architecture",
  "Nightlife",
  "Nature & Parks",
  "Shopping & Craft",
];

const CATEGORY_SELECT_OPTIONS = CATEGORIES.map((cat) => ({
  value: cat,
  label: cat,
  swatchColor: getCategorySwatchColor(cat),
}));

interface PearlsTabProps {
  projectBrief: ProjectBrief;
  accent?: ProjectAccent;
  pearls: Pearl[];
  selectedPearlId: string | null;
  activePearlId?: string | null;
  canResetSeed: boolean;
  onSelectPearl: (pearl: Pearl) => void;
  onShowPearlOnMap?: (pearl: Pearl) => void;
  onOpenPearlDetail?: (pearl: Pearl | null) => void;
  onAddPearl: (pearl: Omit<Pearl, "id" | "createdAt">) => Pearl;
  onUpdatePearl: (
    id: string,
    patch: Partial<Omit<Pearl, "id" | "createdAt">>
  ) => void;
  onDeletePearl: (id: string) => void;
  onResetSeed: () => void;
  onAiModeDetected: (mode: "gemini" | "demo") => void;
}

function distanceKm(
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

export function PearlsTab({
  projectBrief,
  accent = "violet",
  pearls,
  selectedPearlId,
  activePearlId,
  canResetSeed,
  onSelectPearl,
  onShowPearlOnMap,
  onOpenPearlDetail,
  onAddPearl,
  onUpdatePearl,
  onDeletePearl,
  onResetSeed,
  onAiModeDetected,
}: PearlsTabProps) {
  const palette = PROJECT_ACCENTS[accent] || PROJECT_ACCENTS.violet;

  const [internalOpenId, setInternalOpenId] = useState<string | null>(null);
  const currentOpenPearlId =
    activePearlId !== undefined ? activePearlId : internalOpenId;

  const setOpenPearl = (pearl: Pearl | null) => {
    if (onOpenPearlDetail) {
      onOpenPearlDetail(pearl);
    } else {
      setInternalOpenId(pearl?.id || null);
    }
    if (pearl) {
      onSelectPearl(pearl);
    }
  };

  const [rawInput, setRawInput] = useState("");
  const [isShucking, setIsShucking] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [filterQuery, setFilterQuery] = useState("");
  const [sortNearestHotel, setSortNearestHotel] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [editDraft, setEditDraft] = useState<{
    name: string;
    neighborhood: string;
    category: string;
    estimatedDurationMins: string;
    vibeTags: string;
    summary: string;
    sourceUrl: string;
    websiteUrl: string;
  } | null>(null);

  // Dynamic, realistic Try recommendations state
  const [liveSuggestions, setLiveSuggestions] = useState<SpotSuggestion[]>([]);
  const [suggestionOffset, setSuggestionOffset] = useState(0);
  const [loadingSuggestions, setLoadingSuggestions] = useState(false);
  const shuckInputRef = useRef<HTMLTextAreaElement | null>(null);
  const lastFetchedDestRef = useRef<string>("");

  const { suggestions: quickSamples, hasMore, needsLiveDiscovery } = useMemo(
    () =>
      getDynamicSpotSuggestions({
        projectBrief,
        existingPearls: pearls,
        livePool: liveSuggestions,
        offset: suggestionOffset,
        count: 3,
      }),
    [projectBrief, pearls, liveSuggestions, suggestionOffset]
  );

  // Reset shuffle offset and live pool when destination changes
  useEffect(() => {
    setSuggestionOffset(0);
    setLiveSuggestions([]);
    lastFetchedDestRef.current = "";
  }, [projectBrief.destination]);

  // Auto-discover real local spots via backend when destination is outside built-in 25+ city catalog
  useEffect(() => {
    const dest = projectBrief.destination.trim();
    if (!dest || !needsLiveDiscovery) return;
    if (lastFetchedDestRef.current === dest.toLowerCase()) return;

    let cancelled = false;
    lastFetchedDestRef.current = dest.toLowerCase();
    setLoadingSuggestions(true);

    getSpotSuggestionsApi({
      destination: dest,
      placesToGo: projectBrief.placesToGo,
      instructions: projectBrief.instructions,
      existingNames: pearls.map((p) => p.name),
    })
      .then((found) => {
        if (!cancelled && found.length > 0) {
          setLiveSuggestions(found);
        }
      })
      .finally(() => {
        if (!cancelled) setLoadingSuggestions(false);
      });

    return () => {
      cancelled = true;
    };
  }, [
    needsLiveDiscovery,
    projectBrief.destination,
    projectBrief.placesToGo,
    projectBrief.instructions,
    pearls,
  ]);

  const handleShuffleSuggestions = async () => {
    if (hasMore) {
      setSuggestionOffset((prev) => prev + 3);
      return;
    }
    if (loadingSuggestions) return;
    setLoadingSuggestions(true);
    try {
      const fresh = await getSpotSuggestionsApi({
        destination: projectBrief.destination,
        placesToGo: projectBrief.placesToGo,
        instructions: projectBrief.instructions,
        existingNames: [
          ...pearls.map((p) => p.name),
          ...quickSamples.map((s) => s.label),
        ],
      });
      if (fresh.length > 0) {
        setLiveSuggestions((prev) => [...fresh, ...prev]);
        setSuggestionOffset(0);
      } else {
        setSuggestionOffset((prev) => prev + 1);
      }
    } finally {
      setLoadingSuggestions(false);
    }
  };

  const handleShuck = async (e?: React.FormEvent) => {
    e?.preventDefault();
    const trimmed = rawInput.trim();
    if (!trimmed || isShucking) return;

    setIsShucking(true);
    setError(null);

    try {
      const data = await extractPearlApi({
        text: trimmed,
        contextCity: projectBrief.destination,
        projectBrief,
      });

      if (data.aiMode) {
        onAiModeDetected(data.aiMode);
      }

      const created = onAddPearl({
        ...data.pearl,
        sourceNote: trimmed,
        sourceUrl: extractFirstUrl(trimmed),
      });
      setRawInput("");
      onSelectPearl(created);
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "Something went wrong while shucking this spot."
      );
    } finally {
      setIsShucking(false);
    }
  };

  const startEditing = (pearl: Pearl, e: React.MouseEvent) => {
    e.stopPropagation();
    setEditingId(pearl.id);
    setEditDraft({
      name: pearl.name,
      neighborhood: pearl.neighborhood,
      category: pearl.category,
      estimatedDurationMins: String(pearl.estimatedDurationMins),
      vibeTags: pearl.vibeTags.join(", "),
      summary: pearl.summary,
      sourceUrl: pearl.sourceUrl || extractFirstUrl(pearl.sourceNote) || "",
      websiteUrl: pearl.websiteUrl || "",
    });
  };

  const saveEdit = (id: string, e: React.FormEvent) => {
    e.preventDefault();
    e.stopPropagation();
    if (!editDraft) return;
    const duration = Math.max(
      15,
      Math.min(360, parseInt(editDraft.estimatedDurationMins, 10) || 60)
    );
    const tags = editDraft.vibeTags
      .split(",")
      .map((t) => t.trim())
      .filter(Boolean);

    onUpdatePearl(id, {
      name: editDraft.name.trim() || "Untitled Pearl",
      neighborhood: editDraft.neighborhood.trim() || projectBrief.destination,
      category: editDraft.category,
      estimatedDurationMins: duration,
      vibeTags: tags.length ? tags : ["Saved"],
      summary: editDraft.summary.trim(),
      sourceUrl: editDraft.sourceUrl.trim() || undefined,
      websiteUrl: editDraft.websiteUrl.trim() || undefined,
    });
    setEditingId(null);
    setEditDraft(null);
  };

  const filteredPearls = pearls
    .filter((p) => {
      if (!filterQuery.trim()) return true;
      const q = filterQuery.toLowerCase();
      return (
        p.name.toLowerCase().includes(q) ||
        p.neighborhood.toLowerCase().includes(q) ||
        p.category.toLowerCase().includes(q) ||
        p.vibeTags.some((t) => t.toLowerCase().includes(q))
      );
    })
    .sort((a, b) => {
      if (!sortNearestHotel || !projectBrief.hotel) return 0;
      return (
        distanceKm(projectBrief.hotel, a) - distanceKm(projectBrief.hotel, b)
      );
    });

  const openPearlIndex = currentOpenPearlId
    ? pearls.findIndex((p) => p.id === currentOpenPearlId)
    : -1;
  const openPearl = openPearlIndex >= 0 ? pearls[openPearlIndex] : null;

  if (openPearl) {
    return (
      <PearlDetailView
        pearl={openPearl}
        pearlNumber={openPearlIndex + 1}
        allPearls={pearls}
        projectBrief={projectBrief}
        accent={accent}
        onBack={() => setOpenPearl(null)}
        onShowOnMap={onShowPearlOnMap}
        onSelectOtherPearl={(other) => setOpenPearl(other)}
        onUpdatePearl={onUpdatePearl}
        onAddPearl={onAddPearl}
        onDeletePearl={onDeletePearl}
        onAiModeDetected={onAiModeDetected}
      />
    );
  }

  return (
    <div className="flex flex-col gap-5 pb-6">
      {/* Add a Spot — Flat 2D Taped Cotton-Paper Clipping Coherent with Home Page */}
      <form
        onSubmit={handleShuck}
        className="relative mt-1.5 rounded-2xl border-[1.5px] border-plum/70 bg-paper-cream p-4 pt-5 shadow-[4px_4px_0_0_rgba(38,22,62,0.09)]"
      >
        <div
          aria-hidden="true"
          className="perla-notebook-grain pointer-events-none absolute inset-0 rounded-2xl"
        />
        {/* Patterned Flat 2D Masking Tape */}
        <span
          aria-hidden="true"
          className={`perla-tape-flat ${palette.tapeBg} ${palette.tapePattern} pointer-events-none absolute -top-2.5 left-6 h-4 w-20 -rotate-2`}
        />

        <div className="relative mb-2 flex flex-wrap items-center justify-between gap-1.5">
          <label
            htmlFor="shuck-input"
            className="flex items-center gap-1.5 text-xs font-semibold text-plum"
          >
            <Sparkles
              className="h-3.5 w-3.5 shrink-0"
              style={{ color: palette.inkAccent }}
            />
            <span className="perla-highlight-theme font-handwritten text-[calc(19px*var(--perla-hw-scale))] leading-[1.2] text-plum">
              Add a Spot
            </span>
          </label>
          <span className="font-mono text-[9.5px] uppercase tracking-[0.12em] text-plum-400">
            Maps link · IG · note
          </span>
        </div>

        <textarea
          ref={shuckInputRef}
          id="shuck-input"
          rows={3}
          value={rawInput}
          onChange={(e) => setRawInput(e.target.value)}
          placeholder={`Paste a Google Maps link, IG/TikTok caption, or field note for ${projectBrief.destination}…`}
          className="relative w-full resize-none rounded-xl border-[1.5px] border-plum/30 bg-paper px-3.5 py-2.5 font-typewriter text-[12px] leading-[1.6] text-plum placeholder:text-plum-400 shadow-[inset_0_1px_0_rgba(255,255,255,0.8)] transition focus:border-plum focus:bg-white focus:outline-none"
        />

        {/* Dynamic & Realistic Try Recommendations */}
        <div className="relative mt-2.5 flex flex-wrap items-center gap-1.5">
          <span className="font-handwritten text-[calc(15px*var(--perla-hw-scale))] leading-none text-plum-600">
            Try:
          </span>
          {quickSamples.map((sample) => (
            <button
              key={sample.label}
              type="button"
              title={`${sample.neighborhood} · ${sample.category}`}
              onClick={() => {
                setRawInput(sample.text);
                shuckInputRef.current?.focus();
              }}
              className="inline-flex max-w-full items-center gap-1.5 rounded-lg border border-plum/25 bg-paper px-2.5 py-1 text-[11px] font-medium text-plum-800 shadow-[1.5px_1.5px_0_0_rgba(38,22,62,0.06)] transition hover:-translate-y-0.5 hover:border-plum hover:bg-white hover:text-plum sm:py-0.5"
            >
              <span
                aria-hidden="true"
                className="h-2 w-2 shrink-0 rounded-full border border-plum/40"
                style={{
                  backgroundColor: getCategorySwatchColor(sample.category),
                }}
              />
              <span className="truncate">{sample.label}</span>
            </button>
          ))}
          <button
            type="button"
            onClick={handleShuffleSuggestions}
            disabled={loadingSuggestions}
            title={`Show fresh local recommendations in ${projectBrief.destination}`}
            aria-label="Shuffle spot suggestions"
            className="inline-flex items-center gap-1 rounded-lg border border-dashed border-plum/30 bg-transparent px-2 py-1 text-[10.5px] font-medium text-plum-600 transition hover:border-plum hover:bg-paper hover:text-plum disabled:opacity-50 sm:py-0.5"
          >
            <RefreshCw
              className={`h-2.5 w-2.5 ${loadingSuggestions ? "animate-spin" : ""}`}
            />
            <span>more</span>
          </button>
        </div>

        {error && (
          <div className="relative mt-3 rounded-xl border border-rose-ink/35 bg-rose-soft/70 px-3 py-2 text-xs text-rose-ink">
            {error}
          </div>
        )}

        <div className="relative mt-3 flex items-center justify-end">
          <button
            type="submit"
            disabled={!rawInput.trim() || isShucking}
            className="inline-flex min-h-[40px] w-full items-center justify-center gap-1.5 rounded-xl border-[1.5px] border-plum/85 bg-lavender px-4 py-2 text-xs font-bold text-white shadow-[2.5px_2.5px_0_0_rgba(38,22,62,0.22)] transition hover:-translate-y-0.5 hover:brightness-105 active:translate-y-0 disabled:cursor-not-allowed disabled:opacity-50 sm:min-h-0 sm:w-auto"
          >
            {isShucking ? (
              <>
                <Loader2 className="h-3.5 w-3.5 animate-spin" />
                Pinning spot…
              </>
            ) : (
              <>
                <MapPin className="h-3.5 w-3.5" />
                Save as Pearl
              </>
            )}
          </button>
        </div>
      </form>

      {/* Editorial Journal Collection Divider */}
      <div className="flex flex-wrap items-center justify-between gap-2 px-0.5 pt-0.5">
        <div className="flex items-baseline gap-2">
          <h2 className="font-handwritten text-[calc(23px*var(--perla-hw-scale))] leading-[1.15] text-plum">
            <span className="perla-highlight-butter">Your Pearls</span>
          </h2>
          <span className="font-mono text-[11px] text-plum-600/90">
            {String(pearls.length).padStart(2, "0")}{" "}
            {pearls.length === 1 ? "spot" : "spots"}
          </span>
        </div>

        <span
          aria-hidden="true"
          className="hidden flex-1 border-b border-dotted border-plum/25 sm:block"
        />

        <div className="flex items-center gap-1.5">
          {projectBrief.hotel && (
            <button
              type="button"
              onClick={() => setSortNearestHotel((s) => !s)}
              className={`rounded-lg border-[1.5px] px-2.5 py-1 text-[10.5px] font-bold transition ${
                sortNearestHotel
                  ? "border-plum/60 bg-butter-soft text-plum shadow-[1.5px_1.5px_0_0_rgba(38,22,62,0.1)]"
                  : "border-plum/25 bg-paper-cream text-plum-700 hover:border-plum hover:bg-white"
              }`}
            >
              {sortNearestHotel ? "Near Hotel ✓" : "Near Hotel"}
            </button>
          )}
          {canResetSeed && (
            <button
              type="button"
              onClick={onResetSeed}
              title="Restore starter pearls for this trip"
              className="inline-flex items-center gap-1 rounded-lg border border-dashed border-plum/30 px-2 py-1 text-[11px] font-medium text-plum-600 transition hover:border-plum hover:bg-paper-cream hover:text-plum"
            >
              <RotateCcw className="h-2.5 w-2.5" />
              Reset
            </button>
          )}
        </div>
      </div>

      {pearls.length > 3 && (
        <div className="relative">
          <Search className="pointer-events-none absolute left-3.5 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-plum-600/70" />
          <input
            type="text"
            value={filterQuery}
            onChange={(e) => setFilterQuery(e.target.value)}
            placeholder="Filter by neighborhood, vibe, or name…"
            className="w-full rounded-xl border-[1.5px] border-plum/30 bg-paper-cream py-2 pl-9 pr-8 font-typewriter text-[12px] text-plum placeholder:text-plum-400 shadow-[2px_2px_0_0_rgba(38,22,62,0.06)] transition focus:border-plum focus:bg-white focus:outline-none"
          />
          {filterQuery && (
            <button
              type="button"
              onClick={() => setFilterQuery("")}
              aria-label="Clear filter"
              className="absolute right-2.5 top-1/2 -translate-y-1/2 rounded-full p-0.5 text-plum-400 hover:bg-lilac-100 hover:text-plum"
            >
              <X className="h-3.5 w-3.5" />
            </button>
          )}
        </div>
      )}

      {/* Pearl Cards — Flat 2D Cotton-Paper Index Sheets */}
      {filteredPearls.length === 0 ? (
        <div className="perla-folder-page rounded-2xl border-[1.5px] border-dashed border-plum/40 px-6 py-7 text-center">
          <p className="font-handwritten text-[calc(21px*var(--perla-hw-scale))] leading-[1.2] text-plum">
            {pearls.length === 0
              ? "Ready for your first spot"
              : "No matching pearls found."}
          </p>
          <p className="mt-1.5 font-typewriter text-xs leading-relaxed text-plum-600">
            {pearls.length === 0
              ? `Paste a Google Maps link, IG/TikTok caption, or tap a Try suggestion above to start mapping ${projectBrief.destination}.`
              : "Try clearing your search filter."}
          </p>
        </div>
      ) : (
        <div className="flex flex-col gap-3.5">
          {filteredPearls.map((pearl, pearlIdx) => {
            const isSelected = selectedPearlId === pearl.id;
            const isEditing = editingId === pearl.id && editDraft !== null;

            if (isEditing && editDraft) {
              return (
                <form
                  key={pearl.id}
                  onSubmit={(e) => saveEdit(pearl.id, e)}
                  className="relative rounded-2xl border-[1.5px] border-plum bg-paper-cream p-4 shadow-[4px_4px_0_0_rgba(38,22,62,0.14)]"
                >
                  <div className="mb-3 flex items-center justify-between border-b border-dashed border-plum/20 pb-2">
                    <span className="font-display text-lg font-normal text-plum">
                      Edit Pearl
                    </span>
                    <button
                      type="button"
                      onClick={() => {
                        setEditingId(null);
                        setEditDraft(null);
                      }}
                      aria-label="Cancel edit"
                      className="rounded-lg border border-plum/25 bg-white p-1 text-plum-600 hover:border-plum hover:text-plum"
                    >
                      <X className="h-3.5 w-3.5" />
                    </button>
                  </div>

                  <div className="grid grid-cols-1 gap-3">
                    <div>
                      <label className="mb-1 block text-[11px] font-semibold text-plum-700">
                        Spot Name
                      </label>
                      <input
                        type="text"
                        value={editDraft.name}
                        onChange={(e) =>
                          setEditDraft({ ...editDraft, name: e.target.value })
                        }
                        placeholder="Place name"
                        className="w-full rounded-xl border-[1.5px] border-plum/30 bg-paper px-3 py-2 text-sm font-medium text-plum focus:border-plum focus:bg-white focus:outline-none"
                      />
                    </div>
                    <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                      <div>
                        <label className="mb-1 block text-[11px] font-semibold text-plum-700">
                          Neighborhood
                        </label>
                        <input
                          type="text"
                          value={editDraft.neighborhood}
                          onChange={(e) =>
                            setEditDraft({
                              ...editDraft,
                              neighborhood: e.target.value,
                            })
                          }
                          placeholder="Neighborhood"
                          className="w-full rounded-xl border-[1.5px] border-plum/30 bg-paper px-3 py-2 text-xs text-plum focus:border-plum focus:bg-white focus:outline-none"
                        />
                      </div>
                      <div>
                        <label className="mb-1 block text-[11px] font-semibold text-plum-700">
                          Category
                        </label>
                        <JournalSelect
                          ariaLabel="Category"
                          value={editDraft.category}
                          onChange={(nextCat) =>
                            setEditDraft({ ...editDraft, category: nextCat })
                          }
                          options={CATEGORY_SELECT_OPTIONS}
                        />
                      </div>
                    </div>
                    <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                      <div>
                        <label className="mb-1 block text-[11px] font-semibold text-plum-700">
                          Estimated Visit (mins)
                        </label>
                        <input
                          type="number"
                          min={15}
                          max={360}
                          inputMode="numeric"
                          value={editDraft.estimatedDurationMins}
                          onChange={(e) =>
                            setEditDraft({
                              ...editDraft,
                              estimatedDurationMins: e.target.value,
                            })
                          }
                          placeholder="Minutes"
                          className="w-full rounded-xl border-[1.5px] border-plum/30 bg-paper px-3 py-2 font-mono text-xs text-plum focus:border-plum focus:bg-white focus:outline-none"
                        />
                      </div>
                      <div>
                        <label className="mb-1 block text-[11px] font-semibold text-plum-700">
                          Vibe Tags
                        </label>
                        <input
                          type="text"
                          value={editDraft.vibeTags}
                          onChange={(e) =>
                            setEditDraft({
                              ...editDraft,
                              vibeTags: e.target.value,
                            })
                          }
                          placeholder="Tags (comma-separated)"
                          className="w-full rounded-xl border-[1.5px] border-plum/30 bg-paper px-3 py-2 text-xs text-plum focus:border-plum focus:bg-white focus:outline-none"
                        />
                      </div>
                    </div>
                    <div>
                      <label className="mb-1 block text-[11px] font-semibold text-plum-700">
                        Summary
                      </label>
                      <textarea
                        rows={2}
                        value={editDraft.summary}
                        onChange={(e) =>
                          setEditDraft({
                            ...editDraft,
                            summary: e.target.value,
                          })
                        }
                        placeholder="Summary"
                        className="w-full resize-none rounded-xl border-[1.5px] border-plum/30 bg-paper px-3 py-2 text-xs text-plum focus:border-plum focus:bg-white focus:outline-none"
                      />
                    </div>
                    <div>
                      <label className="mb-1 block text-[11px] font-semibold text-plum-700">
                        Official Website URL
                      </label>
                      <input
                        type="url"
                        value={editDraft.websiteUrl}
                        onChange={(e) =>
                          setEditDraft({
                            ...editDraft,
                            websiteUrl: e.target.value,
                          })
                        }
                        placeholder="https://… (optional)"
                        className="w-full rounded-xl border-[1.5px] border-plum/30 bg-paper px-3 py-2 text-xs text-plum placeholder:text-plum-400 focus:border-plum focus:bg-white focus:outline-none"
                      />
                    </div>
                    <div>
                      <label className="mb-1 block text-[11px] font-semibold text-plum-700">
                        Saved Source Link
                      </label>
                      <input
                        type="url"
                        value={editDraft.sourceUrl}
                        onChange={(e) =>
                          setEditDraft({
                            ...editDraft,
                            sourceUrl: e.target.value,
                          })
                        }
                        placeholder="Maps, IG, TikTok, or blog URL"
                        className="w-full rounded-xl border-[1.5px] border-plum/30 bg-paper px-3 py-2 text-xs text-plum placeholder:text-plum-400 focus:border-plum focus:bg-white focus:outline-none"
                      />
                    </div>
                  </div>

                  <div className="mt-4 flex flex-col-reverse gap-2 border-t border-dashed border-plum/20 pt-3 sm:flex-row sm:justify-end">
                    <button
                      type="button"
                      onClick={() => {
                        setEditingId(null);
                        setEditDraft(null);
                      }}
                      className="min-h-[38px] rounded-xl border border-plum/30 bg-white px-4 py-1.5 text-xs font-semibold text-plum-700 hover:border-plum hover:text-plum sm:min-h-0"
                    >
                      Cancel
                    </button>
                    <button
                      type="submit"
                      className="inline-flex min-h-[38px] items-center justify-center gap-1.5 rounded-xl border-[1.5px] border-plum/85 bg-lavender px-4 py-1.5 text-xs font-bold text-white shadow-[2px_2px_0_0_rgba(38,22,62,0.2)] transition hover:brightness-105 sm:min-h-0"
                    >
                      <Check className="h-3.5 w-3.5" />
                      Save Changes
                    </button>
                  </div>
                </form>
              );
            }

            const mapsUrl = buildSinglePinGoogleMapsUrl(
              pearl.name,
              pearl.lat,
              pearl.lng,
              pearl.neighborhood || projectBrief.destination
            );
            const websiteUrl = pearl.websiteUrl?.trim() || undefined;
            const pastedUrl =
              pearl.sourceUrl || extractFirstUrl(pearl.sourceNote);
            const showPastedUrl =
              pastedUrl && pastedUrl !== websiteUrl ? pastedUrl : undefined;

            return (
              <div
                key={pearl.id}
                role="button"
                tabIndex={0}
                onClick={() => setOpenPearl(pearl)}
                onKeyDown={(e) => {
                  if (e.key === "Enter" || e.key === " ") {
                    e.preventDefault();
                    setOpenPearl(pearl);
                  }
                }}
                className={`perla-folder-page group relative cursor-pointer overflow-hidden rounded-2xl border-[1.5px] py-3.5 pl-8 pr-4 text-left transition-all duration-150 ${
                  isSelected
                    ? "border-plum shadow-[4px_4px_0_0_rgba(38,22,62,0.16)]"
                    : "border-plum/45 shadow-[3px_3px_0_0_rgba(38,22,62,0.08)] hover:-translate-x-0.5 hover:-translate-y-0.5 hover:border-plum hover:shadow-[4px_4px_0_0_rgba(38,22,62,0.14)]"
                }`}
              >
                {/* Cotton paper grain */}
                <div
                  aria-hidden="true"
                  className="perla-notebook-grain pointer-events-none absolute inset-0"
                />

                {/* Notched bookmark ribbon when active on map */}
                {isSelected && (
                  <span
                    aria-hidden="true"
                    className="perla-bookmark-ribbon pointer-events-none absolute -top-[1px] right-4 h-5 w-3"
                    style={{ backgroundColor: palette.inkAccent }}
                  />
                )}

                <div className="relative flex items-start justify-between gap-2">
                  <div className="min-w-0 flex-1">
                    {/* Archival Index Meta Row */}
                    <div className="mb-1.5 flex flex-wrap items-center gap-1.5">
                      <span className="font-mono text-[10px] font-medium text-plum-600/75">
                        #{String(pearlIdx + 1).padStart(2, "0")}
                      </span>
                      <span
                        className={`inline-flex items-center gap-1 rounded-md border px-2 py-0.5 text-[10px] font-semibold ${getCategoryStampStyle(
                          pearl.category
                        )}`}
                      >
                        <span
                          aria-hidden="true"
                          className="h-1.5 w-1.5 rounded-full border border-plum/40"
                          style={{
                            backgroundColor: getCategorySwatchColor(
                              pearl.category
                            ),
                          }}
                        />
                        {pearl.category}
                      </span>
                      <span className="text-[11px] font-medium text-plum-600">
                        · {pearl.neighborhood}
                      </span>
                      {pearl.personalNotes?.trim() && (
                        <span className="perla-ink-stamp border-butter-ink/45 bg-butter-soft/80 text-butter-ink">
                          <NotebookPen className="mr-0.5 h-2.5 w-2.5" />
                          Notes
                        </span>
                      )}
                    </div>

                    {/* Spot Name + Subtle Ink Underline */}
                    <h3 className="break-words font-pearl text-[21px] font-normal italic leading-tight text-plum transition-colors group-hover:text-lavender-700 sm:text-[24px]">
                      {pearl.name}
                    </h3>
                    <HandDrawnUnderline
                      color={palette.inkAccent}
                      delayMs={pearlIdx * 45}
                      className="mt-0.5 h-[5px] w-28 opacity-75 transition-opacity group-hover:opacity-100"
                    />
                  </div>

                  <div className="flex shrink-0 items-center gap-1 opacity-100 transition-opacity sm:opacity-70 sm:group-hover:opacity-100">
                    <button
                      type="button"
                      onClick={(e) => startEditing(pearl, e)}
                      aria-label={`Edit ${pearl.name}`}
                      className="rounded-lg border border-plum/25 bg-paper-cream p-1.5 text-plum-700 shadow-[1.5px_1.5px_0_0_rgba(38,22,62,0.06)] transition hover:border-plum hover:bg-white hover:text-plum"
                    >
                      <Edit3 className="h-3.5 w-3.5" />
                    </button>
                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        onDeletePearl(pearl.id);
                      }}
                      aria-label={`Delete ${pearl.name}`}
                      className="rounded-lg border border-plum/25 bg-paper-cream p-1.5 text-plum-700 shadow-[1.5px_1.5px_0_0_rgba(38,22,62,0.06)] transition hover:border-rose-ink/60 hover:bg-rose-soft hover:text-rose-ink"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  </div>
                </div>

                {/* Summary Block */}
                <div
                  className="relative mt-2.5 border-l-2 border-dashed pl-3"
                  style={{ borderColor: `${palette.inkAccent}75` }}
                >
                  <p className="line-clamp-2 font-typewriter text-[12px] leading-[1.62] tracking-[-0.01em] text-plum-800/90">
                    {pearl.summary}
                  </p>
                </div>

                {/* Duration, Hotel Distance & Vibe Tags */}
                <div className="relative mt-3 flex flex-wrap items-center gap-1.5">
                  <span className="inline-flex items-center gap-1 rounded-md border border-plum/20 bg-paper px-2 py-0.5 font-mono text-[10px] text-plum-700">
                    <Clock
                      className="h-2.5 w-2.5"
                      style={{ color: palette.inkAccent }}
                    />
                    {pearl.estimatedDurationMins}m
                  </span>
                  {projectBrief.hotel && (
                    <span className="rounded-md border border-butter-ink/30 bg-butter-soft/75 px-2 py-0.5 font-mono text-[10px] font-medium text-butter-ink">
                      {distanceKm(projectBrief.hotel, pearl).toFixed(1)} km from
                      stay
                    </span>
                  )}
                  {pearl.vibeTags.slice(0, 3).map((tag) => (
                    <span
                      key={tag}
                      className="rounded-md border border-plum/18 bg-white/85 px-2 py-0.5 text-[10px] font-medium text-plum-700"
                    >
                      {tag}
                    </span>
                  ))}
                </div>

                {/* Stitched Journal Ledger Footer */}
                <div className="relative mt-3 flex flex-wrap items-center justify-between gap-2 border-t border-dashed border-plum/20 pt-2.5">
                  <div className="flex flex-wrap items-center gap-1.5">
                    <a
                      href={mapsUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      onClick={(e) => e.stopPropagation()}
                      className="inline-flex items-center gap-1 rounded-lg border border-plum/25 bg-paper px-2.5 py-1 text-[10px] font-bold text-plum transition hover:border-plum hover:bg-white"
                    >
                      <MapPin
                        className="h-2.5 w-2.5"
                        style={{ color: palette.inkAccent }}
                      />
                      Maps
                      <ExternalLink className="h-2.5 w-2.5 opacity-60" />
                    </a>

                    {websiteUrl && (
                      <a
                        href={websiteUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        onClick={(e) => e.stopPropagation()}
                        title={websiteUrl}
                        className="inline-flex items-center gap-1 rounded-lg border border-plum/25 bg-white px-2.5 py-1 text-[10px] font-bold text-plum-700 transition hover:border-plum hover:text-plum"
                      >
                        <Globe
                          className="h-2.5 w-2.5"
                          style={{ color: palette.inkAccent }}
                        />
                        Site
                        <ExternalLink className="h-2.5 w-2.5 opacity-60" />
                      </a>
                    )}

                    {showPastedUrl && (
                      <a
                        href={showPastedUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        onClick={(e) => e.stopPropagation()}
                        title={showPastedUrl}
                        className="inline-flex items-center gap-1 rounded-lg border border-rose-ink/30 bg-rose-soft/60 px-2.5 py-1 text-[10px] font-bold text-rose-ink transition hover:border-rose-ink"
                      >
                        <Link2 className="h-2.5 w-2.5" />
                        {getSourceLinkLabel(showPastedUrl)}
                        <ExternalLink className="h-2.5 w-2.5 opacity-60" />
                      </a>
                    )}
                  </div>

                  <span className="inline-flex shrink-0 items-center gap-1 rounded px-1.5 py-0.5 font-handwritten text-[calc(14.5px*var(--perla-hw-scale))] leading-none text-plum-700 transition-colors group-hover:bg-[#FFF09E]/80 group-hover:text-plum">
                    open notes
                    <ArrowUpRight className="h-3.5 w-3.5 transition-transform group-hover:translate-x-0.5 group-hover:-translate-y-0.5" />
                  </span>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
