"use client";

import React, { useMemo, useState } from "react";
import {
  BedDouble,
  Clock,
  Compass,
  Footprints,
  Loader2,
  MapPin,
  Plus,
  Sparkles,
  Wand2,
} from "lucide-react";
import {
  HiddenPearl,
  Pearl,
  ProjectBrief,
  RecommendationBundle,
} from "@/types/perla";
import { recommendAlongWayApi } from "@/lib/apiClient";
import { formatDistanceFromHotel } from "@/lib/urlResolver";

interface HiddenPearlsTabProps {
  projectBrief: ProjectBrief;
  pearls: Pearl[];
  recommendations: RecommendationBundle | null;
  selectedHiddenId: string | null;
  onRecommendationsLoaded: (bundle: RecommendationBundle) => void;
  onFocusHiddenPearl: (hidden: HiddenPearl) => void;
  onSaveAsPearl: (hidden: HiddenPearl) => void;
  onAiModeDetected: (mode: "gemini" | "demo") => void;
}

export function HiddenPearlsTab({
  projectBrief,
  pearls,
  recommendations,
  selectedHiddenId,
  onRecommendationsLoaded,
  onFocusHiddenPearl,
  onSaveAsPearl,
  onAiModeDetected,
}: HiddenPearlsTabProps) {
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const sortedHiddenPearls = useMemo(() => {
    if (!recommendations?.hiddenPearls) return [];
    const list = [...recommendations.hiddenPearls];
    if (!projectBrief.hotel) return list;
    const hotel = projectBrief.hotel;
    return list.sort(
      (a, b) =>
        formatDistanceFromHotel(hotel, a).km -
        formatDistanceFromHotel(hotel, b).km
    );
  }, [recommendations?.hiddenPearls, projectBrief.hotel]);

  const handleDiscover = async () => {
    if (pearls.length === 0 || isLoading) return;
    setIsLoading(true);
    setError(null);

    try {
      const data = await recommendAlongWayApi({ pearls, projectBrief });

      if (data.recommendations?.aiMode) {
        onAiModeDetected(data.recommendations.aiMode);
      }

      onRecommendationsLoaded(data.recommendations);
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "Something went wrong while scouting spots along your walk."
      );
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="flex flex-col gap-4">
      {/* Soft Iridescent Pearl-Mist Taste Card with Peeking Washi Tape */}
      <div className="relative mt-1 rounded-3xl border border-lilac-200 bg-pearl-mist p-5 pt-6 shadow-soft">
        <span
          aria-hidden="true"
          className="perla-washi-lilac pointer-events-none absolute -top-2 right-8 h-4 w-16 rotate-2"
        />
        <span
          aria-hidden="true"
          className="perla-washi-butter pointer-events-none absolute -top-2 left-8 h-3.5 w-12 -rotate-3 opacity-85"
        />
        <div className="mb-2 flex items-center justify-between">
          <span className="inline-flex items-center gap-1.5 rounded-full bg-white/85 px-2.5 py-0.5 text-[11px] font-semibold text-lavender-700 shadow-soft-sm">
            <Sparkles className="h-3 w-3 text-lavender" />
            Along Your Way
          </span>
          <span className="font-mono text-[10px] text-plum-600">
            {pearls.length} pearls mapped
          </span>
        </div>

        {recommendations ? (
          <div>
            <p className="text-[11px] font-medium text-plum-600">
              Your Travel Vibe
            </p>
            <h2 className="mt-1 font-display text-xl font-medium leading-snug text-plum">
              “{recommendations.vibeProfile.headline}”
            </h2>
            <p className="mt-2 text-xs leading-relaxed text-plum-700">
              {recommendations.vibeProfile.description}
            </p>

            <div className="mt-3 flex flex-wrap gap-1.5">
              {recommendations.vibeProfile.topTasteTags.map((tag) => (
                <span
                  key={tag}
                  className="rounded-full border border-white bg-white/80 px-2.5 py-0.5 text-[11px] font-medium text-plum shadow-soft-sm"
                >
                  {tag}
                </span>
              ))}
            </div>

            <div className="mt-4 flex flex-wrap items-center justify-between gap-2 border-t border-plum/10 pt-3">
              <span className="inline-flex min-w-0 items-center gap-1 text-[11px] font-medium text-plum-700">
                <Compass className="h-3.5 w-3.5 shrink-0 text-lavender" />
                <span className="truncate">
                  Anchor:{" "}
                  <strong className="font-semibold text-plum">
                    {recommendations.vibeProfile.signatureNeighborhood}
                  </strong>
                </span>
              </span>
              <button
                type="button"
                onClick={handleDiscover}
                disabled={isLoading || pearls.length === 0}
                className="inline-flex shrink-0 items-center gap-1.5 rounded-full bg-plum px-3.5 py-2 text-[11px] font-semibold text-white transition hover:bg-lavender disabled:opacity-50 sm:py-1.5"
              >
                {isLoading ? (
                  <Loader2 className="h-3.5 w-3.5 animate-spin" />
                ) : (
                  <Wand2 className="h-3.5 w-3.5" />
                )}
                Refresh
              </button>
            </div>
          </div>
        ) : (
          <div>
            <h2 className="font-display text-2xl font-normal leading-snug text-plum">
              Discover Gems Along Your Way
            </h2>
            <p className="mt-1.5 text-xs leading-relaxed text-plum-700">
              <span className="font-semibold lowercase text-plum">perla</span>{" "}
              looks at your saved spots and hotel in{" "}
              <span className="font-semibold text-plum">
                {projectBrief.destination}
              </span>{" "}
              to recommend great cafés, galleries, and detours right along your
              route.
            </p>

            <button
              type="button"
              onClick={handleDiscover}
              disabled={isLoading || pearls.length === 0}
              className="mt-4 flex min-h-[44px] w-full items-center justify-center gap-2 rounded-full bg-plum px-4 py-2.5 text-xs font-semibold text-white shadow-soft-sm transition hover:bg-lavender disabled:cursor-not-allowed disabled:opacity-50"
            >
              {isLoading ? (
                <>
                  <Loader2 className="h-4 w-4 animate-spin" />
                  Finding spots along your route…
                </>
              ) : (
                <>
                  <Sparkles className="h-4 w-4" />
                  Find Spots Along Your Way
                </>
              )}
            </button>

            {pearls.length === 0 && (
              <p className="mt-2 text-center text-[11px] text-plum-600">
                Add at least one spot in the Pearls tab first.
              </p>
            )}
          </div>
        )}

        {error && (
          <div className="mt-3 rounded-2xl border border-rose-accent/30 bg-white/90 px-3 py-2 text-xs text-rose-ink">
            {error}
          </div>
        )}
      </div>

      {/* Natural List of Spots Along the Way */}
      {recommendations && (
        <div className="flex flex-col gap-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <h3 className="font-display text-base font-medium text-plum">
                Spots Along Your Path
              </h3>
              <span className="rounded-full bg-pearl-mist px-2.5 py-0.5 font-mono text-[11px] text-plum">
                {recommendations.hiddenPearls.length}
              </span>
            </div>
            <span className="text-[11px] text-plum-400">
              Tap card to view on map
            </span>
          </div>

          {recommendations.hiddenPearls.length === 0 ? (
            <div className="rounded-2xl border border-dashed border-lilac-300 bg-white/75 p-6 text-center">
              <p className="font-display text-sm font-medium text-plum">
                You saved all the detours from this walk!
              </p>
              <button
                type="button"
                onClick={handleDiscover}
                disabled={isLoading}
                className="mt-3 inline-flex items-center gap-1.5 rounded-full bg-lavender px-4 py-2 text-xs font-semibold text-white hover:bg-lavender-700"
              >
                <Sparkles className="h-3.5 w-3.5" />
                Find More Along Your Way
              </button>
            </div>
          ) : (
            sortedHiddenPearls.map((hidden) => {
              const isSelected = selectedHiddenId === hidden.id;
              const hotelProx = projectBrief.hotel
                ? formatDistanceFromHotel(projectBrief.hotel, hidden)
                : null;
              return (
                <div
                  key={hidden.id}
                  role="button"
                  tabIndex={0}
                  onClick={() => onFocusHiddenPearl(hidden)}
                  onKeyDown={(e) => {
                    if (e.key === "Enter" || e.key === " ") {
                      e.preventDefault();
                      onFocusHiddenPearl(hidden);
                    }
                  }}
                  className={`group cursor-pointer rounded-2xl border p-4 transition-all ${
                    isSelected
                      ? "border-lavender bg-white shadow-soft-glow"
                      : "border-lilac-200 bg-white shadow-soft-sm hover:border-lilac-300 hover:shadow-soft"
                  }`}
                >
                  <div className="flex items-start justify-between gap-2">
                    <div className="min-w-0">
                      <div className="mb-1.5 flex flex-wrap items-center gap-1.5">
                        <span className="inline-flex items-center gap-1 rounded-full bg-pearl-mist px-2.5 py-0.5 text-[10px] font-semibold text-plum">
                          <Sparkles className="h-2.5 w-2.5 text-lavender" />
                          {hidden.category}
                        </span>
                        <span className="inline-flex items-center gap-0.5 text-[11px] font-medium text-plum-600">
                          <MapPin className="h-3 w-3 shrink-0 text-rose-accent" />
                          {hidden.neighborhood}
                        </span>
                      </div>
                      <h4 className="font-pearl text-[21px] font-normal italic leading-tight text-plum transition-colors group-hover:text-lavender-700 sm:text-[23px]">
                        {hidden.name}
                      </h4>
                    </div>
                    <span className="inline-flex shrink-0 items-center gap-1 rounded-full bg-lilac-50 px-2.5 py-0.5 font-mono text-[10px] text-plum-600">
                      <Clock className="h-3 w-3 text-lavender" />
                      {hidden.estimatedDurationMins}m
                    </span>
                  </div>

                  <div className="mt-2 flex flex-wrap items-center gap-1.5">
                    {hotelProx && projectBrief.hotel && (
                      <span
                        className={`inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-[11px] font-semibold ${
                          hotelProx.isWalkable
                            ? "bg-butter-soft text-butter-ink"
                            : "bg-lilac-100 text-plum-700"
                        }`}
                      >
                        <BedDouble className="h-3 w-3 shrink-0" />
                        <span>{hotelProx.label}</span>
                      </span>
                    )}
                    {hidden.alongTheWayNote && (
                      <div className="inline-flex items-center gap-1.5 rounded-full bg-matcha-soft/75 px-2.5 py-0.5 text-[11px] font-medium text-matcha-ink">
                        <Footprints className="h-3 w-3 shrink-0" />
                        <span>{hidden.alongTheWayNote}</span>
                      </div>
                    )}
                  </div>

                  <p className="mt-2 text-xs leading-relaxed text-plum-700">
                    {hidden.summary}
                  </p>

                  <div className="mt-2.5 rounded-2xl bg-pearl-mist/65 px-3 py-2 font-hand text-[15px] leading-snug text-plum-800">
                    <span className="font-sans text-[11px] font-bold text-plum">
                      Journal note:
                    </span>{" "}
                    {hidden.whyYouWillLoveIt}
                  </div>

                  <div className="mt-3 flex flex-wrap items-center justify-between gap-2 border-t border-dashed border-lilac-200/90 pt-3">
                    <div className="flex flex-wrap gap-1">
                      {hidden.vibeTags.slice(0, 3).map((tag) => (
                        <span
                          key={tag}
                          className="rounded-full border border-lilac-200 bg-lilac-50/70 px-2 py-0.5 text-[10px] font-medium text-plum-600"
                        >
                          {tag}
                        </span>
                      ))}
                    </div>

                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        onSaveAsPearl(hidden);
                      }}
                      className="inline-flex shrink-0 items-center gap-1 rounded-full bg-lavender px-3.5 py-2 text-xs font-semibold text-white shadow-soft-sm transition hover:bg-lavender-700 sm:py-1.5"
                    >
                      <Plus className="h-3.5 w-3.5" />
                      Save as Pearl
                    </button>
                  </div>
                </div>
              );
            })
          )}
        </div>
      )}
    </div>
  );
}
