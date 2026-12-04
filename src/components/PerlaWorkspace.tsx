"use client";

import React, { useCallback, useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  ArrowLeft,
  BedDouble,
  Calendar,
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  Cloud,
  Compass,
  Download,
  Edit3,
  ExternalLink,
  FolderHeart,
  Info,
  Map as MapIcon,
  MapPin,
  NotebookPen,
  Route,
  Sparkles,
  User,
} from "lucide-react";
import { PerlaLogo } from "./PerlaLogo";
import { CityStampIcon } from "./CityStampIcon";
import { Y2KSparkleSticker } from "./Y2KStickers";
import { MapCanvas } from "./MapCanvas";
import type { MapFocusTarget } from "./LeafletMap";
import { PearlsTab } from "./PearlsTab";
import { ItineraryTab } from "./ItineraryTab";
import { HiddenPearlsTab } from "./HiddenPearlsTab";
import { CanvasTab } from "./CanvasTab";
import { ProjectFormModal } from "./ProjectFormModal";
import { WorkspaceSyncModal } from "./WorkspaceSyncModal";
import { ExportTripModal } from "./ExportTripModal";
import { HoveringTravelAgent } from "./HoveringTravelAgent";
import { DateRangePicker } from "./DateRangePicker";
import { AuthModal } from "./AuthModal";
import { GeminiConnectModal } from "./GeminiConnectModal";
import { useAuth } from "@/hooks/useAuth";
import { buildSinglePinGoogleMapsUrl } from "@/lib/exportTrip";
import { reanchorItineraryWithHotel } from "@/lib/itineraryEditor";
import { recommendAlongWayApi } from "@/lib/apiClient";
import {
  fetchCollaborativeFolder,
  joinCollaborativeFolder,
} from "@/lib/collabClient";
import {
  CreateProjectInput,
  useTravelProjects,
} from "@/hooks/useTravelProjects";
import { SEED_TRAVEL_PROJECTS } from "@/data/seedProjects";
import {
  ActiveTab,
  formatDateRange,
  HiddenPearl,
  HotelStay,
  ItineraryStop,
  Pearl,
  PROJECT_ACCENTS,
  ProjectAccent,
  TimelyEvent,
} from "@/types/perla";

interface PerlaWorkspaceProps {
  projectId: string;
  shareCode?: string | null;
}

export function PerlaWorkspace({ projectId, shareCode }: PerlaWorkspaceProps) {
  const router = useRouter();
  const { user } = useAuth();
  const {
    projects,
    hydrated,
    updateProjectBrief,
    addPearlToProject,
    updatePearlInProject,
    deletePearlFromProject,
    resetProjectPearls,
    setProjectItinerary,
    setProjectTimelyEvents,
    saveTimelyEventToProject,
    setProjectRecommendations,
    saveHiddenPearlToProject,
    setProjectHotel,
    updateProjectCanvas,
    importProjects,
    upsertProject,
  } = useTravelProjects();

  const normalizedShareCode = shareCode?.trim().toUpperCase() || null;

  const project = useMemo(() => {
    if (normalizedShareCode) {
      const byShare = projects.find(
        (p) => p.shareId?.toUpperCase() === normalizedShareCode
      );
      if (byShare) return byShare;
    }
    return projects.find((p) => p.id === projectId) || null;
  }, [projects, projectId, normalizedShareCode]);

  const [joiningShared, setJoiningShared] = useState(false);
  const [joinSharedError, setJoinSharedError] = useState<string | null>(null);

  const [activeTab, setActiveTab] = useState<ActiveTab>("pearls");
  const [mobileView, setMobileView] = useState<"plan" | "map">("plan");
  const [selectedDay, setSelectedDay] = useState<number | "all">("all");
  const [focusTarget, setFocusTarget] = useState<MapFocusTarget | null>(null);
  const [aiMode, setAiMode] = useState<"gemini" | "demo" | null>(null);
  const [briefExpanded, setBriefExpanded] = useState(false);
  const [datePickerOpen, setDatePickerOpen] = useState(false);
  const [editModalOpen, setEditModalOpen] = useState(false);
  const [syncModalOpen, setSyncModalOpen] = useState(false);
  const [exportModalOpen, setExportModalOpen] = useState(false);
  const [authModalOpen, setAuthModalOpen] = useState(false);
  const [geminiModalOpen, setGeminiModalOpen] = useState(false);
  const [toast, setToast] = useState<string | null>(null);

  // Check initial Gemini API connection status
  useEffect(() => {
    const apiBase = (process.env.NEXT_PUBLIC_API_BASE_URL || "").replace(
      /\/$/,
      ""
    );
    fetch(`${apiBase}/api/gemini/connect`)
      .then(async (res) => {
        const ct = res.headers.get("content-type") || "";
        if (!res.ok || !ct.includes("application/json")) return;
        const data = (await res.json()) as { configured?: boolean };
        setAiMode(data.configured ? "gemini" : "demo");
      })
      .catch(() => {});
  }, []);

  // Trigger Leaflet invalidateSize when switching into the mobile Map view
  useEffect(() => {
    if (mobileView === "map") {
      const t = window.setTimeout(() => {
        window.dispatchEvent(new Event("resize"));
      }, 60);
      return () => window.clearTimeout(t);
    }
  }, [mobileView]);

  const showToast = useCallback((message: string) => {
    setToast(message);
    window.setTimeout(() => {
      setToast((prev) => (prev === message ? null : prev));
    }, 3200);
  }, []);

  // Auto-join shared collaborative folder when opened via invite link (/travel?share=PERLA-XXXX-XXXX)
  const hasSharedLoaded = Boolean(
    normalizedShareCode &&
      project?.shareId?.toUpperCase() === normalizedShareCode
  );
  useEffect(() => {
    if (!normalizedShareCode || hasSharedLoaded) return;
    let cancelled = false;
    setJoiningShared(true);
    setJoinSharedError(null);
    joinCollaborativeFolder({ code: normalizedShareCode, actor: user })
      .then((joined) => {
        if (cancelled) return;
        upsertProject(joined, true);
        showToast(`Joined shared trip “${joined.name}”`);
      })
      .catch((err) => {
        if (cancelled) return;
        setJoinSharedError(
          err instanceof Error ? err.message : "Could not open shared trip."
        );
      })
      .finally(() => {
        if (!cancelled) setJoiningShared(false);
      });
    return () => {
      cancelled = true;
    };
  }, [normalizedShareCode, hasSharedLoaded, user, upsertProject, showToast]);

  // Live multi-user polling for active collaborative folders
  const activeShareId = project?.collaborationEnabled ? project.shareId : null;
  const activeVersion = project?.version || 0;
  useEffect(() => {
    if (!activeShareId) return;
    let cancelled = false;

    const pullLatest = async () => {
      const remote = await fetchCollaborativeFolder(activeShareId);
      if (cancelled || !remote) return;
      if ((remote.version || 0) > activeVersion) {
        upsertProject(remote, true);
        if (remote.lastEditedBy && remote.lastEditedBy !== user?.displayName) {
          showToast(`Updated by ${remote.lastEditedBy}`);
        }
      }
    };

    const interval = window.setInterval(pullLatest, 4500);
    const onFocus = () => {
      pullLatest();
    };
    window.addEventListener("focus", onFocus);
    return () => {
      cancelled = true;
      window.clearInterval(interval);
      window.removeEventListener("focus", onFocus);
    };
  }, [activeShareId, activeVersion, upsertProject, user?.displayName, showToast]);

  const handleSelectPearl = useCallback((pearl: Pearl) => {
    setFocusTarget({
      id: pearl.id,
      lat: pearl.lat,
      lng: pearl.lng,
      kind: "pearl",
      nonce: Date.now(),
    });
  }, []);

  const handleFocusStop = useCallback(
    (dayNumber: number, stop: ItineraryStop, idx: number) => {
      setFocusTarget({
        id: `${dayNumber}-${stop.pearlId}-${idx}`,
        lat: stop.lat,
        lng: stop.lng,
        kind: "stop",
        nonce: Date.now(),
      });
    },
    []
  );

  const handleFocusEvent = useCallback((ev: TimelyEvent) => {
    setFocusTarget({
      id: ev.id,
      lat: ev.lat,
      lng: ev.lng,
      kind: "event",
      nonce: Date.now(),
    });
  }, []);

  const handleFocusHidden = useCallback((hidden: HiddenPearl) => {
    setFocusTarget({
      id: hidden.id,
      lat: hidden.lat,
      lng: hidden.lng,
      kind: "hidden",
      nonce: Date.now(),
    });
  }, []);

  const handleSaveHidden = useCallback(
    (hidden: HiddenPearl) => {
      if (!project) return;
      const saved = saveHiddenPearlToProject(project.id, hidden);
      setFocusTarget({
        id: saved.id,
        lat: saved.lat,
        lng: saved.lng,
        kind: "pearl",
        nonce: Date.now(),
      });
      showToast(`Saved “${saved.name}” to ${project.name}`);
    },
    [project, saveHiddenPearlToProject, showToast]
  );

  const handleSaveEvent = useCallback(
    (ev: TimelyEvent) => {
      if (!project) return;
      const saved = saveTimelyEventToProject(project.id, ev);
      showToast(`Pinned “${ev.title}” to your Pearls`);
      setFocusTarget({
        id: saved.id,
        lat: saved.lat,
        lng: saved.lng,
        kind: "pearl",
        nonce: Date.now(),
      });
    },
    [project, saveTimelyEventToProject, showToast]
  );

  const syncWorkspaceToHotel = useCallback(
    (
      nextHotel: HotelStay | null,
      updatedBriefOverride?: Partial<CreateProjectInput>
    ) => {
      if (!project) return;

      // 1. Fly map immediately to the new hotel pin
      if (nextHotel) {
        setFocusTarget({
          id: "hotel-base",
          lat: nextHotel.lat,
          lng: nextHotel.lng,
          kind: "hotel",
          nonce: Date.now(),
        });
      }

      // 2. Dynamically re-anchor existing itinerary day starts & transit times from new hotel
      if (project.itinerary) {
        const reanchored = reanchorItineraryWithHotel(
          project.itinerary,
          nextHotel
        );
        setProjectItinerary(project.id, reanchored);
      }

      // 3. Dynamically refresh Along Way recommendations around the new hotel
      if (project.pearls.length > 0) {
        const nextBrief = {
          name: updatedBriefOverride?.name ?? project.name,
          destination: updatedBriefOverride?.destination ?? project.destination,
          placesToGo: updatedBriefOverride?.placesToGo ?? project.placesToGo,
          dateMode: updatedBriefOverride?.dateMode ?? project.dateMode,
          startDate: updatedBriefOverride?.startDate ?? project.startDate,
          endDate: updatedBriefOverride?.endDate ?? project.endDate,
          flexibleDays:
            updatedBriefOverride?.flexibleDays ?? project.flexibleDays,
          flexibleWindow:
            updatedBriefOverride?.flexibleWindow ?? project.flexibleWindow,
          hotel: nextHotel,
          instructions:
            updatedBriefOverride?.instructions ?? project.instructions,
        };
        recommendAlongWayApi({
          pearls: project.pearls,
          projectBrief: nextBrief,
        })
          .then((res) => {
            if (res.recommendations) {
              setProjectRecommendations(project.id, res.recommendations);
            }
          })
          .catch(() => {
            // Keep existing recommendations if offline
          });
      }
    },
    [project, setProjectItinerary, setProjectRecommendations]
  );

  const handleUpdateBrief = (values: CreateProjectInput) => {
    if (!project) return;
    const prevHotelKey = project.hotel
      ? `${project.hotel.name}|${project.hotel.lat}|${project.hotel.lng}`
      : "";
    const nextHotel = values.hotel || null;
    const nextHotelKey = nextHotel
      ? `${nextHotel.name}|${nextHotel.lat}|${nextHotel.lng}`
      : "";

    updateProjectBrief(project.id, values);
    setEditModalOpen(false);

    if (prevHotelKey !== nextHotelKey) {
      syncWorkspaceToHotel(nextHotel, values);
      showToast(
        nextHotel
          ? `Pinned ${nextHotel.name} — updated routes & nearby picks`
          : "Cleared hotel base & updated routes"
      );
    } else {
      showToast("Updated trip brief & dates");
    }
  };

  const handleSetHotelFromAgent = useCallback(
    (hotel: HotelStay) => {
      if (!project) return;
      setProjectHotel(project.id, hotel, "Perla Assistant");
      syncWorkspaceToHotel(hotel);
      showToast(`Pinned ${hotel.name} — updated routes & nearby picks`);
    },
    [project, setProjectHotel, syncWorkspaceToHotel, showToast]
  );

  if (joiningShared && !project) {
    return (
      <div className="flex min-h-screen flex-col items-center justify-center bg-lilac-50 bg-soft-mesh p-6 text-center">
        <div className="max-w-md rounded-3xl border border-lilac-200 bg-white p-8 shadow-soft">
          <div className="mx-auto mb-4 flex justify-center">
            <PerlaLogo size={48} />
          </div>
          <h1 className="font-display text-2xl font-normal text-plum">
            Joining Shared Trip…
          </h1>
          <p className="mt-2 font-mono text-xs text-plum-600">
            {normalizedShareCode}
          </p>
        </div>
      </div>
    );
  }

  if (hydrated && !project) {
    return (
      <div className="flex min-h-screen flex-col items-center justify-center bg-lilac-50 bg-soft-mesh p-6 text-center">
        <div className="max-w-md rounded-3xl border border-lilac-200 bg-white p-8 shadow-soft">
          <div className="mx-auto mb-4 flex justify-center">
            <PerlaLogo size={52} />
          </div>
          <h1 className="font-display text-2xl font-normal text-plum">
            Travel Folder Not Found
          </h1>
          <p className="mt-2 text-xs leading-relaxed text-plum-600">
            {joinSharedError ||
              "This travel plan may have been removed or collaboration may be paused. Head back to your Travel folder to open or join a plan."}
          </p>
          <Link
            href="/"
            className="mt-5 inline-flex items-center gap-2 rounded-full bg-lavender px-5 py-2.5 text-xs font-semibold text-white shadow-soft-sm hover:bg-lavender-700"
          >
            <ArrowLeft className="h-4 w-4" />
            Back to Travel Folder
          </Link>
        </div>
      </div>
    );
  }

  const activeProject = project || SEED_TRAVEL_PROJECTS[0];
  const accentStyle =
    PROJECT_ACCENTS[activeProject.accent] || PROJECT_ACCENTS.violet;
  const canResetSeed = SEED_TRAVEL_PROJECTS.some(
    (s) => s.id === activeProject.id
  );

  const projectBrief = {
    name: activeProject.name,
    destination: activeProject.destination,
    placesToGo: activeProject.placesToGo,
    dateMode: activeProject.dateMode,
    startDate: activeProject.startDate,
    endDate: activeProject.endDate,
    flexibleDays: activeProject.flexibleDays,
    flexibleWindow: activeProject.flexibleWindow,
    hotel: activeProject.hotel || null,
    instructions: activeProject.instructions,
  };

  return (
    <div
      data-perla-theme={activeProject.accent}
      className="flex h-[100dvh] w-full flex-col overflow-hidden bg-paper lg:flex-row"
    >
      {/* Left Control Panel (full-height mobile Plan view, fixed left rail on desktop) */}
      <aside
        className={`${
          mobileView === "plan" ? "flex" : "hidden"
        } min-h-0 flex-1 w-full shrink-0 flex-col bg-paper perla-dotgrid perla-journal-spine lg:flex lg:h-full lg:w-[445px] lg:flex-none lg:border-r lg:border-lilac-200 xl:w-[475px]`}
      >
        {/* Signature Project Color Ribbon with Y2K Gloss */}
        <div className={`perla-y2k-gloss h-2 w-full shrink-0 ${accentStyle.bg}`} />

        {/* Soft Lavender Breadcrumb + Project Switcher + Online Share */}
        <div className="flex items-center justify-between gap-1.5 border-b border-lilac-200/80 bg-paper-cream/90 px-3 py-2 backdrop-blur-sm sm:gap-2 sm:px-4">
          <Link
            href="/"
            aria-label="Back to Travel folders"
            className="inline-flex shrink-0 items-center gap-1 rounded-full border border-lilac-300/80 bg-white px-2.5 py-1 text-[11px] font-bold text-plum-700 shadow-soft-sm transition hover:border-lavender hover:text-lavender-700 sm:gap-1.5 sm:px-3"
          >
            <ArrowLeft className="h-3 w-3" />
            <FolderHeart className="hidden h-3 w-3 text-lavender sm:inline" />
            <span>Travel</span>
          </Link>

          <div className="flex min-w-0 items-center gap-1 sm:gap-1.5">
            <select
              aria-label="Switch travel project"
              value={activeProject.id}
              onChange={(e) => {
                setSelectedDay("all");
                setFocusTarget(null);
                router.push(`/travel?id=${e.target.value}`);
              }}
              className="max-w-[116px] truncate rounded-full border border-lilac-200 bg-white px-2 py-1 text-[11px] font-semibold text-plum focus:border-lavender focus:outline-none sm:max-w-[148px] sm:px-2.5"
            >
              {projects.map((p) => (
                <option key={p.id} value={p.id}>
                  {p.name}
                </option>
              ))}
            </select>

            <button
              type="button"
              onClick={() => setExportModalOpen(true)}
              title="Export to Google Maps, Markdown, or PDF"
              className="inline-flex shrink-0 items-center gap-1 rounded-full border border-lilac-200 bg-white px-2 py-1 text-[11px] font-bold text-plum-700 transition hover:border-lavender hover:bg-lilac-100 sm:px-2.5"
            >
              <Download className="h-3 w-3 text-lavender" />
              <span className="hidden sm:inline">Export</span>
            </button>

            <button
              type="button"
              onClick={() => setSyncModalOpen(true)}
              title="Share Trip ID & collaborate together"
              className={`inline-flex shrink-0 items-center gap-1 rounded-full border px-2 py-1 text-[11px] font-bold transition sm:px-2.5 ${
                activeProject.collaborationEnabled
                  ? "border-matcha-ink/25 bg-matcha-soft/80 text-matcha-ink hover:bg-matcha-soft"
                  : "border-lilac-200 bg-white text-plum-700 hover:border-lavender hover:bg-lilac-100"
              }`}
            >
              <Cloud className="h-3 w-3 text-lavender" />
              <span className="hidden sm:inline">
                {activeProject.collaborationEnabled
                  ? `Shared (${Math.max(1, activeProject.collaborators?.length || 1)})`
                  : "Share"}
              </span>
            </button>

            <button
              type="button"
              onClick={() => setAuthModalOpen(true)}
              title={
                user
                  ? `Signed in as ${user.displayName} — manage saved places`
                  : "Sign in to save trips & custom places"
              }
              className="inline-flex shrink-0 items-center gap-1 rounded-full border border-lilac-200 bg-white px-2 py-1 text-[11px] font-bold text-plum-700 transition hover:border-lavender hover:bg-lilac-100"
            >
              <User className="h-3 w-3 text-lavender" />
              {user && (
                <span className="hidden max-w-[60px] truncate xl:inline">
                  {user.displayName}
                </span>
              )}
            </button>

            <button
              type="button"
              onClick={() => setGeminiModalOpen(true)}
              title={
                aiMode === "gemini"
                  ? "Connected to Google Gemini API (gemini-4-hydrogen) — click to manage"
                  : "Connect your Google Gemini API key for live AI"
              }
              className={`hidden shrink-0 whitespace-nowrap items-center gap-1 rounded-full border px-2 py-0.5 font-mono text-[10px] transition sm:inline-flex ${
                aiMode === "gemini"
                  ? "border-lavender/30 bg-pearl-mist text-plum hover:brightness-95"
                  : "border-lilac-200 bg-white text-plum-600 hover:border-lavender hover:text-plum"
              }`}
            >
              {aiMode === "gemini" ? (
                <>
                  <Sparkles className="h-2.5 w-2.5 text-lavender" />
                  <span>live</span>
                </>
              ) : (
                <>
                  <Info className="h-2.5 w-2.5 text-lavender" />
                  <span>AI</span>
                </>
              )}
            </button>
          </div>
        </div>

        {/* Project Identity Header */}
        <header className="border-b border-lilac-200/80 bg-white/95 px-4 py-3.5">
          <div className="flex items-center justify-between gap-2">
            <div className="flex min-w-0 items-center gap-3">
              {/* Unique Per-Trip Postage Stamp Icon (updates with each folder & stamp choice) */}
              <button
                type="button"
                onClick={() => setEditModalOpen(true)}
                title="Change city stamp, color theme, or trip brief"
                aria-label={`Change ${activeProject.name} city stamp`}
                className="perla-stamp group relative flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl p-1.5 transition-transform duration-200 hover:-rotate-3 hover:scale-105"
              >
                <CityStampIcon
                  stamp={activeProject.emoji}
                  destination={activeProject.destination}
                  name={activeProject.name}
                  size={34}
                />
                <Y2KSparkleSticker
                  size={16}
                  className="absolute -right-1.5 -top-1.5 rotate-12 transition-transform group-hover:scale-110"
                />
              </button>
              <div className="min-w-0">
                <div className="flex items-center gap-2">
                  <h1 className="truncate font-display text-[26px] font-normal leading-tight tracking-tight text-plum">
                    {activeProject.name}
                  </h1>
                  <span
                    className={`perla-y2k-gloss inline-flex shrink-0 items-center gap-1 rounded-full border px-2.5 py-0.5 text-[10px] font-semibold ${accentStyle.bg} ${accentStyle.border} ${accentStyle.text}`}
                  >
                    {activeProject.destination.split(",")[0]}
                  </span>
                </div>
                <div className="mt-1 flex flex-wrap items-center gap-2">
                  <button
                    type="button"
                    onClick={() => setDatePickerOpen((v) => !v)}
                    aria-expanded={datePickerOpen}
                    title="Click to select exact dates or flexible days"
                    className="inline-flex items-center gap-1.5 rounded-full border border-lilac-200 bg-lilac-50 px-2.5 py-0.5 font-mono text-[11px] text-plum transition hover:border-lavender hover:bg-lilac-100"
                  >
                    <Calendar className="h-3 w-3 text-lavender" />
                    <span>
                      {formatDateRange(
                        activeProject.startDate,
                        activeProject.endDate,
                        activeProject.dateMode,
                        activeProject.flexibleDays,
                        activeProject.flexibleWindow
                      )}
                    </span>
                    <ChevronDown
                      className={`h-3 w-3 text-plum-600 transition-transform ${
                        datePickerOpen ? "rotate-180" : ""
                      }`}
                    />
                  </button>

                  {/* Quick Folder Color Theme Dots */}
                  <div
                    role="group"
                    aria-label="Folder color theme"
                    className="inline-flex items-center gap-1 rounded-full border border-lilac-200 bg-lilac-50/80 px-2 py-1"
                  >
                    {(Object.keys(PROJECT_ACCENTS) as ProjectAccent[]).map(
                      (key) => {
                        const swatch = PROJECT_ACCENTS[key];
                        const isSelected = activeProject.accent === key;
                        return (
                          <button
                            key={key}
                            type="button"
                            onClick={() => {
                              if (activeProject.accent === key) return;
                              updateProjectBrief(activeProject.id, {
                                accent: key,
                              });
                              showToast(`Color theme: ${swatch.label}`);
                            }}
                            title={`Switch folder color to ${swatch.label}`}
                            aria-label={`Switch folder color to ${swatch.label}`}
                            aria-pressed={isSelected}
                            className={`h-3.5 w-3.5 rounded-full transition-transform ${
                              swatch.bg
                            } ${
                              isSelected
                                ? "scale-110 ring-2 ring-plum/50 ring-offset-1 ring-offset-white"
                                : "opacity-75 hover:scale-110 hover:opacity-100"
                            }`}
                          />
                        );
                      }
                    )}
                  </div>
                </div>
              </div>
            </div>

            <div className="flex shrink-0 items-center gap-1">
              <button
                type="button"
                onClick={() => setEditModalOpen(true)}
                title="Edit trip brief, hotel & dates"
                className="rounded-xl border border-lilac-200 bg-lilac-50 p-1.5 text-plum-600 transition hover:border-lilac-300 hover:bg-lilac-100 hover:text-plum"
              >
                <Edit3 className="h-3.5 w-3.5" />
              </button>
              <button
                type="button"
                onClick={() => setBriefExpanded((v) => !v)}
                title="Toggle trip brief & instructions"
                className="inline-flex items-center gap-1 rounded-xl border border-lilac-200 bg-white px-2.5 py-1.5 text-[11px] font-semibold text-plum-700 transition hover:border-lavender hover:bg-lilac-50"
              >
                Brief
                {briefExpanded ? (
                  <ChevronUp className="h-3 w-3" />
                ) : (
                  <ChevronDown className="h-3 w-3" />
                )}
              </button>
            </div>
          </div>

          {/* Direct Inline Date Range Picker Dropdown */}
          {datePickerOpen && (
            <div className="mt-2.5">
              <DateRangePicker
                value={{
                  dateMode: activeProject.dateMode || "exact",
                  startDate: activeProject.startDate || "2026-07-10",
                  endDate: activeProject.endDate || "2026-07-14",
                  flexibleDays: activeProject.flexibleDays || 4,
                  flexibleWindow: activeProject.flexibleWindow || "Anytime",
                }}
                onChange={(next) => {
                  updateProjectBrief(activeProject.id, {
                    dateMode: next.dateMode,
                    startDate: next.dateMode === "exact" ? next.startDate : "",
                    endDate: next.dateMode === "exact" ? next.endDate : "",
                    flexibleDays:
                      next.dateMode === "flexible"
                        ? next.flexibleDays
                        : undefined,
                    flexibleWindow:
                      next.dateMode === "flexible"
                        ? next.flexibleWindow
                        : undefined,
                  });
                }}
                onDone={() => {
                  setDatePickerOpen(false);
                  showToast("Updated travel dates");
                }}
              />
            </div>
          )}

          {/* Hotel Base Bar — Vintage Hotel Key-Tag Strip */}
          <div className="mt-2.5 flex items-center justify-between gap-2 rounded-2xl border border-dashed border-butter-ink/30 bg-butter-soft/45 px-3 py-1.5">
            {activeProject.hotel ? (
              <div className="flex min-w-0 flex-1 items-center gap-2">
                <span
                  aria-hidden="true"
                  className="h-2.5 w-2.5 shrink-0 rounded-full border border-butter-ink/35 bg-white shadow-inner"
                />
                <button
                  type="button"
                  onClick={() =>
                    setFocusTarget({
                      id: "hotel-base",
                      lat: activeProject.hotel!.lat,
                      lng: activeProject.hotel!.lng,
                      kind: "hotel",
                      nonce: Date.now(),
                    })
                  }
                  className="flex min-w-0 items-center gap-1.5 text-left text-[11px] font-bold text-butter-ink hover:underline"
                >
                  <BedDouble className="h-3.5 w-3.5 shrink-0" />
                  <span className="truncate">
                    {activeProject.hotel.name}
                    {activeProject.hotel.neighborhood
                      ? ` · ${activeProject.hotel.neighborhood}`
                      : ""}
                  </span>
                </button>
                <a
                  href={buildSinglePinGoogleMapsUrl(
                    activeProject.hotel.name,
                    activeProject.hotel.lat,
                    activeProject.hotel.lng,
                    activeProject.hotel.neighborhood ||
                      activeProject.destination
                  )}
                  target="_blank"
                  rel="noopener noreferrer"
                  title="Open Hotel in Google Maps"
                  className="inline-flex shrink-0 items-center gap-0.5 rounded-full bg-white/85 px-2 py-0.5 text-[10px] font-semibold text-plum transition hover:bg-white hover:text-lavender-700"
                >
                  Maps
                  <ExternalLink className="h-2.5 w-2.5" />
                </a>
              </div>
            ) : (
              <span className="flex items-center gap-1.5 text-[11px] font-medium text-plum-600">
                <span
                  aria-hidden="true"
                  className="h-2.5 w-2.5 shrink-0 rounded-full border border-butter-ink/35 bg-white shadow-inner"
                />
                <BedDouble className="h-3.5 w-3.5 text-butter-ink" />
                Add hotel to prioritize nearby spots
              </span>
            )}
            <button
              type="button"
              onClick={() => setEditModalOpen(true)}
              className="shrink-0 rounded-full bg-white/90 px-2.5 py-0.5 text-[10px] font-bold text-plum shadow-soft-sm transition hover:bg-white"
            >
              {activeProject.hotel ? "Change" : "+ Add Hotel"}
            </button>
          </div>

          {/* Collapsible High-Level Brief & Places Drawer — Taped Index Card */}
          {briefExpanded && (
            <div className="relative mt-4 rounded-2xl border border-dashed border-lilac-300 bg-paper-warm p-3.5 pt-4 shadow-soft-sm">
              <span
                aria-hidden="true"
                className="perla-washi-lilac pointer-events-none absolute -top-2 left-1/2 h-3.5 w-16 -translate-x-1/2 -rotate-1"
              />
              <p className="font-pearl text-[18px] italic leading-snug text-plum-800">
                {activeProject.instructions ||
                  "No high-level notes yet — tap edit to add your trip brief~"}
              </p>
              {activeProject.placesToGo && (
                <p className="mt-2 flex items-start gap-1.5 border-t border-dashed border-lilac-200 pt-2 text-[11px] font-semibold text-lavender-700">
                  <MapPin className="mt-0.5 h-3 w-3 shrink-0" />
                  <span>{activeProject.placesToGo}</span>
                </p>
              )}
            </div>
          )}
        </header>

        {/* Desktop 4-Tab Switcher (Mobile uses the thumb-friendly bottom app bar) */}
        <nav
          aria-label="perla workspace views"
          className="hidden border-b border-lilac-200/80 bg-lilac-50 px-3 py-2.5 lg:block"
        >
          <div className="grid grid-cols-4 gap-1 rounded-2xl border border-lilac-200 bg-white p-1 shadow-soft-sm">
            <button
              type="button"
              onClick={() => setActiveTab("pearls")}
              className={`flex items-center justify-center gap-1 rounded-xl px-1.5 py-2 text-[11px] font-semibold transition ${
                activeTab === "pearls"
                  ? "bg-lavender text-white shadow-soft-sm"
                  : "text-plum-600 hover:bg-lilac-50 hover:text-plum"
              }`}
            >
              <Compass
                className={`h-3.5 w-3.5 shrink-0 ${
                  activeTab === "pearls" ? "text-white" : "text-lavender"
                }`}
              />
              <span>Pearls</span>
              <span
                className={`rounded-full px-1.5 py-0.2 font-mono text-[10px] ${
                  activeTab === "pearls"
                    ? "bg-white/25 text-white"
                    : "bg-lilac-100 text-plum-700"
                }`}
              >
                {activeProject.pearls.length}
              </span>
            </button>

            <button
              type="button"
              onClick={() => setActiveTab("itinerary")}
              className={`flex items-center justify-center gap-1 rounded-xl px-1.5 py-2 text-[11px] font-semibold transition ${
                activeTab === "itinerary"
                  ? "bg-lavender text-white shadow-soft-sm"
                  : "text-plum-600 hover:bg-lilac-50 hover:text-plum"
              }`}
            >
              <Route
                className={`h-3.5 w-3.5 shrink-0 ${
                  activeTab === "itinerary" ? "text-white" : "text-lavender"
                }`}
              />
              <span>Itinerary</span>
            </button>

            <button
              type="button"
              onClick={() => setActiveTab("hidden")}
              className={`flex items-center justify-center gap-1 rounded-xl px-1 py-2 text-[10px] font-semibold whitespace-nowrap transition ${
                activeTab === "hidden"
                  ? "bg-pearl-mist text-plum shadow-soft-sm"
                  : "text-plum-600 hover:bg-lilac-50 hover:text-plum"
              }`}
            >
              <Sparkles className="h-3 w-3 shrink-0 text-lavender" />
              <span>Along Your Way</span>
            </button>

            <button
              type="button"
              onClick={() => setActiveTab("canvas")}
              className={`flex items-center justify-center gap-1 rounded-xl px-1.5 py-2 text-[11px] font-semibold transition ${
                activeTab === "canvas"
                  ? "bg-butter-soft text-butter-ink shadow-soft-sm"
                  : "text-plum-600 hover:bg-lilac-50 hover:text-plum"
              }`}
            >
              <NotebookPen className="h-3.5 w-3.5 shrink-0 text-butter-ink" />
              <span>Canvas</span>
            </button>
          </div>
        </nav>

        {/* Scrollable Tab Content */}
        <div className="perla-scroll flex-1 overflow-y-auto px-4 py-4">
          {activeTab === "pearls" && (
            <PearlsTab
              projectBrief={projectBrief}
              pearls={activeProject.pearls}
              selectedPearlId={
                focusTarget?.kind === "pearl" ? focusTarget.id : null
              }
              canResetSeed={canResetSeed}
              onSelectPearl={handleSelectPearl}
              onAddPearl={(pearl) => addPearlToProject(activeProject.id, pearl)}
              onUpdatePearl={(pearlId, patch) =>
                updatePearlInProject(activeProject.id, pearlId, patch)
              }
              onDeletePearl={(pearlId) =>
                deletePearlFromProject(activeProject.id, pearlId)
              }
              onResetSeed={() => {
                resetProjectPearls(activeProject.id);
                setSelectedDay("all");
                setFocusTarget(null);
                showToast(`Restored ${activeProject.name} starter pearls`);
              }}
              onAiModeDetected={setAiMode}
            />
          )}

          {activeTab === "itinerary" && (
            <ItineraryTab
              projectBrief={projectBrief}
              pearls={activeProject.pearls}
              itinerary={activeProject.itinerary}
              timelyEvents={activeProject.timelyEvents || null}
              selectedDay={selectedDay}
              onSelectDay={setSelectedDay}
              onItineraryGenerated={(plan) =>
                setProjectItinerary(activeProject.id, plan)
              }
              onTimelyEventsLoaded={(bundle) =>
                setProjectTimelyEvents(activeProject.id, bundle)
              }
              onFocusStop={handleFocusStop}
              onFocusEvent={handleFocusEvent}
              onSaveEventAsPearl={handleSaveEvent}
              onAiModeDetected={setAiMode}
            />
          )}

          {activeTab === "hidden" && (
            <HiddenPearlsTab
              projectBrief={projectBrief}
              pearls={activeProject.pearls}
              recommendations={activeProject.recommendations}
              selectedHiddenId={
                focusTarget?.kind === "hidden" ? focusTarget.id : null
              }
              onRecommendationsLoaded={(bundle) =>
                setProjectRecommendations(activeProject.id, bundle)
              }
              onFocusHiddenPearl={handleFocusHidden}
              onSaveAsPearl={handleSaveHidden}
              onAiModeDetected={setAiMode}
            />
          )}

          {activeTab === "canvas" && (
            <CanvasTab
              projectBrief={projectBrief}
              canvas={activeProject.canvas}
              onChangeCanvas={(nextCanvas) =>
                updateProjectCanvas(activeProject.id, nextCanvas)
              }
            />
          )}
        </div>
      </aside>

      {/* Right Interactive Map + Desktop-only Hovering Perla Assistant */}
      <main
        className={`${
          mobileView === "map" ? "flex" : "hidden"
        } relative min-h-0 flex-1 flex-col bg-lilac-100 lg:flex`}
      >
        {/* Compact Mobile Map Top Bar */}
        <div className="flex items-center justify-between border-b border-lilac-200/80 bg-paper-cream/95 px-3 py-2 backdrop-blur-sm lg:hidden">
          <div className="flex min-w-0 items-center gap-2">
            <span className="perla-stamp flex h-7 w-7 shrink-0 items-center justify-center rounded-lg p-0.5">
              <CityStampIcon
                stamp={activeProject.emoji}
                destination={activeProject.destination}
                name={activeProject.name}
                size={20}
              />
            </span>
            <span className="truncate font-display text-lg text-plum">
              {activeProject.name}
            </span>
          </div>
          <button
            type="button"
            onClick={() => setMobileView("plan")}
            className="inline-flex shrink-0 items-center gap-1 rounded-full border border-lilac-200 bg-white px-3 py-1 text-[11px] font-semibold text-plum shadow-soft-sm"
          >
            Back to Plan
          </button>
        </div>

        <div className="relative flex-1">
          <MapCanvas
            projectId={activeProject.id}
            destination={activeProject.destination}
            activeTab={activeTab}
            hotel={activeProject.hotel || null}
            pearls={activeProject.pearls}
            itinerary={activeProject.itinerary}
            timelyEvents={activeProject.timelyEvents?.events || []}
            hiddenPearls={activeProject.recommendations?.hiddenPearls || []}
            selectedDay={selectedDay}
            onSelectDay={setSelectedDay}
            focusTarget={focusTarget}
            accentHex={accentStyle.hex}
            onSelectPearl={handleSelectPearl}
            onSaveHiddenPearl={handleSaveHidden}
            onSaveTimelyEvent={handleSaveEvent}
          />

          {/* Hovering Perla Assistant docked on right side of map (hidden on mobile) */}
          <HoveringTravelAgent
            projectBrief={projectBrief}
            pearls={activeProject.pearls}
            onAddPearl={(pearl) =>
              addPearlToProject(activeProject.id, pearl, "Perla Assistant")
            }
            onSelectPearl={handleSelectPearl}
            onSetHotel={handleSetHotelFromAgent}
            onAiModeDetected={setAiMode}
          />
        </div>
      </main>

      {/* Mobile App Bottom Navigation Bar */}
      <nav
        aria-label="Mobile app navigation"
        className="shrink-0 border-t border-lilac-200 bg-paper-cream/95 px-1.5 pt-1.5 pb-[max(0.5rem,env(safe-area-inset-bottom))] shadow-[0_-6px_20px_-10px_rgba(38,22,62,0.12)] backdrop-blur-md lg:hidden"
      >
        <div className="grid grid-cols-5 gap-1">
          <button
            type="button"
            onClick={() => {
              setActiveTab("pearls");
              setMobileView("plan");
            }}
            className={`flex flex-col items-center justify-center gap-0.5 rounded-2xl py-1.5 text-[10px] font-semibold transition ${
              mobileView === "plan" && activeTab === "pearls"
                ? "bg-lavender text-white shadow-soft-sm"
                : "text-plum-600"
            }`}
          >
            <Compass className="h-4 w-4" />
            <span>Pearls</span>
          </button>

          <button
            type="button"
            onClick={() => {
              setActiveTab("itinerary");
              setMobileView("plan");
            }}
            className={`flex flex-col items-center justify-center gap-0.5 rounded-2xl py-1.5 text-[10px] font-semibold transition ${
              mobileView === "plan" && activeTab === "itinerary"
                ? "bg-lavender text-white shadow-soft-sm"
                : "text-plum-600"
            }`}
          >
            <Route className="h-4 w-4" />
            <span>Itinerary</span>
          </button>

          <button
            type="button"
            onClick={() => {
              setActiveTab("hidden");
              setMobileView("plan");
            }}
            className={`flex flex-col items-center justify-center gap-0.5 rounded-2xl px-0.5 py-1.5 text-[9.5px] font-semibold whitespace-nowrap transition ${
              mobileView === "plan" && activeTab === "hidden"
                ? "bg-pearl-mist text-plum shadow-soft-sm"
                : "text-plum-600"
            }`}
          >
            <Sparkles className="h-4 w-4" />
            <span>Along Your Way</span>
          </button>

          <button
            type="button"
            onClick={() => {
              setActiveTab("canvas");
              setMobileView("plan");
            }}
            className={`flex flex-col items-center justify-center gap-0.5 rounded-2xl py-1.5 text-[10px] font-semibold transition ${
              mobileView === "plan" && activeTab === "canvas"
                ? "bg-butter-soft text-butter-ink shadow-soft-sm"
                : "text-plum-600"
            }`}
          >
            <NotebookPen className="h-4 w-4" />
            <span>Canvas</span>
          </button>

          <button
            type="button"
            onClick={() => setMobileView("map")}
            className={`flex flex-col items-center justify-center gap-0.5 rounded-2xl py-1.5 text-[10px] font-semibold transition ${
              mobileView === "map"
                ? "bg-plum text-white shadow-soft-sm"
                : "text-plum-600"
            }`}
          >
            <MapIcon className="h-4 w-4" />
            <span>Map</span>
          </button>
        </div>
      </nav>

      {/* Soft Confirmation Toast (visible on both Mobile & Desktop views) */}
      {toast && (
        <div className="pointer-events-none fixed bottom-20 left-1/2 z-[700] -translate-x-1/2 lg:bottom-6">
          <div className="inline-flex max-w-[90vw] items-center gap-2 rounded-full border border-lilac-300 bg-plum px-4 py-2 text-xs font-medium text-white shadow-soft-hover">
            <CheckCircle2 className="h-4 w-4 shrink-0 text-lilac-200" />
            <span className="truncate">{toast}</span>
          </div>
        </div>
      )}

      <ProjectFormModal
        open={editModalOpen}
        mode="edit"
        initialProject={activeProject}
        onClose={() => setEditModalOpen(false)}
        onSubmit={handleUpdateBrief}
      />

      <WorkspaceSyncModal
        open={syncModalOpen}
        projects={projects}
        activeProject={activeProject}
        onClose={() => setSyncModalOpen(false)}
        onImportProjects={(incoming) => {
          importProjects(incoming);
          showToast(`Imported ${incoming.length} travel folder(s)`);
        }}
        onProjectUpdated={upsertProject}
      />

      <ExportTripModal
        open={exportModalOpen}
        project={activeProject}
        onClose={() => setExportModalOpen(false)}
        onSaveGoogleMapUrl={(url) => {
          upsertProject(
            {
              ...activeProject,
              googleMapUrl: url || undefined,
              updatedAt: new Date().toISOString(),
            },
            false
          );
          showToast(
            url ? "Saved Google Map link to this trip" : "Removed saved Google Map link"
          );
        }}
      />

      <AuthModal
        open={authModalOpen}
        onClose={() => setAuthModalOpen(false)}
        folderCount={projects.length}
        activeTripName={activeProject.name}
        onPinCustomPlaceToTrip={(place) => {
          const added = addPearlToProject(activeProject.id, {
            name: place.name,
            lat: place.lat,
            lng: place.lng,
            category: place.category,
            neighborhood: place.neighborhood || place.city,
            estimatedDurationMins: place.estimatedDurationMins,
            vibeTags: place.vibeTags,
            summary: place.notes,
            sourceNote: "Added from My Customized Places",
            sourceUrl: place.sourceUrl,
          });
          setFocusTarget({
            id: added.id,
            lat: added.lat,
            lng: added.lng,
            kind: "pearl",
            nonce: Date.now(),
          });
          showToast(`Added “${place.name}” from your saved places`);
        }}
      />

      <GeminiConnectModal
        open={geminiModalOpen}
        onClose={() => setGeminiModalOpen(false)}
        onStatusChange={(configured) => {
          setAiMode(configured ? "gemini" : "demo");
          if (configured) {
            showToast("Connected live to Google Gemini (gemini-4-hydrogen)");
          }
        }}
      />
    </div>
  );
}
