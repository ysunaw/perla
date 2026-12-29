"use client";

import React, { useMemo, useState } from "react";
import {
  ArrowRight,
  Check,
  Clock,
  Edit3,
  ExternalLink,
  Globe,
  Link2,
  Loader2,
  MapPin,
  NotebookPen,
  RotateCcw,
  Search,
  Sparkles,
  Trash2,
  X,
} from "lucide-react";
import { Pearl, PearlCategory, ProjectBrief } from "@/types/perla";
import { extractPearlApi } from "@/lib/apiClient";
import {
  buildSinglePinGoogleMapsUrl,
  extractFirstUrl,
  getSourceLinkLabel,
} from "@/lib/exportTrip";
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

function getQuickSamples(destination: string) {
  const d = destination.toLowerCase();
  if (d.includes("seoul")) {
    return [
      {
        label: "Cafe Onion Seongsu",
        text: "Obsessed with Cafe Onion in Seongsu-dong — concrete bakery roastery with rooftop pandoro tables!",
      },
      {
        label: "Gwangjang Market",
        text: "Gwangjang Market night stalls in Jongno for sizzling bindaetteok and late-night makgeolli.",
      },
    ];
  }
  if (d.includes("lisbon")) {
    return [
      {
        label: "Pastéis de Belém",
        text: "Warm cinnamon pastéis de nata at Pastéis de Belém followed by a walk to the ceramic MAAT riverfront.",
      },
      {
        label: "Comoba Cais",
        text: "Comoba in Cais do Sodré — sunlit cafe for ceremonial matcha and brunch.",
      },
    ];
  }
  return [
    {
      label: "Fuglen Tokyo",
      text: "Must visit Fuglen Tokyo in Tomigaya next to Yoyogi Park — Norwegian espresso bar by morning, mid-century cocktail salon at night!",
    },
    {
      label: "Maps link",
      text: "https://www.google.com/maps/place/Tsukiji+Outer+Market/@35.6654861,139.7706668,17z",
    },
    {
      label: "Shimokita IG",
      text: "Found the dreamiest indie vinyl & fermentation promenade in Shimokitazawa Bonus Track — low timber shops built over the old rail line.",
    },
  ];
}

function getCategoryPillStyle(category: string): string {
  const c = category.toLowerCase();
  if (c.includes("coffee")) return "bg-matcha-soft text-matcha-ink";
  if (c.includes("dining")) return "bg-peach-soft text-peach-ink";
  if (c.includes("nightlife")) return "bg-rose-soft text-rose-ink";
  if (c.includes("architecture")) return "bg-sky-soft text-sky-ink";
  if (c.includes("culture")) return "bg-lilac-200 text-plum";
  if (c.includes("nature")) return "bg-matcha-soft text-matcha-ink";
  return "bg-butter-soft text-butter-ink";
}

interface PearlsTabProps {
  projectBrief: ProjectBrief;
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

  const quickSamples = useMemo(
    () => getQuickSamples(projectBrief.destination),
    [projectBrief.destination]
  );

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
    <div className="flex flex-col gap-4 pb-4">
      {/* Shuck a Spot Smart Paste Card — Taped Journal Clipping */}
      <form
        onSubmit={handleShuck}
        className="relative mt-1 rounded-2xl border border-lilac-200 bg-white p-4 pt-5 shadow-soft"
      >
        <span
          aria-hidden="true"
          className="perla-washi-lilac pointer-events-none absolute -top-2 left-6 h-4 w-16 -rotate-2"
        />
        <div className="mb-2 flex flex-wrap items-center justify-between gap-1">
          <label
            htmlFor="shuck-input"
            className="flex items-center gap-1.5 text-xs font-semibold text-plum"
          >
            <Sparkles className="h-3.5 w-3.5 text-lavender" />
            Add a Spot
          </label>
          <span className="text-[11px] text-plum-400">
            Maps link, caption, or note
          </span>
        </div>

        <textarea
          id="shuck-input"
          rows={3}
          value={rawInput}
          onChange={(e) => setRawInput(e.target.value)}
          placeholder={`Paste a Google Maps link, IG/TikTok caption, or quick note for ${projectBrief.destination}…`}
          className="w-full resize-none rounded-2xl border border-lilac-200 bg-lilac-50/65 px-3.5 py-2.5 text-xs text-plum placeholder:text-plum-400 transition focus:border-lavender focus:bg-white focus:outline-none focus:ring-2 focus:ring-lavender/15"
        />

        {/* Quick sample chips */}
        <div className="mt-2.5 flex flex-wrap items-center gap-1.5">
          <span className="text-[11px] font-medium text-plum-400">Try:</span>
          {quickSamples.map((sample) => (
            <button
              key={sample.label}
              type="button"
              onClick={() => setRawInput(sample.text)}
              className="rounded-full border border-lilac-200 bg-lilac-50 px-3 py-1 text-[11px] font-medium text-plum-700 transition hover:border-lavender hover:bg-lilac-100 hover:text-plum sm:px-2.5 sm:py-0.5"
            >
              {sample.label}
            </button>
          ))}
        </div>

        {error && (
          <div className="mt-3 rounded-2xl border border-rose-accent/30 bg-rose-soft/60 px-3 py-2 text-xs text-rose-ink">
            {error}
          </div>
        )}

        <div className="mt-3 flex items-center justify-end">
          <button
            type="submit"
            disabled={!rawInput.trim() || isShucking}
            className="inline-flex min-h-[42px] w-full items-center justify-center gap-1.5 rounded-full bg-iris-grad px-4 py-2 text-xs font-semibold text-white shadow-soft-sm transition hover:brightness-105 disabled:cursor-not-allowed disabled:opacity-50 sm:min-h-0 sm:w-auto"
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

      {/* Collection Header */}
      <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
        <div className="flex items-center gap-2">
          <h2 className="font-display text-lg font-medium text-plum">
            Your Pearls
          </h2>
          <span className="rounded-full border border-lilac-200 bg-white px-2.5 py-0.5 font-mono text-[11px] text-plum-700">
            {pearls.length}
          </span>
        </div>

        <div className="flex items-center gap-1.5">
          {projectBrief.hotel && (
            <button
              type="button"
              onClick={() => setSortNearestHotel((s) => !s)}
              className={`rounded-full border px-3 py-1.5 text-[10.5px] font-bold transition sm:px-2.5 sm:py-1 sm:text-[10px] ${
                sortNearestHotel
                  ? "border-lavender bg-butter-soft text-butter-ink"
                  : "border-lilac-200 bg-white text-plum-600 hover:border-lavender"
              }`}
            >
              {sortNearestHotel ? "Sorted: Near Hotel" : "Sort Near Hotel"}
            </button>
          )}
          {canResetSeed && (
            <button
              type="button"
              onClick={onResetSeed}
              title="Restore starter pearls for this trip"
              className="inline-flex items-center gap-1 rounded-full px-2.5 py-1.5 text-[11px] font-medium text-plum-600 transition hover:bg-lilac-200/60 hover:text-plum sm:py-1"
            >
              <RotateCcw className="h-3 w-3" />
              Reset
            </button>
          )}
        </div>
      </div>

      {pearls.length > 3 && (
        <div className="relative">
          <Search className="pointer-events-none absolute left-3.5 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-plum-400" />
          <input
            type="text"
            value={filterQuery}
            onChange={(e) => setFilterQuery(e.target.value)}
            placeholder="Filter by neighborhood, vibe, or name…"
            className="w-full rounded-2xl border border-lilac-200 bg-white py-2.5 pl-9 pr-3 text-xs text-plum placeholder:text-plum-400 focus:border-lavender focus:outline-none focus:ring-2 focus:ring-lavender/15 sm:py-2"
          />
        </div>
      )}

      {/* Pearl Cards */}
      {filteredPearls.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-lilac-300 bg-white/75 p-6 text-center">
          <p className="font-display text-lg font-normal text-plum">
            {pearls.length === 0
              ? "Ready for your first spot"
              : "No matching pearls found."}
          </p>
          <p className="mt-1 text-xs text-plum-600">
            {pearls.length === 0
              ? `Paste a Google Maps link, IG/TikTok caption, or quick note above to start mapping ${projectBrief.destination}.`
              : "Try clearing your search filter."}
          </p>
        </div>
      ) : (
        <div className="flex flex-col gap-3">
          {filteredPearls.map((pearl, pearlIdx) => {
            const isSelected = selectedPearlId === pearl.id;
            const isEditing = editingId === pearl.id && editDraft !== null;

            if (isEditing && editDraft) {
              return (
                <form
                  key={pearl.id}
                  onSubmit={(e) => saveEdit(pearl.id, e)}
                  className="rounded-2xl border-2 border-lavender bg-white p-4 shadow-soft-glow"
                >
                  <div className="mb-3 flex items-center justify-between">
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
                      className="rounded-full p-1.5 text-plum-600 hover:bg-lilac-100"
                    >
                      <X className="h-4 w-4" />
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
                        className="w-full rounded-xl border border-lilac-200 bg-lilac-50/40 px-3 py-2 text-sm font-medium text-plum focus:border-lavender focus:bg-white focus:outline-none"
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
                          className="w-full rounded-xl border border-lilac-200 bg-lilac-50/40 px-3 py-2 text-xs text-plum focus:border-lavender focus:bg-white focus:outline-none"
                        />
                      </div>
                      <div>
                        <label className="mb-1 block text-[11px] font-semibold text-plum-700">
                          Category
                        </label>
                        <select
                          value={editDraft.category}
                          onChange={(e) =>
                            setEditDraft({
                              ...editDraft,
                              category: e.target.value,
                            })
                          }
                          className="w-full rounded-xl border border-lilac-200 bg-white px-3 py-2 text-xs text-plum focus:border-lavender focus:outline-none"
                        >
                          {CATEGORIES.map((cat) => (
                            <option key={cat} value={cat}>
                              {cat}
                            </option>
                          ))}
                        </select>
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
                          className="w-full rounded-xl border border-lilac-200 bg-lilac-50/40 px-3 py-2 font-mono text-xs text-plum focus:border-lavender focus:bg-white focus:outline-none"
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
                          className="w-full rounded-xl border border-lilac-200 bg-lilac-50/40 px-3 py-2 text-xs text-plum focus:border-lavender focus:bg-white focus:outline-none"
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
                        className="w-full resize-none rounded-xl border border-lilac-200 bg-lilac-50/40 px-3 py-2 text-xs text-plum focus:border-lavender focus:bg-white focus:outline-none"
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
                        className="w-full rounded-xl border border-lilac-200 bg-lilac-50/40 px-3 py-2 text-xs text-plum placeholder:text-plum-400 focus:border-lavender focus:bg-white focus:outline-none"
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
                        className="w-full rounded-xl border border-lilac-200 bg-lilac-50/40 px-3 py-2 text-xs text-plum placeholder:text-plum-400 focus:border-lavender focus:bg-white focus:outline-none"
                      />
                    </div>
                  </div>

                  <div className="mt-4 flex flex-col-reverse gap-2 border-t border-lilac-100 pt-3 sm:flex-row sm:justify-end">
                    <button
                      type="button"
                      onClick={() => {
                        setEditingId(null);
                        setEditDraft(null);
                      }}
                      className="min-h-[40px] rounded-full border border-lilac-200 px-4 py-2 text-xs font-semibold text-plum-600 hover:bg-lilac-100 sm:min-h-0 sm:border-0"
                    >
                      Cancel
                    </button>
                    <button
                      type="submit"
                      className="inline-flex min-h-[40px] items-center justify-center gap-1.5 rounded-full bg-lavender px-4 py-2 text-xs font-semibold text-white hover:bg-lavender-700 sm:min-h-0"
                    >
                      <Check className="h-3.5 w-3.5" />
                      Save Changes
                    </button>
                  </div>
                </form>
              );
            }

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
                className={`group relative cursor-pointer rounded-2xl border p-4 text-left transition-all ${
                  isSelected
                    ? "border-lavender bg-white shadow-soft-glow"
                    : "border-lilac-200 bg-white/95 shadow-soft-sm hover:border-lilac-300 hover:shadow-soft"
                }`}
              >
                {/* Tiny notched ribbon tab when selected */}
                {isSelected && (
                  <span
                    aria-hidden="true"
                    className="perla-bookmark-ribbon pointer-events-none absolute -top-[1px] right-4 h-5 w-2.5 bg-lavender shadow-sm"
                  />
                )}
                <div className="flex items-start justify-between gap-2">
                  <div className="min-w-0">
                    <div className="mb-1.5 flex flex-wrap items-center gap-1.5">
                      <span className="font-mono text-[10px] font-medium text-plum-400">
                        #{String(pearlIdx + 1).padStart(2, "0")}
                      </span>
                      <span
                        className={`inline-flex items-center rounded-full px-2.5 py-0.5 text-[10px] font-semibold ${getCategoryPillStyle(
                          pearl.category
                        )}`}
                      >
                        {pearl.category}
                      </span>
                      <span className="text-[11px] font-medium text-plum-600">
                        {pearl.neighborhood}
                      </span>
                      {pearl.personalNotes?.trim() && (
                        <span className="inline-flex items-center gap-0.5 rounded-full bg-butter-soft px-2 py-0.5 text-[9.5px] font-semibold text-butter-ink">
                          <NotebookPen className="h-2.5 w-2.5" />
                          Notes
                        </span>
                      )}
                    </div>
                    <h3 className="break-words font-pearl text-[21px] font-normal italic leading-tight text-plum transition-colors group-hover:text-lavender-700 sm:text-[24px]">
                      {pearl.name}
                    </h3>
                  </div>

                  <div className="flex shrink-0 items-center gap-0.5 opacity-100 transition-opacity sm:opacity-65 sm:group-hover:opacity-100">
                    <button
                      type="button"
                      onClick={(e) => startEditing(pearl, e)}
                      aria-label={`Edit ${pearl.name}`}
                      className="rounded-lg p-2 text-plum-600 transition hover:bg-lilac-100 hover:text-plum sm:p-1.5"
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
                      className="rounded-lg p-2 text-plum-600 transition hover:bg-rose-soft hover:text-rose-ink sm:p-1.5"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  </div>
                </div>

                <p className="mt-1.5 line-clamp-2 text-xs leading-relaxed text-plum-700/90">
                  {pearl.summary}
                </p>

                <div className="mt-3 flex flex-wrap items-center gap-1.5">
                  <span className="inline-flex items-center gap-1 rounded-full bg-lilac-50 px-2.5 py-0.5 font-mono text-[10px] text-plum-700">
                    <Clock className="h-3 w-3 text-lavender" />
                    {pearl.estimatedDurationMins}m
                  </span>
                  {projectBrief.hotel && (
                    <span className="rounded-full bg-butter-soft/80 px-2 py-0.5 font-mono text-[10px] font-medium text-butter-ink">
                      {distanceKm(projectBrief.hotel, pearl).toFixed(1)} km from hotel
                    </span>
                  )}
                  {pearl.vibeTags.slice(0, 3).map((tag) => (
                    <span
                      key={tag}
                      className="rounded-full border border-lilac-200 bg-white px-2 py-0.5 text-[10px] font-medium text-plum-600"
                    >
                      {tag}
                    </span>
                  ))}
                </div>

                {/* Action Row: Google Maps + Official Website (when available) + Pasted Source Link + Open Card */}
                {(() => {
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
                    <div className="mt-3 flex flex-wrap items-center justify-between gap-2 border-t border-lilac-100 pt-2.5">
                      <div className="flex flex-wrap items-center gap-1.5">
                        <a
                          href={mapsUrl}
                          target="_blank"
                          rel="noopener noreferrer"
                          onClick={(e) => e.stopPropagation()}
                          className="inline-flex items-center gap-1 rounded-full border border-lilac-200 bg-lilac-50 px-3 py-1.5 text-[10.5px] font-bold text-plum transition hover:border-lavender hover:bg-lilac-100 hover:text-lavender-700 sm:px-2.5 sm:py-1 sm:text-[10px]"
                        >
                          <MapPin className="h-3 w-3 text-lavender" />
                          Google Maps
                          <ExternalLink className="h-2.5 w-2.5 opacity-70" />
                        </a>

                        {websiteUrl && (
                          <a
                            href={websiteUrl}
                            target="_blank"
                            rel="noopener noreferrer"
                            onClick={(e) => e.stopPropagation()}
                            title={websiteUrl}
                            className="inline-flex items-center gap-1 rounded-full border border-lilac-200 bg-white px-3 py-1.5 text-[10.5px] font-bold text-plum-700 transition hover:border-lavender hover:bg-lilac-50 hover:text-lavender-700 sm:px-2.5 sm:py-1 sm:text-[10px]"
                          >
                            <Globe className="h-3 w-3 text-lavender" />
                            Official Website
                            <ExternalLink className="h-2.5 w-2.5 opacity-70" />
                          </a>
                        )}

                        {showPastedUrl && (
                          <a
                            href={showPastedUrl}
                            target="_blank"
                            rel="noopener noreferrer"
                            onClick={(e) => e.stopPropagation()}
                            title={showPastedUrl}
                            className="inline-flex items-center gap-1 rounded-full border border-rose-accent/30 bg-rose-soft/55 px-3 py-1.5 text-[10.5px] font-bold text-rose-ink transition hover:border-rose-accent hover:bg-rose-soft sm:px-2.5 sm:py-1 sm:text-[10px]"
                          >
                            <Link2 className="h-3 w-3" />
                            {getSourceLinkLabel(showPastedUrl)}
                            <ExternalLink className="h-2.5 w-2.5 opacity-70" />
                          </a>
                        )}
                      </div>

                      <span className="inline-flex items-center gap-0.5 text-[11px] font-semibold text-lavender-700 opacity-90 transition group-hover:translate-x-0.5 group-hover:opacity-100 sm:text-[10px]">
                        Details &amp; notes
                        <ArrowRight className="h-3 w-3" />
                      </span>
                    </div>
                  );
                })()}
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
