"use client";

import React, { useCallback, useEffect, useMemo, useRef, useState } from "react";
import {
  ArrowLeft,
  BedDouble,
  Check,
  Clock,
  Compass,
  Edit3,
  ExternalLink,
  Globe,
  Lightbulb,
  Link2,
  Loader2,
  MapPin,
  NotebookPen,
  Plus,
  RefreshCw,
  Sparkles,
  Trash2,
} from "lucide-react";
import {
  Pearl,
  PearlCategory,
  PearlNearbyRecommendation,
  ProjectBrief,
} from "@/types/perla";
import { getPearlInsightsApi } from "@/lib/apiClient";
import {
  buildSinglePinGoogleMapsUrl,
  extractFirstUrl,
  getSourceLinkLabel,
} from "@/lib/exportTrip";
import {
  formatDistanceFromHotel,
  haversineDistanceKm,
} from "@/lib/urlResolver";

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

const NOTE_PROMPTS = [
  { label: "+ Order", snippet: "• What to order: " },
  { label: "+ Booking", snippet: "• Hours / reservation: " },
  { label: "+ Must-see", snippet: "• Don't miss: " },
  { label: "+ Tip", snippet: "• Note to self: " },
];

function getCategoryPillStyle(category: string): string {
  const c = category.toLowerCase();
  if (c.includes("coffee")) return "bg-matcha-soft text-matcha-ink";
  if (c.includes("dining") || c.includes("food"))
    return "bg-peach-soft text-peach-ink";
  if (c.includes("nightlife")) return "bg-rose-soft text-rose-ink";
  if (c.includes("architecture")) return "bg-sky-soft text-sky-ink";
  if (c.includes("culture")) return "bg-lilac-200 text-plum";
  if (c.includes("nature")) return "bg-matcha-soft text-matcha-ink";
  return "bg-butter-soft text-butter-ink";
}

interface PearlDetailViewProps {
  pearl: Pearl;
  pearlNumber: number;
  allPearls: Pearl[];
  projectBrief: ProjectBrief;
  onBack: () => void;
  onShowOnMap?: (pearl: Pearl) => void;
  onSelectOtherPearl: (pearl: Pearl) => void;
  onUpdatePearl: (
    id: string,
    patch: Partial<Omit<Pearl, "id" | "createdAt">>
  ) => void;
  onAddPearl: (pearl: Omit<Pearl, "id" | "createdAt">) => Pearl;
  onDeletePearl: (id: string) => void;
  onAiModeDetected: (mode: "gemini" | "demo") => void;
}

export function PearlDetailView({
  pearl,
  pearlNumber,
  allPearls,
  projectBrief,
  onBack,
  onShowOnMap,
  onSelectOtherPearl,
  onUpdatePearl,
  onAddPearl,
  onDeletePearl,
  onAiModeDetected,
}: PearlDetailViewProps) {
  const [notesDraft, setNotesDraft] = useState(pearl.personalNotes || "");
  const [notesSaved, setNotesSaved] = useState(false);
  const notesTimerRef = useRef<number | null>(null);
  const notesRef = useRef<HTMLTextAreaElement | null>(null);

  const [loadingInsights, setLoadingInsights] = useState(false);
  const [insightsError, setInsightsError] = useState<string | null>(null);
  const [addedRecNames, setAddedRecNames] = useState<Set<string>>(new Set());

  const [isEditing, setIsEditing] = useState(false);
  const [editDraft, setEditDraft] = useState({
    name: pearl.name,
    neighborhood: pearl.neighborhood,
    category: pearl.category,
    estimatedDurationMins: String(pearl.estimatedDurationMins),
    vibeTags: pearl.vibeTags.join(", "),
    summary: pearl.summary,
    websiteUrl: pearl.websiteUrl || "",
    sourceUrl: pearl.sourceUrl || extractFirstUrl(pearl.sourceNote) || "",
  });

  // Sync draft state when navigating between different Pearl detail cards
  useEffect(() => {
    setNotesDraft(pearl.personalNotes || "");
    setNotesSaved(false);
    setIsEditing(false);
    setInsightsError(null);
    setEditDraft({
      name: pearl.name,
      neighborhood: pearl.neighborhood,
      category: pearl.category,
      estimatedDurationMins: String(pearl.estimatedDurationMins),
      vibeTags: pearl.vibeTags.join(", "),
      summary: pearl.summary,
      websiteUrl: pearl.websiteUrl || "",
      sourceUrl: pearl.sourceUrl || extractFirstUrl(pearl.sourceNote) || "",
    });
  }, [pearl.id]); // eslint-disable-line react-hooks/exhaustive-deps

  useEffect(() => {
    return () => {
      if (notesTimerRef.current) window.clearTimeout(notesTimerRef.current);
    };
  }, []);

  const commitNotes = useCallback(
    (nextText: string) => {
      if (nextText === (pearl.personalNotes || "")) return;
      onUpdatePearl(pearl.id, { personalNotes: nextText });
      setNotesSaved(true);
      window.setTimeout(() => setNotesSaved(false), 1800);
    },
    [onUpdatePearl, pearl.id, pearl.personalNotes]
  );

  const handleNotesChange = (nextText: string) => {
    setNotesDraft(nextText);
    if (notesTimerRef.current) window.clearTimeout(notesTimerRef.current);
    notesTimerRef.current = window.setTimeout(() => {
      commitNotes(nextText);
    }, 350);
  };

  const handleInsertPrompt = (snippet: string) => {
    const next =
      notesDraft.trim().length === 0
        ? snippet
        : `${notesDraft.trimEnd()}\n${snippet}`;
    setNotesDraft(next);
    commitNotes(next);
    window.setTimeout(() => {
      if (notesRef.current) {
        notesRef.current.focus();
        notesRef.current.selectionStart = next.length;
        notesRef.current.selectionEnd = next.length;
      }
    }, 20);
  };

  const fetchInsights = useCallback(
    async (forceRefresh = false) => {
      if (!forceRefresh && pearl.insights) return;
      setLoadingInsights(true);
      setInsightsError(null);
      try {
        const res = await getPearlInsightsApi({
          pearl,
          existingPearls: allPearls.filter((p) => p.id !== pearl.id),
          projectBrief,
        });
        if (res.insights) {
          onAiModeDetected(res.insights.aiMode);
          onUpdatePearl(pearl.id, { insights: res.insights });
        }
      } catch (err) {
        setInsightsError(
          err instanceof Error
            ? err.message
            : "Could not load recommendations right now."
        );
      } finally {
        setLoadingInsights(false);
      }
    },
    [allPearls, onAiModeDetected, onUpdatePearl, pearl, projectBrief]
  );

  // Auto-load recommendations when opening a Pearl card that doesn't have cached insights yet
  useEffect(() => {
    if (!pearl.insights) {
      void fetchInsights(false);
    }
  }, [pearl.id]); // eslint-disable-line react-hooks/exhaustive-deps

  const handleAddRecommendation = (rec: PearlNearbyRecommendation) => {
    const created = onAddPearl({
      name: rec.name,
      lat: rec.lat,
      lng: rec.lng,
      category: rec.category,
      neighborhood: rec.neighborhood,
      estimatedDurationMins: rec.estimatedDurationMins,
      vibeTags: rec.vibeTags,
      summary: rec.summary,
      websiteUrl: rec.websiteUrl,
      sourceNote: `Recommended near ${pearl.name} — ${rec.whyPairWithThis}`,
    });
    setAddedRecNames((prev) => new Set(prev).add(rec.name.toLowerCase()));
    onSelectOtherPearl(created);
  };

  const handleSaveEdit = (e: React.FormEvent) => {
    e.preventDefault();
    const duration = Math.max(
      15,
      Math.min(360, parseInt(editDraft.estimatedDurationMins, 10) || 60)
    );
    const tags = editDraft.vibeTags
      .split(",")
      .map((t) => t.trim())
      .filter(Boolean);

    onUpdatePearl(pearl.id, {
      name: editDraft.name.trim() || "Untitled Pearl",
      neighborhood: editDraft.neighborhood.trim() || projectBrief.destination,
      category: editDraft.category,
      estimatedDurationMins: duration,
      vibeTags: tags.length ? tags : ["Saved"],
      summary: editDraft.summary.trim(),
      websiteUrl: editDraft.websiteUrl.trim() || undefined,
      sourceUrl: editDraft.sourceUrl.trim() || undefined,
    });
    setIsEditing(false);
  };

  // Other saved Pearls in this trip sorted by proximity to this Pearl
  const nearbySavedPearls = useMemo(() => {
    return allPearls
      .filter((p) => p.id !== pearl.id)
      .map((p) => ({
        pearl: p,
        km: haversineDistanceKm(pearl, p),
      }))
      .sort((a, b) => a.km - b.km)
      .slice(0, 3);
  }, [allPearls, pearl]);

  const mapsUrl = buildSinglePinGoogleMapsUrl(
    pearl.name,
    pearl.lat,
    pearl.lng,
    pearl.neighborhood || projectBrief.destination
  );
  const websiteUrl = pearl.websiteUrl?.trim() || undefined;
  const pastedUrl = pearl.sourceUrl || extractFirstUrl(pearl.sourceNote);
  const showPastedUrl =
    pastedUrl && pastedUrl !== websiteUrl ? pastedUrl : undefined;
  const hotelDist = projectBrief.hotel
    ? formatDistanceFromHotel(projectBrief.hotel, pearl)
    : null;

  return (
    <div className="flex flex-col gap-4 pb-8">
      {/* Top Detail Navigation Bar */}
      <div className="flex flex-wrap items-center justify-between gap-2">
        <button
          type="button"
          onClick={onBack}
          className="inline-flex min-h-[36px] items-center gap-1.5 rounded-full border border-lilac-200 bg-white px-3.5 py-1.5 text-xs font-semibold text-plum shadow-soft-sm transition hover:border-lavender hover:bg-lilac-50 hover:text-lavender-700"
        >
          <ArrowLeft className="h-3.5 w-3.5" />
          Back to Pearls
        </button>

        <div className="flex items-center gap-1.5">
          {onShowOnMap && (
            <button
              type="button"
              onClick={() => onShowOnMap(pearl)}
              className="inline-flex min-h-[36px] items-center gap-1 rounded-full border border-lilac-200 bg-lilac-50 px-3 py-1.5 text-xs font-semibold text-lavender-700 transition hover:border-lavender hover:bg-lilac-100 lg:hidden"
            >
              <MapPin className="h-3.5 w-3.5" />
              Map
            </button>
          )}
          <button
            type="button"
            onClick={() => setIsEditing((v) => !v)}
            className={`inline-flex min-h-[36px] items-center gap-1 rounded-full border px-3.5 py-1.5 text-xs font-semibold transition sm:text-[11px] ${
              isEditing
                ? "border-lavender bg-lavender text-white"
                : "border-lilac-200 bg-white text-plum-700 hover:border-lavender hover:bg-lilac-50"
            }`}
          >
            <Edit3 className="h-3.5 w-3.5 sm:h-3 sm:w-3" />
            {isEditing ? "Editing" : "Edit"}
          </button>
          <button
            type="button"
            onClick={() => {
              onDeletePearl(pearl.id);
              onBack();
            }}
            aria-label={`Delete ${pearl.name}`}
            title="Delete this Pearl"
            className="inline-flex h-9 w-9 items-center justify-center rounded-full border border-lilac-200 bg-white text-plum-600 transition hover:border-rose-accent/40 hover:bg-rose-soft hover:text-rose-ink sm:h-8 sm:w-8"
          >
            <Trash2 className="h-3.5 w-3.5" />
          </button>
        </div>
      </div>

      {/* Hero Editorial Card (or Inline Editor) */}
      {isEditing ? (
        <form
          onSubmit={handleSaveEdit}
          className="rounded-3xl border-2 border-lavender bg-white p-4 shadow-soft sm:p-5"
        >
          <p className="mb-3 font-display text-xl font-normal text-plum">
            Edit Pearl Details
          </p>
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
                placeholder="Spot name"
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
                    setEditDraft({ ...editDraft, neighborhood: e.target.value })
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
                    setEditDraft({ ...editDraft, category: e.target.value })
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
                    setEditDraft({ ...editDraft, vibeTags: e.target.value })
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
                rows={3}
                value={editDraft.summary}
                onChange={(e) =>
                  setEditDraft({ ...editDraft, summary: e.target.value })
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
                  setEditDraft({ ...editDraft, websiteUrl: e.target.value })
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
                  setEditDraft({ ...editDraft, sourceUrl: e.target.value })
                }
                placeholder="Maps, IG, TikTok, or blog URL"
                className="w-full rounded-xl border border-lilac-200 bg-lilac-50/40 px-3 py-2 text-xs text-plum placeholder:text-plum-400 focus:border-lavender focus:bg-white focus:outline-none"
              />
            </div>
          </div>

          <div className="mt-4 flex flex-col-reverse gap-2 border-t border-lilac-100 pt-3 sm:flex-row sm:justify-end">
            <button
              type="button"
              onClick={() => setIsEditing(false)}
              className="min-h-[40px] rounded-full border border-lilac-200 px-4 py-2 text-xs font-semibold text-plum-600 hover:bg-lilac-50 sm:min-h-0 sm:border-0"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="inline-flex min-h-[40px] items-center justify-center gap-1.5 rounded-full bg-lavender px-5 py-2 text-xs font-semibold text-white shadow-soft-sm hover:bg-lavender-700 sm:min-h-0"
            >
              <Check className="h-3.5 w-3.5" />
              Save Changes
            </button>
          </div>
        </form>
      ) : (
        <section className="relative rounded-3xl border border-lilac-200 bg-white p-4 shadow-soft sm:p-5">
          {/* Subtle decorative washi tape */}
          <span
            aria-hidden="true"
            className="perla-washi-lilac pointer-events-none absolute -top-2 left-8 h-3.5 w-16 -rotate-1"
          />

          <div className="flex flex-wrap items-center gap-1.5">
            <span className="font-mono text-[10px] font-semibold text-plum-400">
              #{String(pearlNumber).padStart(2, "0")}
            </span>
            <span
              className={`inline-flex items-center rounded-full px-2.5 py-0.5 text-[10px] font-semibold ${getCategoryPillStyle(
                pearl.category
              )}`}
            >
              {pearl.category}
            </span>
            <span className="inline-flex items-center gap-1 text-[11px] font-semibold text-plum-600">
              <MapPin className="h-3 w-3 shrink-0 text-lavender" />
              {pearl.neighborhood}
            </span>
          </div>

          <h2 className="mt-2 break-words font-pearl text-[26px] font-normal italic leading-tight text-plum sm:text-[30px]">
            {pearl.name}
          </h2>

          <p className="mt-2 text-xs leading-relaxed text-plum-700">
            {pearl.summary}
          </p>

          {/* Meta Chips */}
          <div className="mt-3 flex flex-wrap items-center gap-1.5">
            <span className="inline-flex items-center gap-1 rounded-full bg-lilac-50 px-2.5 py-0.5 font-mono text-[10px] text-plum-700">
              <Clock className="h-3 w-3 text-lavender" />
              ~{pearl.estimatedDurationMins}m
            </span>
            {hotelDist && (
              <span className="inline-flex items-center gap-1 rounded-full bg-butter-soft/85 px-2.5 py-0.5 font-mono text-[10px] font-medium text-butter-ink">
                <BedDouble className="h-3 w-3" />
                {hotelDist.label}
              </span>
            )}
            {pearl.vibeTags.map((tag) => (
              <span
                key={tag}
                className="rounded-full border border-lilac-200 bg-white px-2 py-0.5 text-[10px] font-medium text-plum-600"
              >
                {tag}
              </span>
            ))}
          </div>

          {/* Verified Links Row */}
          <div className="mt-3.5 flex flex-wrap items-center gap-2 border-t border-dashed border-lilac-200 pt-3">
            <a
              href={mapsUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1 rounded-full border border-lilac-200 bg-lilac-50 px-3 py-1.5 text-[11px] font-bold text-plum transition hover:border-lavender hover:bg-lilac-100 hover:text-lavender-700"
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
                title={websiteUrl}
                className="inline-flex items-center gap-1 rounded-full border border-lilac-200 bg-white px-3 py-1.5 text-[11px] font-bold text-plum-700 transition hover:border-lavender hover:bg-lilac-50 hover:text-lavender-700"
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
                title={showPastedUrl}
                className="inline-flex items-center gap-1 rounded-full border border-rose-accent/30 bg-rose-soft/55 px-3 py-1.5 text-[11px] font-bold text-rose-ink transition hover:border-rose-accent hover:bg-rose-soft"
              >
                <Link2 className="h-3 w-3" />
                {getSourceLinkLabel(showPastedUrl)}
                <ExternalLink className="h-2.5 w-2.5 opacity-70" />
              </a>
            )}
          </div>
        </section>
      )}

      {/* Personal Notes & Field Journal for this Pearl */}
      <section className="perla-notebook-sheet overflow-hidden rounded-3xl border border-lilac-200/90">
        <div className="flex items-center justify-between border-b border-dashed border-lilac-200 bg-paper-warm/90 px-4 py-2.5">
          <div className="flex items-center gap-1.5">
            <NotebookPen className="h-3.5 w-3.5 text-lavender" />
            <h3 className="text-xs font-bold text-plum">My Notes</h3>
          </div>
          <div className="flex items-center gap-1.5">
            {notesSaved ? (
              <span className="inline-flex items-center gap-1 rounded-full bg-matcha-soft px-2 py-0.5 text-[10px] font-semibold text-matcha-ink">
                <Check className="h-2.5 w-2.5" />
                Saved
              </span>
            ) : (
              <span className="text-[10px] text-plum-500">Auto-saves</span>
            )}
          </div>
        </div>

        {/* Quick Note Prompt Chips */}
        <div className="flex flex-wrap gap-1.5 border-b border-lilac-100 bg-paper-cream/90 px-3.5 py-2">
          {NOTE_PROMPTS.map((item) => (
            <button
              key={item.label}
              type="button"
              onClick={() => handleInsertPrompt(item.snippet)}
              className="rounded-full border border-lilac-200 bg-white px-3 py-1 text-[11px] font-semibold text-plum-700 transition hover:border-lavender hover:bg-lilac-50 sm:px-2.5 sm:py-0.5 sm:text-[10px]"
            >
              {item.label}
            </button>
          ))}
        </div>

        <textarea
          ref={notesRef}
          rows={5}
          value={notesDraft}
          onChange={(e) => handleNotesChange(e.target.value)}
          onBlur={() => commitNotes(notesDraft)}
          placeholder={`Jot down notes for ${pearl.name} — what to order, booking code, opening hours, or why you saved it…`}
          className="perla-paper-lined block w-full resize-y border-0 px-4 py-3 pl-10 text-xs leading-[28px] text-plum placeholder:text-plum-400 focus:outline-none"
        />
      </section>

      {/* Tailored Recommendations & Insider Tips for this Pearl */}
      <section className="rounded-3xl border border-lilac-200 bg-white p-4 shadow-soft-sm">
        <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-1.5">
            <Sparkles className="h-4 w-4 shrink-0 text-lavender" />
            <div>
              <h3 className="text-xs font-bold text-plum">
                Recommendations &amp; Insider Tips
              </h3>
              <p className="text-[10.5px] text-plum-500">
                Curated pairings &amp; local advice around {pearl.name}
              </p>
            </div>
          </div>

          <button
            type="button"
            disabled={loadingInsights}
            onClick={() => fetchInsights(true)}
            title="Refresh recommendations"
            className="inline-flex shrink-0 items-center gap-1 rounded-full border border-lilac-200 bg-lilac-50 px-3 py-1.5 text-[11px] font-semibold text-plum-700 transition hover:border-lavender hover:bg-lilac-100 disabled:opacity-50 sm:px-2.5 sm:py-1 sm:text-[10px]"
          >
            <RefreshCw
              className={`h-3 w-3 text-lavender ${
                loadingInsights ? "animate-spin" : ""
              }`}
            />
            Refresh
          </button>
        </div>

        {loadingInsights && !pearl.insights ? (
          <div className="flex items-center justify-center gap-2 rounded-2xl border border-dashed border-lilac-200 bg-paper-cream py-6 text-xs text-plum-600">
            <Loader2 className="h-4 w-4 animate-spin text-lavender" />
            <span>Finding nearby pairings &amp; insider tips…</span>
          </div>
        ) : insightsError && !pearl.insights ? (
          <div className="rounded-2xl border border-rose-accent/30 bg-rose-soft/50 p-3 text-xs text-rose-ink">
            {insightsError}
          </div>
        ) : pearl.insights ? (
          <div className="space-y-3.5">
            {/* Best Moment & Insider Tips */}
            <div className="rounded-2xl border border-dashed border-butter-ink/25 bg-butter-soft/45 p-3.5">
              <p className="flex items-center gap-1.5 text-[11px] font-bold text-butter-ink">
                <Lightbulb className="h-3.5 w-3.5 shrink-0" />
                Best Moment
              </p>
              <p className="mt-1 text-xs font-medium leading-relaxed text-plum">
                {pearl.insights.bestMoment}
              </p>

              {pearl.insights.insiderTips.length > 0 && (
                <ul className="mt-2.5 space-y-1.5 border-t border-dashed border-butter-ink/20 pt-2.5">
                  {pearl.insights.insiderTips.map((tip, i) => (
                    <li
                      key={i}
                      className="flex items-start gap-2 text-[11px] leading-relaxed text-plum-700"
                    >
                      <span className="mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full bg-lavender" />
                      <span>{tip}</span>
                    </li>
                  ))}
                </ul>
              )}
            </div>

            {/* Recommended Nearby Pairings */}
            {pearl.insights.nearbyRecommendations.length > 0 && (
              <div>
                <p className="mb-2 text-[11px] font-bold uppercase tracking-wider text-plum-500">
                  Pair Nearby with {pearl.name}
                </p>
                <div className="space-y-2.5">
                  {pearl.insights.nearbyRecommendations.map((rec) => {
                    const alreadyAdded =
                      addedRecNames.has(rec.name.toLowerCase()) ||
                      allPearls.some(
                        (p) => p.name.toLowerCase() === rec.name.toLowerCase()
                      );

                    return (
                      <div
                        key={rec.id || rec.name}
                        className="rounded-2xl border border-lilac-200 bg-paper-cream/70 p-3 transition hover:border-lavender/50 hover:bg-white"
                      >
                        <div className="flex items-start justify-between gap-2">
                          <div className="min-w-0">
                            <div className="flex flex-wrap items-center gap-1.5">
                              <span
                                className={`rounded-full px-2 py-0.5 text-[9.5px] font-semibold ${getCategoryPillStyle(
                                  rec.category
                                )}`}
                              >
                                {rec.category}
                              </span>
                              <span className="font-mono text-[10px] font-medium text-lavender-700">
                                {rec.distanceNote}
                              </span>
                            </div>
                            <h4 className="mt-1 font-pearl text-[20px] italic leading-snug text-plum">
                              {rec.name}
                            </h4>
                            <p className="text-[10.5px] text-plum-500">
                              {rec.neighborhood}
                            </p>
                          </div>

                          <button
                            type="button"
                            disabled={alreadyAdded}
                            onClick={() => handleAddRecommendation(rec)}
                            className={`inline-flex shrink-0 items-center gap-1 rounded-full px-3 py-1.5 text-[11px] font-semibold transition sm:px-2.5 sm:py-1 sm:text-[10px] ${
                              alreadyAdded
                                ? "bg-matcha-soft text-matcha-ink"
                                : "bg-lavender text-white shadow-soft-sm hover:bg-lavender-700"
                            }`}
                          >
                            {alreadyAdded ? (
                              <>
                                <Check className="h-3 w-3" />
                                Saved
                              </>
                            ) : (
                              <>
                                <Plus className="h-3 w-3" />
                                Add Pearl
                              </>
                            )}
                          </button>
                        </div>

                        <p className="mt-1.5 text-[11px] leading-relaxed text-plum-700">
                          {rec.summary}
                        </p>
                        <p className="mt-1 text-[10.5px] font-medium text-lavender-700">
                          ✦ {rec.whyPairWithThis}
                        </p>
                      </div>
                    );
                  })}
                </div>
              </div>
            )}
          </div>
        ) : null}
      </section>

      {/* Closest Other Saved Pearls in This Trip */}
      {nearbySavedPearls.length > 0 && (
        <section className="rounded-3xl border border-lilac-200 bg-paper-cream/80 p-4">
          <p className="mb-2 flex items-center gap-1.5 text-[11px] font-bold text-plum">
            <Compass className="h-3.5 w-3.5 text-lavender" />
            Closest Saved Pearls in Your Trip
          </p>
          <div className="space-y-1.5">
            {nearbySavedPearls.map(({ pearl: other, km }) => (
              <button
                key={other.id}
                type="button"
                onClick={() => onSelectOtherPearl(other)}
                className="flex w-full items-center justify-between gap-2 rounded-2xl border border-lilac-200 bg-white px-3 py-2.5 text-left transition hover:border-lavender hover:bg-lilac-50"
              >
                <div className="min-w-0">
                  <p className="truncate text-xs font-semibold text-plum">
                    {other.name}
                  </p>
                  <p className="truncate text-[10px] text-plum-500">
                    {other.neighborhood} · {other.category}
                  </p>
                </div>
                <span className="shrink-0 rounded-full bg-lilac-100 px-2.5 py-0.5 font-mono text-[10px] font-medium text-plum-700">
                  {km < 1
                    ? `${Math.max(1, Math.round(km * 13))}m walk`
                    : `${km.toFixed(1)} km`}
                </span>
              </button>
            ))}
          </div>
        </section>
      )}
    </div>
  );
}
