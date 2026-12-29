"use client";

import React, { useCallback, useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  ArrowLeft,
  BedDouble,
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  Compass,
  Edit3,
  ExternalLink,
  FolderHeart,
  Info,
  Map as MapIcon,
  MapPin,
  NotebookPen,
  Route,
  Settings,
  Share2,
  Sparkles,
  User,
} from "lucide-react";
import { PerlaLogo } from "./PerlaLogo";
import { CityStampIcon, getCityStampDescription } from "./CityStampIcon";
import { HandDrawnUnderline, StationeryDoodle } from "./JournalOrnaments";
import { JournalSelect } from "./JournalSelect";
import { MapCanvas } from "./MapCanvas";
import type { MapFocusTarget } from "./LeafletMap";
import { PearlsTab } from "./PearlsTab";
import { ItineraryTab } from "./ItineraryTab";
import { HiddenPearlsTab } from "./HiddenPearlsTab";
import { CanvasTab } from "./CanvasTab";
import { ProjectFormModal } from "./ProjectFormModal";
import { ExportTripModal, TripTransferTab } from "./ExportTripModal";
import { HoveringTravelAgent } from "./HoveringTravelAgent";
import { DateRangePicker } from "./DateRangePicker";
import { AuthModal } from "./AuthModal";
import { GeminiConnectModal } from "./GeminiConnectModal";
import { JournalSettingsModal } from "./JournalSettingsModal";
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
  computeTripDays,
  formatDateRange,
  HiddenPearl,
  HotelStay,
  ItineraryStop,
  Pearl,
  PROJECT_ACCENTS,
  TimelyEvent,
} from "@/types/perla";

interface PerlaWorkspaceProps {
  projectId: string;
  shareCode?: string | null;
  initialPearlId?: string | null;
}

export function PerlaWorkspace({
  projectId,
  shareCode,
  initialPearlId,
}: PerlaWorkspaceProps) {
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
    updateProjectAgentMessages,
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
  const [openPearlId, setOpenPearlId] = useState<string | null>(
    initialPearlId || null
  );
  const [mobileView, setMobileView] = useState<"plan" | "map">("plan");
  const [selectedDay, setSelectedDay] = useState<number | "all">("all");
  const [focusTarget, setFocusTarget] = useState<MapFocusTarget | null>(null);
  const [aiMode, setAiMode] = useState<"gemini" | "demo" | null>(null);
  const [briefExpanded, setBriefExpanded] = useState(false);
  const [datePickerOpen, setDatePickerOpen] = useState(false);
  const [editModalOpen, setEditModalOpen] = useState(false);
  const [shareExportOpen, setShareExportOpen] = useState(false);
  const [shareExportTab, setShareExportTab] =
    useState<TripTransferTab>("share");
  const [authModalOpen, setAuthModalOpen] = useState(false);
  const [geminiModalOpen, setGeminiModalOpen] = useState(false);
  const [settingsModalOpen, setSettingsModalOpen] = useState(false);
  const [assistantOpen, setAssistantOpen] = useState(false);
  const [toast, setToast] = useState<string | null>(null);

  const openMapIfMobile = useCallback(() => {
    if (typeof window !== "undefined" && window.innerWidth < 1024) {
      setMobileView("map");
    }
  }, []);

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
      const remote = await fetchCollaborativeFolder(activeShareId, activeVersion);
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

  const handleShowPearlOnMap = useCallback(
    (pearl: Pearl) => {
      handleSelectPearl(pearl);
      openMapIfMobile();
    },
    [handleSelectPearl, openMapIfMobile]
  );

  const handleOpenPearlDetail = useCallback(
    (pearl: Pearl | null) => {
      const nextId = pearl?.id || null;
      setOpenPearlId(nextId);
      if (pearl) {
        setActiveTab("pearls");
        setMobileView("plan");
        handleSelectPearl(pearl);
      }
      if (typeof window !== "undefined") {
        const url = new URL(window.location.href);
        if (nextId) {
          url.searchParams.set("pearl", nextId);
        } else {
          url.searchParams.delete("pearl");
        }
        window.history.replaceState({}, "", url.toString());
      }
    },
    [handleSelectPearl]
  );

  // Clear openPearlId if switching to a different trip
  useEffect(() => {
    if (!project) return;
    if (openPearlId && !project.pearls.some((p) => p.id === openPearlId)) {
      setOpenPearlId(null);
    }
  }, [project, openPearlId]);

  const handleFocusStop = useCallback(
    (dayNumber: number, stop: ItineraryStop, idx: number) => {
      setFocusTarget({
        id: `${dayNumber}-${stop.pearlId}-${idx}`,
        lat: stop.lat,
        lng: stop.lng,
        kind: "stop",
        nonce: Date.now(),
      });
      openMapIfMobile();
    },
    [openMapIfMobile]
  );

  const handleFocusEvent = useCallback(
    (ev: TimelyEvent) => {
      setFocusTarget({
        id: ev.id,
        lat: ev.lat,
        lng: ev.lng,
        kind: "event",
        nonce: Date.now(),
      });
      openMapIfMobile();
    },
    [openMapIfMobile]
  );

  const handleFocusHidden = useCallback(
    (hidden: HiddenPearl) => {
      setFocusTarget({
        id: hidden.id,
        lat: hidden.lat,
        lng: hidden.lng,
        kind: "hidden",
        nonce: Date.now(),
      });
      openMapIfMobile();
    },
    [openMapIfMobile]
  );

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
    const { initialPearls, ...briefValues } = values;
    const prevHotelKey = project.hotel
      ? `${project.hotel.name}|${project.hotel.lat}|${project.hotel.lng}`
      : "";
    const nextHotel = briefValues.hotel || null;
    const nextHotelKey = nextHotel
      ? `${nextHotel.name}|${nextHotel.lat}|${nextHotel.lng}`
      : "";

    updateProjectBrief(project.id, briefValues);
    if (initialPearls && initialPearls.length > 0) {
      for (const pearl of initialPearls) {
        addPearlToProject(project.id, pearl);
      }
    }
    setEditModalOpen(false);

    if (prevHotelKey !== nextHotelKey) {
      syncWorkspaceToHotel(nextHotel, briefValues);
      showToast(
        nextHotel
          ? `Pinned ${nextHotel.name} — updated routes & nearby picks`
          : "Cleared hotel base & updated routes"
      );
    } else if (initialPearls && initialPearls.length > 0) {
      showToast(
        `Updated trip & pinned ${initialPearls.length} new pearl${
          initialPearls.length === 1 ? "" : "s"
        }`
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
      className="flex h-[100dvh] w-full flex-col overflow-hidden overscroll-none bg-paper lg:flex-row"
    >
      {/* Left Control Panel (full-height mobile Plan view, fixed left rail on desktop) */}
      <aside
        className={`${
          mobileView === "plan" ? "flex" : "hidden"
        } min-h-0 flex-1 w-full shrink-0 flex-col bg-paper perla-dotgrid perla-journal-spine lg:flex lg:h-full lg:w-[445px] lg:flex-none lg:border-r lg:border-lilac-200 xl:w-[475px]`}
      >
        {/* Flat 2D Cardstock Top Edge + iOS Safe Area Top */}
        <div
          className={`w-full shrink-0 border-b border-plum/15 pt-[env(safe-area-inset-top)] ${accentStyle.coverBg} ${accentStyle.patternClass}`}
        >
          <div className="h-1.5 w-full" />
        </div>

        {/* Stationery Breadcrumb + Custom Trip Switcher + Actions */}
        <div className="relative z-30 flex items-center justify-between gap-1.5 border-b border-plum/15 bg-paper-cream/95 px-3 py-2 backdrop-blur-sm sm:gap-2 sm:px-4">
          <Link
            href="/"
            aria-label="Back to Travel folders"
            className="inline-flex min-h-[32px] shrink-0 items-center gap-1 rounded-xl border-[1.5px] border-plum/35 bg-paper-cream px-2.5 py-1 text-[11px] font-bold text-plum shadow-[2px_2px_0_0_rgba(38,22,62,0.07)] transition hover:border-plum hover:bg-white sm:gap-1.5 sm:px-3"
          >
            <ArrowLeft className="h-3.5 w-3.5 sm:h-3 sm:w-3" />
            <FolderHeart className="hidden h-3 w-3 text-lavender sm:inline" />
            <span>Travel</span>
          </Link>

          <div className="flex min-w-0 flex-1 items-center justify-end gap-1 sm:flex-none sm:gap-1.5">
            <JournalSelect
              ariaLabel="Switch travel project"
              variant="pill"
              align="right"
              menuMinWidthClass="w-[248px]"
              className="min-w-0 max-w-[148px] flex-1 sm:w-[158px] sm:flex-none"
              value={activeProject.id}
              onChange={(nextId) => {
                setSelectedDay("all");
                setFocusTarget(null);
                handleOpenPearlDetail(null);
                router.push(`/travel?id=${nextId}`);
              }}
              options={projects.map((p) => {
                const pAccent =
                  PROJECT_ACCENTS[p.accent] || PROJECT_ACCENTS.violet;
                return {
                  value: p.id,
                  label: p.name,
                  subtitle: p.destination,
                  badge: `${p.pearls.length}p`,
                  swatchColor: pAccent.inkAccent,
                };
              })}
            />

            <button
              type="button"
              onClick={() => {
                setShareExportTab("share");
                setShareExportOpen(true);
              }}
              aria-label="Share, import, or export trip"
              title="Share, import, or export this trip"
              className={`inline-flex h-8 w-8 shrink-0 items-center justify-center gap-1 rounded-xl border-[1.5px] text-[11px] font-bold shadow-[2px_2px_0_0_rgba(38,22,62,0.06)] transition sm:h-auto sm:w-auto sm:px-2.5 sm:py-1.5 ${
                activeProject.collaborationEnabled
                  ? "border-matcha-ink/40 bg-matcha-soft/85 text-matcha-ink hover:bg-matcha-soft"
                  : "border-plum/30 bg-paper-cream text-plum-700 hover:border-plum hover:bg-white hover:text-plum"
              }`}
            >
              <Share2 className="h-3.5 w-3.5 text-lavender sm:h-3 sm:w-3" />
              <span className="hidden sm:inline">
                {activeProject.collaborationEnabled
                  ? `Shared (${Math.max(1, activeProject.collaborators?.length || 1)})`
                  : "Share"}
              </span>
            </button>

            <button
              type="button"
              onClick={() => setAuthModalOpen(true)}
              aria-label={user ? `Account (${user.displayName})` : "Sign in"}
              title={
                user
                  ? `Signed in as ${user.displayName} — manage saved places`
                  : "Sign in to save trips & custom places"
              }
              className="inline-flex h-8 w-8 shrink-0 items-center justify-center gap-1 rounded-xl border-[1.5px] border-plum/30 bg-paper-cream text-[11px] font-bold text-plum-700 shadow-[2px_2px_0_0_rgba(38,22,62,0.06)] transition hover:border-plum hover:bg-white hover:text-plum sm:h-auto sm:w-auto sm:px-2 sm:py-1.5"
            >
              <User className="h-3.5 w-3.5 text-lavender sm:h-3 sm:w-3" />
              {user && (
                <span className="hidden max-w-[60px] truncate xl:inline">
                  {user.displayName}
                </span>
              )}
            </button>

            <button
              type="button"
              onClick={() => setGeminiModalOpen(true)}
              aria-label={
                aiMode === "gemini"
                  ? "Google Gemini connected"
                  : "Connect Google Gemini API"
              }
              title={
                aiMode === "gemini"
                  ? "Connected to Google Gemini API — click to manage"
                  : "Connect your Google Gemini API key for live AI"
              }
              className={`inline-flex h-8 w-8 shrink-0 items-center justify-center gap-1 whitespace-nowrap rounded-xl border-[1.5px] font-mono text-[10px] shadow-[2px_2px_0_0_rgba(38,22,62,0.06)] transition sm:h-auto sm:w-auto sm:px-2 sm:py-1 ${
                aiMode === "gemini"
                  ? "border-plum/35 bg-pearl-mist text-plum hover:border-plum"
                  : "border-plum/25 bg-paper-cream text-plum-600 hover:border-plum hover:bg-white hover:text-plum"
              }`}
            >
              {aiMode === "gemini" ? (
                <>
                  <Sparkles className="h-3.5 w-3.5 text-lavender sm:h-2.5 sm:w-2.5" />
                  <span className="hidden sm:inline">live</span>
                </>
              ) : (
                <>
                  <Info className="h-3.5 w-3.5 text-lavender sm:h-2.5 sm:w-2.5" />
                  <span className="hidden sm:inline">AI</span>
                </>
              )}
            </button>

            <button
              type="button"
              onClick={() => setSettingsModalOpen(true)}
              aria-label="Journal settings"
              title="Journal settings — choose your handwriting pen style"
              className="inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-xl border-[1.5px] border-plum/30 bg-paper-cream text-plum-700 shadow-[2px_2px_0_0_rgba(38,22,62,0.06)] transition hover:border-plum hover:bg-white hover:text-plum sm:h-auto sm:w-auto sm:p-1.5"
            >
              <Settings className="h-3.5 w-3.5 text-lavender sm:h-3 sm:w-3" />
            </button>
          </div>
        </div>

        {/* Opened Folder Cover Header — Flat 2D Matte Cardstock Coherent with Home Page */}
        <header
          className={`relative z-20 border-b-[1.5px] border-plum/25 px-3.5 py-3.5 sm:px-4 sm:py-4 ${accentStyle.coverBg} ${accentStyle.patternClass}`}
        >
          <div
            aria-hidden="true"
            className="perla-notebook-grain pointer-events-none absolute inset-0"
          />

          <div className="relative flex items-start gap-3">
            {/* Flat 2D Postage Stamp taped with patterned masking tape + die-cut sticker */}
            <div className="relative shrink-0 pt-1">
              <span
                aria-hidden="true"
                className={`perla-tape-flat ${accentStyle.tapeBg} ${accentStyle.tapePattern} pointer-events-none absolute -top-0.5 left-1/2 z-10 h-2.5 w-9 -translate-x-1/2 -rotate-3`}
              />
              <button
                type="button"
                onClick={() => setEditModalOpen(true)}
                title={`${getCityStampDescription(
                  activeProject.emoji,
                  activeProject.destination,
                  activeProject.name
                )} · Click to swap sticker or craft a surprise city stamp`}
                aria-label="Edit trip details and city stamp"
                className="perla-stamp-2d relative flex h-11 w-11 rotate-1 items-center justify-center rounded-xl p-1.5 transition-transform hover:-rotate-3 sm:h-12 sm:w-12"
              >
                <CityStampIcon
                  stamp={activeProject.emoji}
                  destination={activeProject.destination}
                  name={activeProject.name}
                  size={30}
                />
                <span className="absolute -bottom-2 -right-2 rotate-6">
                  <StationeryDoodle
                    variant={0}
                    fill={accentStyle.doodleFill}
                    size={17}
                  />
                </span>
              </button>
            </div>

            <div className="min-w-0 flex-1">
              {/* Row 1: Full-width Folder Title + Destination Stamp */}
              <div className="flex flex-wrap items-center gap-x-2 gap-y-1">
                <h1 className="font-handwritten text-[calc(22px*var(--perla-hw-scale))] leading-[1.2] tracking-[0.01em] text-plum sm:text-[calc(24px*var(--perla-hw-scale))]">
                  {activeProject.name}
                </h1>
                <span className="perla-ink-stamp border-plum/45 bg-paper-cream/85 text-plum">
                  {activeProject.destination.split(",")[0]}
                </span>
              </div>

              <HandDrawnUnderline
                color={accentStyle.inkAccent}
                className="mt-0.5 h-[6px] w-full max-w-[195px]"
              />

              {/* Row 2: Bubble-free Handwritten Date (inline editable) + Header Edit & Brief Actions */}
              <div className="mt-2 flex flex-wrap items-center justify-between gap-x-2 gap-y-1.5">
                <button
                  type="button"
                  onClick={() => setDatePickerOpen((v) => !v)}
                  aria-expanded={datePickerOpen}
                  title="Click to edit travel dates or switch to flexible days"
                  className="group/date inline-flex max-w-full items-baseline gap-1.5 rounded px-0.5 text-left transition hover:bg-[#FFF09E]/65 focus:outline-none focus-visible:ring-2 focus-visible:ring-plum/40"
                >
                  <span className="font-handwritten text-[calc(14px*var(--perla-hw-scale))] leading-[1.2] tracking-[0.01em] text-plum-900 underline decoration-plum/30 decoration-dotted underline-offset-[5px] group-hover/date:decoration-plum sm:text-[calc(14.5px*var(--perla-hw-scale))]">
                    {formatDateRange(
                      activeProject.startDate,
                      activeProject.endDate,
                      activeProject.dateMode,
                      activeProject.flexibleDays,
                      activeProject.flexibleWindow
                    )}
                  </span>
                  {activeProject.dateMode !== "flexible" && (
                    <span className="shrink-0 font-handwritten text-[calc(12.5px*var(--perla-hw-scale))] leading-none text-plum-700/90">
                      /{" "}
                      {computeTripDays(
                        activeProject.startDate,
                        activeProject.endDate,
                        activeProject.dateMode,
                        activeProject.flexibleDays
                      )}
                      d
                    </span>
                  )}
                  <ChevronDown
                    className={`h-3 w-3 shrink-0 self-center text-plum-700/75 transition-transform duration-150 group-hover/date:text-plum ${
                      datePickerOpen ? "rotate-180" : ""
                    }`}
                  />
                </button>

                <div className="flex shrink-0 items-center gap-1">
                  <button
                    type="button"
                    onClick={() => setAssistantOpen(true)}
                    aria-label="Open perla assistant"
                    className="inline-flex items-center gap-1 rounded-xl border-[1.5px] border-plum/75 bg-plum px-2.5 py-1 text-[11px] font-semibold text-white shadow-[2px_2px_0_0_rgba(38,22,62,0.18)] transition hover:bg-lavender lg:hidden"
                  >
                    <Sparkles className="h-3 w-3" />
                    <span>Ask</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => setEditModalOpen(true)}
                    aria-label="Edit trip details, dates, and color theme"
                    title="Edit trip brief, dates, color theme & hotel"
                    className="inline-flex items-center gap-1 rounded-xl border-[1.5px] border-plum/45 bg-paper-cream/95 px-2.5 py-1 text-[11px] font-semibold text-plum shadow-[2px_2px_0_0_rgba(38,22,62,0.08)] transition hover:border-plum hover:bg-white"
                  >
                    <Edit3 className="h-3 w-3 text-lavender" />
                    <span>Edit</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => setBriefExpanded((v) => !v)}
                    title="Toggle trip brief & instructions"
                    className={`inline-flex items-center gap-1 rounded-xl border-[1.5px] px-2.5 py-1 text-[11px] font-semibold shadow-[2px_2px_0_0_rgba(38,22,62,0.06)] transition ${
                      briefExpanded
                        ? "border-plum bg-white text-plum"
                        : "border-plum/30 bg-paper-cream/85 text-plum-700 hover:border-plum hover:bg-white hover:text-plum"
                    }`}
                  >
                    <span>Brief</span>
                    {briefExpanded ? (
                      <ChevronUp className="h-3 w-3" />
                    ) : (
                      <ChevronDown className="h-3 w-3" />
                    )}
                  </button>
                </div>
              </div>
            </div>
          </div>

          {/* Direct Inline Date Range Picker Dropdown */}
          {datePickerOpen && (
            <div className="relative mt-3">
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

          {/* Hotel Base Bar — Flat 2D Vintage Key-Tag Ledger Strip */}
          <div className="relative mt-3 flex flex-wrap items-center justify-between gap-2 rounded-xl border-[1.5px] border-dashed border-plum/30 bg-paper-cream/90 px-3 py-1.5 shadow-[2px_2px_0_0_rgba(38,22,62,0.05)]">
            {activeProject.hotel ? (
              <div className="flex min-w-0 flex-1 items-center gap-1.5 sm:gap-2">
                <span
                  aria-hidden="true"
                  className="h-2 w-2 shrink-0 rounded-full border border-plum/45 bg-butter-soft"
                />
                <span className="hidden shrink-0 font-mono text-[9.5px] uppercase tracking-[0.12em] text-plum-600/80 sm:inline">
                  Stay
                </span>
                <button
                  type="button"
                  onClick={() => {
                    setFocusTarget({
                      id: "hotel-base",
                      lat: activeProject.hotel!.lat,
                      lng: activeProject.hotel!.lng,
                      kind: "hotel",
                      nonce: Date.now(),
                    });
                    openMapIfMobile();
                  }}
                  className="flex min-w-0 items-center gap-1.5 text-left text-[11.5px] font-semibold text-plum hover:underline"
                >
                  <BedDouble className="h-3.5 w-3.5 shrink-0 text-lavender" />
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
                  className="inline-flex shrink-0 items-center gap-0.5 rounded-lg border border-plum/20 bg-white px-2 py-0.5 text-[10px] font-semibold text-plum-700 transition hover:border-plum hover:text-plum"
                >
                  Maps
                  <ExternalLink className="h-2.5 w-2.5" />
                </a>
              </div>
            ) : (
              <span className="flex min-w-0 flex-1 items-center gap-1.5 text-[11px] font-medium text-plum-700/85">
                <BedDouble className="h-3.5 w-3.5 shrink-0 text-plum-600" />
                <span className="truncate">
                  Pin your hotel to prioritize nearby spots
                </span>
              </span>
            )}
            <button
              type="button"
              onClick={() => setEditModalOpen(true)}
              className="shrink-0 rounded-lg border border-plum/30 bg-white px-2.5 py-0.5 text-[10px] font-bold text-plum transition hover:border-plum hover:bg-lilac-50"
            >
              {activeProject.hotel ? "Change" : "+ Hotel"}
            </button>
          </div>

          {/* Collapsible High-Level Brief & Places Drawer — Taped Cotton Index Card */}
          {briefExpanded && (
            <div className="perla-folder-page relative mt-3.5 rounded-xl border-[1.5px] border-plum/55 py-3 pl-7 pr-3.5 shadow-[3px_3px_0_0_rgba(38,22,62,0.09)]">
              <span
                aria-hidden="true"
                className={`perla-tape-flat ${accentStyle.tapeBg} ${accentStyle.tapePattern} pointer-events-none absolute -top-2 left-1/2 h-3.5 w-16 -translate-x-1/2 -rotate-1`}
              />
              <div className="mb-1.5 flex items-center justify-between border-b border-dashed border-plum/20 pb-1">
                <span className="inline-flex items-center gap-1 font-mono text-[9.5px] uppercase tracking-[0.14em] text-plum-600">
                  <NotebookPen className="h-3 w-3" />
                  Journal Note
                </span>
              </div>
              <p className="font-typewriter text-[12.5px] leading-[1.65] tracking-[-0.01em] text-plum-900/90">
                {activeProject.instructions ||
                  "No high-level notes yet — tap Edit to add your pace, dream cafes, and trip brief."}
              </p>
              {activeProject.placesToGo && (
                <p className="mt-2 flex items-start gap-1.5 border-t border-dotted border-plum/20 pt-2 text-[11px] font-semibold text-lavender-700">
                  <MapPin className="mt-0.5 h-3 w-3 shrink-0 text-lavender" />
                  <span>{activeProject.placesToGo}</span>
                </p>
              )}
            </div>
          )}
        </header>

        {/* Desktop 4-Tab Switcher — Tactile Stationery Index Tabs */}
        <nav
          aria-label="perla workspace views"
          className="hidden border-b-[1.5px] border-plum/20 bg-paper-warm/90 px-3 py-2 lg:block"
        >
          <div className="grid grid-cols-4 gap-1.5">
            <button
              type="button"
              onClick={() => setActiveTab("pearls")}
              className={`flex items-center justify-center gap-1 rounded-xl border-[1.5px] px-1.5 py-2 text-[11px] font-semibold transition ${
                activeTab === "pearls"
                  ? "border-plum/75 bg-paper-cream text-plum shadow-[2px_2px_0_0_rgba(38,22,62,0.12)]"
                  : "border-transparent bg-transparent text-plum-600 hover:border-plum/25 hover:bg-paper-cream/70 hover:text-plum"
              }`}
            >
              <Compass
                className="h-3.5 w-3.5 shrink-0"
                style={{
                  color:
                    activeTab === "pearls" ? accentStyle.inkAccent : undefined,
                }}
              />
              <span>Pearls</span>
              <span
                className={`rounded-md border px-1.5 py-0.2 font-mono text-[10px] ${
                  activeTab === "pearls"
                    ? "border-plum/30 text-plum"
                    : "border-plum/15 bg-paper-cream text-plum-600"
                }`}
                style={
                  activeTab === "pearls"
                    ? { backgroundColor: accentStyle.coverHex }
                    : undefined
                }
              >
                {activeProject.pearls.length}
              </span>
            </button>

            <button
              type="button"
              onClick={() => setActiveTab("itinerary")}
              className={`flex items-center justify-center gap-1 rounded-xl border-[1.5px] px-1.5 py-2 text-[11px] font-semibold transition ${
                activeTab === "itinerary"
                  ? "border-plum/75 bg-paper-cream text-plum shadow-[2px_2px_0_0_rgba(38,22,62,0.12)]"
                  : "border-transparent bg-transparent text-plum-600 hover:border-plum/25 hover:bg-paper-cream/70 hover:text-plum"
              }`}
            >
              <Route
                className="h-3.5 w-3.5 shrink-0"
                style={{
                  color:
                    activeTab === "itinerary"
                      ? accentStyle.inkAccent
                      : undefined,
                }}
              />
              <span>Itinerary</span>
            </button>

            <button
              type="button"
              onClick={() => setActiveTab("hidden")}
              className={`flex items-center justify-center gap-1 whitespace-nowrap rounded-xl border-[1.5px] px-1 py-2 text-[10px] font-semibold transition ${
                activeTab === "hidden"
                  ? "border-plum/75 bg-paper-cream text-plum shadow-[2px_2px_0_0_rgba(38,22,62,0.12)]"
                  : "border-transparent bg-transparent text-plum-600 hover:border-plum/25 hover:bg-paper-cream/70 hover:text-plum"
              }`}
            >
              <Sparkles
                className="h-3 w-3 shrink-0"
                style={{
                  color:
                    activeTab === "hidden" ? accentStyle.inkAccent : undefined,
                }}
              />
              <span>Along Your Way</span>
            </button>

            <button
              type="button"
              onClick={() => setActiveTab("canvas")}
              className={`flex items-center justify-center gap-1 rounded-xl border-[1.5px] px-1.5 py-2 text-[11px] font-semibold transition ${
                activeTab === "canvas"
                  ? "border-plum/75 bg-butter-soft/90 text-plum shadow-[2px_2px_0_0_rgba(38,22,62,0.12)]"
                  : "border-transparent bg-transparent text-plum-600 hover:border-plum/25 hover:bg-paper-cream/70 hover:text-plum"
              }`}
            >
              <NotebookPen className="h-3.5 w-3.5 shrink-0 text-butter-ink" />
              <span>Canvas</span>
            </button>
          </div>
        </nav>

        {/* Scrollable Tab Content */}
        <div className="perla-scroll flex-1 overflow-y-auto px-3.5 py-4 sm:px-4">
          {activeTab === "pearls" && (
            <PearlsTab
              projectBrief={projectBrief}
              accent={activeProject.accent}
              pearls={activeProject.pearls}
              selectedPearlId={
                focusTarget?.kind === "pearl" ? focusTarget.id : null
              }
              activePearlId={openPearlId}
              canResetSeed={canResetSeed}
              onSelectPearl={handleSelectPearl}
              onShowPearlOnMap={handleShowPearlOnMap}
              onOpenPearlDetail={handleOpenPearlDetail}
              onAddPearl={(pearl) => addPearlToProject(activeProject.id, pearl)}
              onUpdatePearl={(pearlId, patch) =>
                updatePearlInProject(activeProject.id, pearlId, patch)
              }
              onDeletePearl={(pearlId) => {
                deletePearlFromProject(activeProject.id, pearlId);
                if (openPearlId === pearlId) handleOpenPearlDetail(null);
              }}
              onResetSeed={() => {
                resetProjectPearls(activeProject.id);
                setSelectedDay("all");
                setFocusTarget(null);
                handleOpenPearlDetail(null);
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
              pearls={activeProject.pearls}
              canvas={activeProject.canvas}
              onChangeCanvas={(nextCanvas) =>
                updateProjectCanvas(activeProject.id, nextCanvas)
              }
            />
          )}
        </div>
      </aside>

      {/* Right Interactive Map */}
      <main
        className={`${
          mobileView === "map" ? "flex" : "hidden"
        } relative min-h-0 flex-1 flex-col bg-lilac-100 lg:flex`}
      >
        {/* Compact Mobile Map Top Bar with Safe Area Top */}
        <div
          className={`flex items-center justify-between gap-2 border-b-[1.5px] border-plum/20 px-3 pt-[max(0.5rem,env(safe-area-inset-top))] pb-2 lg:hidden ${accentStyle.coverBg} ${accentStyle.patternClass}`}
        >
          <div className="flex min-w-0 items-center gap-2">
            <span className="perla-stamp-2d flex h-8 w-8 shrink-0 items-center justify-center rounded-xl p-0.5">
              <CityStampIcon
                stamp={activeProject.emoji}
                destination={activeProject.destination}
                name={activeProject.name}
                size={22}
              />
            </span>
            <span className="truncate font-display text-lg text-plum">
              {activeProject.name}
            </span>
          </div>

          <div className="flex shrink-0 items-center gap-1.5">
            <button
              type="button"
              onClick={() => setAssistantOpen(true)}
              aria-label="Open perla assistant"
              className="inline-flex items-center gap-1 rounded-full bg-iris-grad px-3 py-1.5 text-[11px] font-semibold text-white shadow-soft-sm"
            >
              <Sparkles className="h-3 w-3" />
              <span>Ask</span>
            </button>
            <button
              type="button"
              onClick={() => setMobileView("plan")}
              className="inline-flex items-center gap-1 rounded-full border border-lilac-200 bg-white px-3 py-1.5 text-[11px] font-semibold text-plum shadow-soft-sm"
            >
              <ArrowLeft className="h-3 w-3" />
              <span>Plan</span>
            </button>
          </div>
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
            onOpenPearlDetail={(pearl) => {
              setActiveTab("pearls");
              setMobileView("plan");
              handleOpenPearlDetail(pearl);
            }}
            onSaveHiddenPearl={handleSaveHidden}
            onSaveTimelyEvent={handleSaveEvent}
          />
        </div>
      </main>

      {/* Perla Assistant — Hanging top-right ribbon on desktop, bottom sheet from any tab on mobile */}
      <HoveringTravelAgent
        projectId={activeProject.id}
        projectBrief={projectBrief}
        pearls={activeProject.pearls}
        savedMessages={activeProject.agentMessages}
        open={assistantOpen}
        onOpenChange={setAssistantOpen}
        onMessagesChange={(nextMsgs) =>
          updateProjectAgentMessages(activeProject.id, nextMsgs)
        }
        onAddPearl={(pearl) =>
          addPearlToProject(activeProject.id, pearl, "perla assistant")
        }
        onSelectPearl={handleSelectPearl}
        onSetHotel={handleSetHotelFromAgent}
        onAiModeDetected={setAiMode}
      />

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
            className={`relative flex min-h-[48px] flex-col items-center justify-center gap-0.5 rounded-2xl px-1 py-1.5 text-[10px] font-semibold transition ${
              mobileView === "plan" && activeTab === "pearls"
                ? "bg-lavender text-white shadow-soft-sm"
                : "text-plum-600"
            }`}
          >
            <div className="relative">
              <Compass className="h-4 w-4" />
              {activeProject.pearls.length > 0 && (
                <span
                  className={`absolute -right-3 -top-1.5 rounded-full px-1 font-mono text-[8.5px] leading-tight ${
                    mobileView === "plan" && activeTab === "pearls"
                      ? "bg-white/25 text-white"
                      : "bg-lilac-200 text-plum-800"
                  }`}
                >
                  {activeProject.pearls.length}
                </span>
              )}
            </div>
            <span className="truncate">Pearls</span>
          </button>

          <button
            type="button"
            onClick={() => {
              setActiveTab("itinerary");
              setMobileView("plan");
            }}
            className={`flex min-h-[48px] flex-col items-center justify-center gap-0.5 rounded-2xl px-1 py-1.5 text-[10px] font-semibold transition ${
              mobileView === "plan" && activeTab === "itinerary"
                ? "bg-lavender text-white shadow-soft-sm"
                : "text-plum-600"
            }`}
          >
            <Route className="h-4 w-4" />
            <span className="truncate">Itinerary</span>
          </button>

          <button
            type="button"
            aria-label="Along Your Way"
            onClick={() => {
              setActiveTab("hidden");
              setMobileView("plan");
            }}
            className={`flex min-h-[48px] flex-col items-center justify-center gap-0.5 rounded-2xl px-1 py-1.5 text-[10px] font-semibold transition ${
              mobileView === "plan" && activeTab === "hidden"
                ? "bg-pearl-mist text-plum shadow-soft-sm"
                : "text-plum-600"
            }`}
          >
            <Sparkles className="h-4 w-4" />
            <span className="truncate">Along Way</span>
          </button>

          <button
            type="button"
            onClick={() => {
              setActiveTab("canvas");
              setMobileView("plan");
            }}
            className={`flex min-h-[48px] flex-col items-center justify-center gap-0.5 rounded-2xl px-1 py-1.5 text-[10px] font-semibold transition ${
              mobileView === "plan" && activeTab === "canvas"
                ? "bg-butter-soft text-butter-ink shadow-soft-sm"
                : "text-plum-600"
            }`}
          >
            <NotebookPen className="h-4 w-4" />
            <span className="truncate">Canvas</span>
          </button>

          <button
            type="button"
            onClick={() => setMobileView("map")}
            className={`flex min-h-[48px] flex-col items-center justify-center gap-0.5 rounded-2xl px-1 py-1.5 text-[10px] font-semibold transition ${
              mobileView === "map"
                ? "bg-plum text-white shadow-soft-sm"
                : "text-plum-600"
            }`}
          >
            <MapIcon className="h-4 w-4" />
            <span className="truncate">Map</span>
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

      <ExportTripModal
        open={shareExportOpen}
        project={activeProject}
        projects={projects}
        initialTab={shareExportTab}
        onClose={() => setShareExportOpen(false)}
        onImportProjects={(incoming) => {
          importProjects(incoming);
          showToast(`Imported ${incoming.length} travel folder(s)`);
        }}
        onProjectUpdated={upsertProject}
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
            url
              ? "Saved Google Map link to this trip"
              : "Removed saved Google Map link"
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

      <JournalSettingsModal
        open={settingsModalOpen}
        onClose={() => setSettingsModalOpen(false)}
      />
    </div>
  );
}
