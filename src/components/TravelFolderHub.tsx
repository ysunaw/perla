"use client";

import React, { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  ArrowUpRight,
  BedDouble,
  Edit3,
  FolderHeart,
  HelpCircle,
  LogIn,
  MapPin,
  NotebookPen,
  Plus,
  RotateCcw,
  Search,
  Share2,
  Smartphone,
  Sparkles,
  Trash2,
  User,
  X,
} from "lucide-react";
import { PerlaLogo } from "./PerlaLogo";
import { CityStampIcon, getCityStampDescription } from "./CityStampIcon";
import { RetroPostmarkStamp } from "./Y2KStickers";
import { ProjectFormModal } from "./ProjectFormModal";
import { ExportTripModal } from "./ExportTripModal";
import { LaunchIntroPage } from "./LaunchIntroPage";
import { AuthModal } from "./AuthModal";
import { GeminiConnectModal } from "./GeminiConnectModal";
import { InstallAppModal, usePwaInstall } from "./PwaInstallPrompt";
import { useAuth } from "@/hooks/useAuth";
import {
  CreateProjectInput,
  useTravelProjects,
} from "@/hooks/useTravelProjects";
import {
  computeTripDays,
  formatDateRange,
  ProjectAccent,
  TravelProject,
} from "@/types/perla";

/**
 * Flat 2D matte cardstock colorways + subtle Japanese stationery cover patterns & patterned washi tapes.
 */
const FLAT_FOLDER_PALETTE: Record<
  ProjectAccent,
  {
    coverBg: string;
    patternClass: string;
    tapeBg: string;
    tapePattern: string;
    inkAccent: string;
    doodleFill: string;
  }
> = {
  violet: {
    coverBg: "bg-[#EAE2FF]",
    patternClass: "perla-pattern-polka",
    tapeBg: "bg-[#F5E9B8]/90",
    tapePattern: "perla-tape-stripes",
    inkAccent: "#7251FF",
    doodleFill: "#FFF1B8",
  },
  magenta: {
    coverBg: "bg-[#FFE1EE]",
    patternClass: "perla-pattern-grid",
    tapeBg: "bg-[#E2D8FF]/90",
    tapePattern: "perla-tape-dots",
    inkAccent: "#D94688",
    doodleFill: "#FFD1E6",
  },
  lime: {
    coverBg: "bg-[#E3F5C8]",
    patternClass: "perla-pattern-diag",
    tapeBg: "bg-[#FFE2CC]/90",
    tapePattern: "perla-tape-gingham",
    inkAccent: "#4E8E35",
    doodleFill: "#FFF1B8",
  },
  tangerine: {
    coverBg: "bg-[#FFE5D3]",
    patternClass: "perla-pattern-cross",
    tapeBg: "bg-[#D5ECFF]/90",
    tapePattern: "perla-tape-stripes",
    inkAccent: "#D96032",
    doodleFill: "#FFD79E",
  },
  cyan: {
    coverBg: "bg-[#DBF0FF]",
    patternClass: "perla-pattern-waves",
    tapeBg: "bg-[#FFE0EE]/90",
    tapePattern: "perla-tape-dots",
    inkAccent: "#2784BA",
    doodleFill: "#FFF1B8",
  },
};

function HandDrawnUnderline({
  color,
  delayMs = 0,
}: {
  color: string;
  delayMs?: number;
}) {
  return (
    <svg
      viewBox="0 0 180 8"
      fill="none"
      preserveAspectRatio="none"
      className="mt-1 h-[6px] w-full max-w-[200px]"
      aria-hidden="true"
    >
      <path
        d="M1.5 5.2C32 2.2 66 6.4 102 3.8C132 1.8 158 5.4 178.5 3.6"
        stroke={color}
        strokeOpacity="0.65"
        strokeWidth="1.65"
        strokeLinecap="round"
        className="perla-ink-draw"
        style={delayMs ? { animationDelay: `${delayMs}ms` } : undefined}
      />
    </svg>
  );
}

/**
 * Flat 2D die-cut paper sticker doodles for folder postage-stamp corners (wiggle on card hover).
 */
function HandDrawnDoodle({
  variant,
  fill,
}: {
  variant: 0 | 1 | 2;
  fill: string;
}) {
  if (variant === 0) {
    return (
      <svg
        width="21"
        height="21"
        viewBox="0 0 26 26"
        fill="none"
        className="perla-cutout-sticker perla-sticker-on-hover pointer-events-none select-none"
        aria-hidden="true"
      >
        <path
          d="M13 3.2L15.5 9.6L22.2 10.1L17 14.5L18.6 21.2L13 17.6L7.4 21.1L9 14.4L3.9 10L10.5 9.6L13 3.2Z"
          fill="#FFFDF9"
          stroke="#FFFDF9"
          strokeWidth="4.2"
          strokeLinejoin="round"
        />
        <path
          d="M13 3.2L15.5 9.6L22.2 10.1L17 14.5L18.6 21.2L13 17.6L7.4 21.1L9 14.4L3.9 10L10.5 9.6L13 3.2Z"
          fill={fill}
          stroke="#26163E"
          strokeWidth="1.45"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
      </svg>
    );
  }
  if (variant === 1) {
    return (
      <svg
        width="20"
        height="20"
        viewBox="0 0 26 26"
        fill="none"
        className="perla-cutout-sticker perla-sticker-on-hover pointer-events-none select-none"
        aria-hidden="true"
      >
        <path
          d="M13.1 20.8C13.1 20.8 5.1 15.8 5.1 10.3C5.1 7.6 7.3 5.7 9.8 5.7C11.4 5.7 12.6 6.6 13.1 7.9C13.7 6.6 14.8 5.7 16.4 5.7C18.9 5.7 20.9 7.6 20.9 10.3C20.9 15.8 13.1 20.8 13.1 20.8Z"
          fill="#FFFDF9"
          stroke="#FFFDF9"
          strokeWidth="4.2"
          strokeLinejoin="round"
        />
        <path
          d="M13.1 20.8C13.1 20.8 5.1 15.8 5.1 10.3C5.1 7.6 7.3 5.7 9.8 5.7C11.4 5.7 12.6 6.6 13.1 7.9C13.7 6.6 14.8 5.7 16.4 5.7C18.9 5.7 20.9 7.6 20.9 10.3C20.9 15.8 13.1 20.8 13.1 20.8Z"
          fill={fill}
          stroke="#26163E"
          strokeWidth="1.45"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
      </svg>
    );
  }
  return (
    <svg
      width="21"
      height="21"
      viewBox="0 0 26 26"
      fill="none"
      className="perla-cutout-sticker perla-sticker-on-hover pointer-events-none select-none"
      aria-hidden="true"
    >
      <path
        d="M12.5 3.4C13 8.9 14.5 10.3 20 10.8C14.5 11.4 13 12.9 12.5 18.4C11.9 12.9 10.5 11.4 5 10.8C10.5 10.3 11.9 8.9 12.5 3.4Z"
        fill="#FFFDF9"
        stroke="#FFFDF9"
        strokeWidth="4"
        strokeLinejoin="round"
      />
      <path
        d="M12.5 3.4C13 8.9 14.5 10.3 20 10.8C14.5 11.4 13 12.9 12.5 18.4C11.9 12.9 10.5 11.4 5 10.8C10.5 10.3 11.9 8.9 12.5 3.4Z"
        fill={fill}
        stroke="#26163E"
        strokeWidth="1.4"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <path
        d="M19.4 16.4V20.8M17.2 18.6H21.6"
        stroke="#26163E"
        strokeWidth="1.35"
        strokeLinecap="round"
      />
    </svg>
  );
}

/**
 * Flat 2D hand-drawn die-cut paper airplane sticker for the hero desk & blank folder.
 */
function CutoutPaperPlaneSticker({
  className = "",
  size = 38,
}: {
  className?: string;
  size?: number;
}) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 44 44"
      fill="none"
      className={`perla-cutout-sticker select-none ${className}`}
      aria-hidden="true"
    >
      <path
        d="M6.5 21.5L36.5 9.5L27.5 34.5L19.5 25.5L6.5 21.5Z"
        fill="#FFFDF9"
        stroke="#FFFDF9"
        strokeWidth="6"
        strokeLinejoin="round"
      />
      <path
        d="M6.5 21.5L36.5 9.5L27.5 34.5L19.5 25.5L6.5 21.5Z"
        fill="#D6EEFF"
        stroke="#26163E"
        strokeWidth="1.6"
        strokeLinejoin="round"
      />
      <path
        d="M36.5 9.5L19.5 25.5V32.2L23.5 28.4"
        stroke="#26163E"
        strokeWidth="1.5"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}

/**
 * Flat 2D die-cut kraft/butter luggage tag sticker with star cutout.
 */
function CutoutStarTagSticker({
  className = "",
  size = 36,
}: {
  className?: string;
  size?: number;
}) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 44 44"
      fill="none"
      className={`perla-cutout-sticker select-none ${className}`}
      aria-hidden="true"
    >
      <path
        d="M22 4.5L26.2 14.8L37.4 15.8L28.9 23.1L31.4 34L22 28.2L12.6 34L15.1 23.1L6.6 15.8L17.8 14.8L22 4.5Z"
        fill="#FFFDF9"
        stroke="#FFFDF9"
        strokeWidth="5.5"
        strokeLinejoin="round"
      />
      <path
        d="M22 5.8L25.9 15.2L36.1 16.1L28.4 22.8L30.7 32.8L22 27.5L13.3 32.8L15.6 22.8L7.9 16.1L18.1 15.2L22 5.8Z"
        fill="#FFF1B8"
        stroke="#26163E"
        strokeWidth="1.6"
        strokeLinejoin="round"
      />
      <circle cx="19.2" cy="20.4" r="1.2" fill="#26163E" />
      <circle cx="24.8" cy="20.4" r="1.2" fill="#26163E" />
      <path
        d="M20.6 22.6C21.4 23.4 22.6 23.4 23.4 22.6"
        stroke="#26163E"
        strokeWidth="1.2"
        strokeLinecap="round"
      />
    </svg>
  );
}

/**
 * Flat 2D die-cut tiny airmail postcard/heart envelope sticker.
 */
function CutoutPostcardSticker({
  className = "",
  size = 38,
}: {
  className?: string;
  size?: number;
}) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 46 36"
      fill="none"
      className={`perla-cutout-sticker select-none ${className}`}
      aria-hidden="true"
    >
      <rect
        x="4"
        y="5"
        width="38"
        height="26"
        rx="4"
        fill="#FFFDF9"
        stroke="#FFFDF9"
        strokeWidth="5.5"
      />
      <rect
        x="4.5"
        y="5.5"
        width="37"
        height="25"
        rx="3.5"
        fill="#FFE1EE"
        stroke="#26163E"
        strokeWidth="1.5"
      />
      <path
        d="M5.5 7.5L23 19.5L40.5 7.5"
        stroke="#26163E"
        strokeWidth="1.45"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <path
        d="M23 24.4C23 24.4 18.8 21.8 18.8 19.1C18.8 17.7 19.9 16.8 21.1 16.8C22 16.8 22.6 17.3 23 18C23.4 17.3 24 16.8 24.9 16.8C26.1 16.8 27.2 17.7 27.2 19.1C27.2 21.8 23 24.4 23 24.4Z"
        fill="#FFF1B8"
        stroke="#26163E"
        strokeWidth="1.2"
        strokeLinejoin="round"
      />
    </svg>
  );
}

const DEFAULT_DESK_MEMO =
  "pack film roll, transit card & a tiny blank notebook for station stamps ~";

export function TravelFolderHub() {
  const router = useRouter();
  const { user } = useAuth();
  const { isStandalone } = usePwaInstall();
  const {
    projects,
    createProject,
    updateProjectBrief,
    addPearlToProject,
    deleteProject,
    resetAllProjects,
    importProjects,
    upsertProject,
  } = useTravelProjects();

  const [query, setQuery] = useState("");
  const [modalOpen, setModalOpen] = useState(false);
  const [authModalOpen, setAuthModalOpen] = useState(false);
  const [geminiModalOpen, setGeminiModalOpen] = useState(false);
  const [installModalOpen, setInstallModalOpen] = useState(false);
  const [geminiConnected, setGeminiConnected] = useState(false);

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
        setGeminiConnected(Boolean(data.configured));
      })
      .catch(() => {});
  }, []);
  const [shareExportProjectId, setShareExportProjectId] = useState<
    string | null
  >(null);
  const [shareExportOpen, setShareExportOpen] = useState(false);
  const shareExportProject = useMemo(
    () => projects.find((p) => p.id === shareExportProjectId) || null,
    [projects, shareExportProjectId]
  );
  const [editingProject, setEditingProject] = useState<TravelProject | null>(
    null
  );
  const [showIntro, setShowIntro] = useState(false);
  const [introChecked, setIntroChecked] = useState(false);
  const [tourStep, setTourStep] = useState<number>(0);
  const [deskDate, setDeskDate] = useState<string>("");
  const [deskMemo, setDeskMemo] = useState<string>(DEFAULT_DESK_MEMO);

  useEffect(() => {
    try {
      const seen = window.localStorage.getItem("perla_intro_seen_v1");
      if (!seen) {
        setShowIntro(true);
      }
      const savedMemo = window.localStorage.getItem("perla_desk_memo_v1");
      if (savedMemo !== null) {
        setDeskMemo(savedMemo);
      }
    } catch {
      // ignore storage errors
    } finally {
      setIntroChecked(true);
    }

    const now = new Date();
    setDeskDate(
      now.toLocaleDateString("en-US", {
        weekday: "short",
        month: "short",
        day: "numeric",
        year: "numeric",
      })
    );
  }, []);

  const handleDeskMemoChange = (value: string) => {
    setDeskMemo(value);
    try {
      window.localStorage.setItem("perla_desk_memo_v1", value);
    } catch {
      // ignore storage errors
    }
  };

  const dismissIntro = (startTour: boolean) => {
    try {
      window.localStorage.setItem("perla_intro_seen_v1", "1");
    } catch {
      // ignore
    }
    setShowIntro(false);
    if (startTour) {
      setTourStep(1);
    }
  };

  const totalPearls = useMemo(
    () => projects.reduce((sum, p) => sum + p.pearls.length, 0),
    [projects]
  );

  const filteredProjects = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return projects;
    return projects.filter(
      (p) =>
        p.name.toLowerCase().includes(q) ||
        p.destination.toLowerCase().includes(q) ||
        p.placesToGo.toLowerCase().includes(q) ||
        p.instructions.toLowerCase().includes(q)
    );
  }, [projects, query]);

  const handleOpenCreate = () => {
    setEditingProject(null);
    setModalOpen(true);
    if (tourStep === 1) {
      setTourStep(2);
    }
  };

  const handleOpenEdit = (project: TravelProject, e: React.MouseEvent) => {
    e.preventDefault();
    e.stopPropagation();
    setEditingProject(project);
    setModalOpen(true);
  };

  const handleDelete = (project: TravelProject, e: React.MouseEvent) => {
    e.preventDefault();
    e.stopPropagation();
    deleteProject(project.id);
  };

  const handleSubmitModal = (values: CreateProjectInput) => {
    const { initialPearls, ...briefValues } = values;
    if (editingProject) {
      updateProjectBrief(editingProject.id, briefValues);
      if (initialPearls && initialPearls.length > 0) {
        for (const pearl of initialPearls) {
          addPearlToProject(editingProject.id, pearl);
        }
      }
      setModalOpen(false);
      setEditingProject(null);
    } else {
      const created = createProject(values);
      setModalOpen(false);
      setTourStep(0);
      router.push(`/travel?id=${created.id}`);
    }
  };

  if (introChecked && showIntro) {
    return (
      <>
        <LaunchIntroPage
          projectCount={projects.length}
          userDisplayName={user?.displayName || null}
          onOpenAuth={() => setAuthModalOpen(true)}
          onOpenInstall={() => setInstallModalOpen(true)}
          showInstallButton={!isStandalone}
          onStartTour={() => dismissIntro(true)}
          onEnterJournal={() => dismissIntro(false)}
        />
        <AuthModal
          open={authModalOpen}
          onClose={() => setAuthModalOpen(false)}
          folderCount={projects.length}
        />
        <InstallAppModal
          open={installModalOpen}
          onClose={() => setInstallModalOpen(false)}
        />
      </>
    );
  }

  return (
    <div className="min-h-[100dvh] overflow-x-clip bg-paper perla-dotgrid bg-soft-mesh text-plum">
      {/* Soft Airy Masthead */}
      <header className="sticky top-0 z-30 border-b border-lilac-200/90 bg-paper-cream/90 pt-[env(safe-area-inset-top)] backdrop-blur-md">
        <div className="mx-auto flex max-w-7xl items-center justify-between gap-2 px-3.5 py-2.5 sm:gap-4 sm:px-8 sm:py-3.5">
          <div className="flex min-w-0 items-center gap-2 sm:gap-3">
            <PerlaLogo
              size={40}
              className="h-8 w-8 shrink-0 sm:h-[42px] sm:w-[42px]"
            />
            <div className="min-w-0">
              <div className="flex items-center gap-2.5">
                <span className="font-logo text-[26px] font-normal lowercase leading-none tracking-[-0.02em] text-plum sm:text-[32px]">
                  perla
                </span>
                <span className="hidden items-center gap-1 rounded-full border border-lilac-300/80 bg-lilac-100 px-2.5 py-0.5 text-[10px] font-semibold tracking-wide text-plum-700 sm:inline-flex">
                  <FolderHeart className="h-3 w-3 text-lavender" />
                  Travel Journal
                </span>
              </div>
              <p className="hidden text-[11px] tracking-wide text-plum-600 sm:block">
                the world is your oyster
              </p>
            </div>
          </div>

          <div className="flex shrink-0 items-center gap-1.5 sm:gap-2.5">
            <div className="hidden items-center gap-2 md:flex">
              <span className="rounded-full border border-lilac-200 bg-white px-3 py-1 font-mono text-[11px] text-plum-700">
                {projects.length} {projects.length === 1 ? "plan" : "plans"}
              </span>
              <span className="rounded-full border border-lilac-200 bg-pearl-mist px-3 py-1 font-mono text-[11px] text-plum-700">
                {totalPearls} pearls
              </span>
            </div>

            {!isStandalone && (
              <button
                type="button"
                onClick={() => setInstallModalOpen(true)}
                aria-label="Install perla mobile app"
                title="Add perla to your home screen as a mobile app"
                className="inline-flex h-9 w-9 items-center justify-center gap-1.5 rounded-full border border-lilac-200 bg-white text-xs font-semibold text-plum-700 shadow-soft-sm transition hover:border-lavender hover:bg-lilac-50 sm:h-auto sm:w-auto sm:px-3 sm:py-2"
              >
                <Smartphone className="h-4 w-4 text-lavender sm:h-3.5 sm:w-3.5" />
                <span className="hidden lg:inline">Get App</span>
              </button>
            )}

            <button
              type="button"
              onClick={() => setGeminiModalOpen(true)}
              aria-label={
                geminiConnected ? "Gemini Live" : "Connect Google Gemini"
              }
              title={
                geminiConnected
                  ? "Connected to Google Gemini (gemini-4-hydrogen)"
                  : "Connect your Google Gemini API key"
              }
              className={`inline-flex h-9 w-9 items-center justify-center gap-1.5 rounded-full border text-xs font-semibold shadow-soft-sm transition sm:h-auto sm:w-auto sm:px-3 sm:py-2 ${
                geminiConnected
                  ? "border-lavender/35 bg-pearl-mist text-plum hover:brightness-95"
                  : "border-lilac-200 bg-white text-plum-700 hover:border-lavender hover:bg-lilac-50"
              }`}
            >
              <Sparkles className="h-4 w-4 text-lavender sm:h-3.5 sm:w-3.5" />
              <span className="hidden sm:inline">
                {geminiConnected ? "Gemini Live" : "Connect Gemini"}
              </span>
            </button>

            <button
              type="button"
              onClick={() => setAuthModalOpen(true)}
              aria-label={user ? `Account (${user.displayName})` : "Sign In"}
              title={
                user
                  ? `Signed in as ${user.email} — manage saved places & account`
                  : "Sign in or create an account to save folders & custom places"
              }
              className="inline-flex h-9 w-9 items-center justify-center gap-1.5 rounded-full border border-lilac-300 bg-white text-xs font-semibold text-plum shadow-soft-sm transition hover:border-lavender hover:bg-lilac-50 sm:h-auto sm:w-auto sm:px-3 sm:py-2"
            >
              {user ? (
                <>
                  <User className="h-4 w-4 text-lavender sm:h-3.5 sm:w-3.5" />
                  <span className="hidden max-w-[96px] truncate sm:inline">
                    {user.displayName}
                  </span>
                </>
              ) : (
                <>
                  <LogIn className="h-4 w-4 text-lavender sm:h-3.5 sm:w-3.5" />
                  <span className="hidden sm:inline">Sign In</span>
                </>
              )}
            </button>

            <button
              type="button"
              onClick={() => setShowIntro(true)}
              aria-label="Open guide"
              title="Open launch intro & project walkthrough"
              className="inline-flex h-9 w-9 items-center justify-center gap-1.5 rounded-full border border-lilac-200 bg-white text-xs font-semibold text-plum-700 shadow-soft-sm transition hover:border-lavender hover:bg-lilac-50 sm:h-auto sm:w-auto sm:px-3 sm:py-2"
            >
              <HelpCircle className="h-4 w-4 text-lavender sm:h-3.5 sm:w-3.5" />
              <span className="hidden md:inline">Guide</span>
            </button>

            <div className="relative">
              <button
                type="button"
                onClick={handleOpenCreate}
                aria-label="New Travel Plan"
                title="New Travel Plan"
                className={`inline-flex h-9 w-9 items-center justify-center gap-1.5 rounded-full bg-iris-grad text-xs font-bold text-white shadow-soft-sm transition hover:-translate-y-0.5 hover:brightness-105 sm:h-auto sm:w-auto sm:px-4 sm:py-2 ${
                  tourStep === 1
                    ? "ring-4 ring-lavender/35 ring-offset-2"
                    : ""
                }`}
              >
                <Plus className="h-4 w-4" />
                <span className="hidden sm:inline">New Travel Plan</span>
              </button>

              {/* Step 1 Anchored Walkthrough Tooltip */}
              {tourStep === 1 && (
                <div
                  role="dialog"
                  aria-label="Step 1: Create a new travel project"
                  className="absolute right-0 top-[calc(100%+12px)] z-50 w-[290px] max-w-[calc(100vw-1.5rem)] rounded-2xl border border-lavender/30 bg-plum p-4 text-left text-white shadow-soft-hover sm:w-[320px]"
                >
                  <span
                    aria-hidden="true"
                    className="absolute -top-1.5 right-4 h-3 w-3 rotate-45 bg-plum sm:right-8"
                  />
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <div className="mb-1 flex items-center gap-2">
                        <span className="rounded-full bg-white/15 px-2 py-0.5 font-mono text-[10px] font-medium text-lilac-200">
                          Step 1 of 4
                        </span>
                        <div className="flex items-center gap-1">
                          {[1, 2, 3, 4].map((n) => (
                            <span
                              key={n}
                              className={`h-1.5 rounded-full ${
                                n === 1 ? "w-4 bg-white" : "w-1.5 bg-white/25"
                              }`}
                            />
                          ))}
                        </div>
                      </div>
                      <h3 className="font-display text-xl font-normal leading-snug text-white">
                        Start a new trip folder
                      </h3>
                    </div>
                    <button
                      type="button"
                      onClick={() => setTourStep(0)}
                      aria-label="Skip walkthrough"
                      className="rounded-full p-1 text-lilac-200 hover:bg-white/10 hover:text-white"
                    >
                      <X className="h-3.5 w-3.5" />
                    </button>
                  </div>
                  <p className="mt-1 text-xs leading-relaxed text-lilac-100/90">
                    Tap <strong className="text-white">New Travel Plan</strong>{" "}
                    to create a dedicated folder, map, and itinerary for your
                    next trip.
                  </p>
                  <div className="mt-3 flex items-center justify-between">
                    <button
                      type="button"
                      onClick={() => setTourStep(0)}
                      className="text-[11px] font-medium text-lilac-200 hover:text-white"
                    >
                      Skip tour
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        setEditingProject(null);
                        setModalOpen(true);
                        setTourStep(2);
                      }}
                      className="rounded-full bg-white px-3.5 py-1.5 text-[11px] font-bold text-plum shadow-soft-sm transition hover:bg-lilac-100"
                    >
                      Next: Open Form →
                    </button>
                  </div>
                </div>
              )}
            </div>
          </div>
        </div>
      </header>

      {/* Main Master Travel Folder Body */}
      <main className="mx-auto max-w-7xl px-4 py-6 pb-[max(2.5rem,env(safe-area-inset-bottom))] sm:px-8 sm:py-10">
        {/* Flat 2D Open-Notebook Hero Spread with Patterned Tape, Cut-Out Stickers, Highlighter & Stacked Memo */}
        <section className="perla-hero-spread mb-9 flex flex-col justify-between gap-5 rounded-2xl border-[1.5px] border-plum/75 p-5 sm:mb-12 sm:gap-6 sm:py-8 sm:pl-14 sm:pr-8 lg:flex-row lg:items-end lg:gap-7">
          {/* Subtle cotton paper grain */}
          <div
            aria-hidden="true"
            className="perla-notebook-grain pointer-events-none absolute inset-0 rounded-2xl"
          />

          {/* Patterned flat 2D masking tape strips */}
          <span
            aria-hidden="true"
            className="perla-tape-flat perla-tape-stripes pointer-events-none absolute -top-2.5 left-8 h-5 w-24 -rotate-2 bg-[#E3D7FF]/90 sm:left-12"
          />
          <span
            aria-hidden="true"
            className="perla-tape-flat perla-tape-dots pointer-events-none absolute -top-2 right-12 hidden h-5 w-20 rotate-2 bg-[#DAF2BA]/90 sm:block"
          />

          {/* Flat 2D Die-Cut Paper Stickers + Passport Postmark */}
          <CutoutStarTagSticker
            size={36}
            className="absolute -left-3 -top-3.5 -rotate-12 cursor-pointer sm:-left-4 sm:-top-4"
          />
          <CutoutPostcardSticker
            size={40}
            className="absolute -bottom-3.5 left-14 hidden -rotate-6 cursor-pointer sm:block"
          />
          <RetroPostmarkStamp
            label="PERLA POST"
            sub="DESK"
            className="absolute -top-4 right-36 hidden rotate-12 lg:inline-flex"
          />

          {/* Hero Copy with Animated Mildliner Highlighter Sweeps */}
          <div className="relative max-w-xl">
            <div className="mb-2 flex flex-wrap items-center gap-x-2.5 gap-y-1 font-mono text-[10.5px] uppercase tracking-[0.14em] text-plum-600/90 sm:mb-2.5">
              <span>
                {user
                  ? `${user.displayName}'s Travel Desk`
                  : "Personal Travel Desk"}
              </span>
              {deskDate && (
                <>
                  <span aria-hidden="true" className="text-plum-400">
                    /
                  </span>
                  <span className="normal-case tracking-normal text-plum-600/80">
                    {deskDate}
                  </span>
                </>
              )}
            </div>
            <h1 className="font-display text-[34px] font-normal leading-[1.12] tracking-tight text-plum sm:text-5xl">
              Meet <span className="lowercase">perla</span>, your{" "}
              <span className="perla-highlight-butter font-handwritten text-[38px] font-bold leading-none text-plum sm:text-[52px]">
                travel planning
              </span>{" "}
              <span className="perla-highlight-rose font-handwritten text-[38px] font-bold leading-none text-plum sm:text-[52px]">
                journal.
              </span>
            </h1>
            <p className="mt-2.5 max-w-lg font-typewriter text-[12.5px] leading-[1.7] text-plum-800/90 sm:mt-3">
              Keep every trip, saved link, and travel note in one effortless
              place. Drop in spots from Instagram, TikTok, or Google Maps, pin
              your hotel, and turn scattered ideas into day-by-day routes.
            </p>

            {/* Mobile Summary Pills + Quick Install Chip */}
            <div className="mt-3.5 flex flex-wrap items-center gap-1.5 md:hidden">
              <span className="rounded-lg border border-plum/25 bg-paper px-2.5 py-1 font-mono text-[11px] text-plum-700">
                {projects.length} {projects.length === 1 ? "plan" : "plans"}
              </span>
              <span className="rounded-lg border border-plum/25 bg-paper px-2.5 py-1 font-mono text-[11px] text-plum-700">
                {totalPearls} pearls
              </span>
              {!isStandalone && (
                <button
                  type="button"
                  onClick={() => setInstallModalOpen(true)}
                  className="inline-flex items-center gap-1 rounded-lg border border-plum/35 bg-[#EAE2FF] px-2.5 py-1 font-mono text-[11px] font-medium text-plum transition hover:bg-[#DDD1FF]"
                >
                  <Smartphone className="h-3 w-3" />
                  Install App
                </button>
              )}
            </div>
          </div>

          {/* Stacked Handwritten Memo Slip Overlapping the Notebook Page */}
          <div className="perla-stacked-note relative z-20 w-full rounded-xl px-4 pb-3 pt-3.5 sm:max-w-[260px] lg:-mb-12 lg:w-[235px] lg:shrink-0 lg:rotate-[1.8deg] lg:hover:rotate-0">
            <span
              aria-hidden="true"
              className="perla-tape-flat perla-tape-stripes pointer-events-none absolute -top-2.5 left-1/2 h-4 w-16 -translate-x-1/2 -rotate-2 bg-[#FFD1E5]/90"
            />
            <div className="mb-1 flex items-center justify-between">
              <span className="inline-flex items-center gap-1 font-mono text-[9px] font-medium uppercase tracking-[0.14em] text-plum-700/80">
                <NotebookPen className="h-2.5 w-2.5" />
                Desk Memo
              </span>
              <span className="font-handwritten text-[14px] text-plum-600/80">
                scribble ~
              </span>
            </div>
            <textarea
              value={deskMemo}
              onChange={(e) => handleDeskMemoChange(e.target.value)}
              rows={3}
              aria-label="Personal handwritten travel desk memo"
              placeholder="jot down a packing reminder or dream city..."
              className="perla-scroll h-[72px] w-full resize-none overflow-y-auto bg-transparent font-handwritten text-[18.5px] font-semibold leading-[22px] text-plum placeholder:text-plum-400 focus:outline-none"
            />
          </div>

          {/* Flat 2D Search & Reset Desk Controls */}
          <div className="relative flex w-full flex-col gap-2 sm:flex-row lg:w-[248px] lg:shrink-0 lg:flex-col">
            <div className="relative min-w-0 w-full">
              <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-plum-600/70" />
              <input
                type="text"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="Search trips or cities…"
                className="w-full rounded-xl border-[1.5px] border-plum/35 bg-paper py-2.5 pl-10 pr-8 font-typewriter text-[12px] text-plum placeholder:text-plum-400 shadow-[2px_2px_0_0_rgba(38,22,62,0.07)] transition focus:border-plum focus:bg-white focus:outline-none"
              />
              {query && (
                <button
                  type="button"
                  onClick={() => setQuery("")}
                  aria-label="Clear search"
                  className="absolute right-2.5 top-1/2 -translate-y-1/2 rounded-full p-0.5 text-plum-400 transition hover:bg-lilac-100 hover:text-plum"
                >
                  <X className="h-3.5 w-3.5" />
                </button>
              )}
            </div>

            <button
              type="button"
              onClick={resetAllProjects}
              className="inline-flex min-h-[40px] items-center justify-center gap-1.5 rounded-xl border-[1.5px] border-dashed border-plum/35 bg-paper-cream px-3 py-2 font-mono text-xs font-medium text-plum-700 transition hover:border-plum hover:bg-lilac-50 hover:text-plum sm:min-h-0 sm:text-[11px]"
            >
              <RotateCcw className="h-3.5 w-3.5" />
              Reset Demo Trips
            </button>
          </div>
        </section>

        {/* Editorial Journal Index Divider */}
        <div className="mb-6 flex flex-wrap items-baseline justify-between gap-3 px-1">
          <div className="flex items-baseline gap-2.5">
            <h2 className="font-handwritten text-[34px] font-bold leading-none text-plum">
              <span className="perla-highlight-butter">Trip Folders</span>
            </h2>
            <span className="font-mono text-[11px] text-plum-600/85">
              {String(filteredProjects.length).padStart(2, "0")}{" "}
              {filteredProjects.length === 1 ? "folder" : "folders"}
              <span className="mx-1.5 opacity-45">·</span>
              {totalPearls} {totalPearls === 1 ? "pearl" : "pearls"} collected
            </span>
          </div>

          <span
            aria-hidden="true"
            className="hidden flex-1 border-b border-dotted border-plum/25 md:block"
          />

          {query.trim() ? (
            <button
              type="button"
              onClick={() => setQuery("")}
              className="font-mono text-[11px] text-lavender-700 underline decoration-dotted underline-offset-4 transition hover:text-plum"
            >
              Clear filter &ldquo;{query.trim()}&rdquo;
            </button>
          ) : (
            <p className="font-handwritten text-[19px] font-medium text-plum-600">
              open any folder to flip through its map &amp; field notes ~
            </p>
          )}
        </div>

        {/* Empty search state */}
        {query.trim() && filteredProjects.length === 0 && (
          <div className="mb-7 rounded-2xl border-[1.5px] border-dashed border-plum/35 bg-paper-cream px-6 py-8 text-center">
            <p className="font-handwritten text-3xl font-semibold text-plum">
              No trip folders match &ldquo;{query.trim()}&rdquo;
            </p>
            <p className="mt-1 font-typewriter text-xs text-plum-600">
              Try searching a city, neighborhood, or phrase from your journal
              notes — or start a fresh folder below.
            </p>
          </div>
        )}

        {/* Flat 2D Hand-Crafted Tabbed Folder Cards Grid */}
        <div className="grid grid-cols-1 gap-x-6 gap-y-7 sm:gap-x-7 sm:gap-y-8 md:grid-cols-2 xl:grid-cols-3">
          {filteredProjects.map((project, idx) => {
            const palette =
              FLAT_FOLDER_PALETTE[project.accent] || FLAT_FOLDER_PALETTE.violet;
            const daysCount = computeTripDays(
              project.startDate,
              project.endDate,
              project.dateMode,
              project.flexibleDays
            );
            const placeChips = project.placesToGo
              .split(",")
              .map((s) => s.trim())
              .filter(Boolean);
            const formattedDates = formatDateRange(
              project.startDate,
              project.endDate,
              project.dateMode,
              project.flexibleDays,
              project.flexibleWindow
            );
            const doodleVariant = (idx % 3) as 0 | 1 | 2;

            return (
              <div key={project.id} className="group flex flex-col">
                {/* Flat 2D Seamless Cut Folder Tab + Flat Ink Desk Actions */}
                <div className="flex items-end justify-between gap-2 pl-0 pr-1.5">
                  <div
                    className={`relative z-20 -mb-[1.5px] inline-flex min-w-0 items-baseline gap-1.5 rounded-t-xl border-[1.5px] border-b-0 border-plum/75 px-3 pb-1 pt-1 text-plum sm:px-3.5 ${palette.coverBg}`}
                  >
                    <span className="shrink-0 font-mono text-[10px] font-medium text-plum-700/75">
                      {String(idx + 1).padStart(2, "0")}
                    </span>
                    <span className="shrink-0 text-plum-600/45">·</span>
                    <span className="max-w-[155px] truncate pr-1 font-handwritten text-[18px] font-semibold leading-tight text-plum sm:max-w-[195px]">
                      {project.destination}
                    </span>
                  </div>

                  <div className="mb-1.5 flex shrink-0 items-center gap-1.5 opacity-100 transition-opacity sm:gap-1 sm:opacity-80 sm:group-hover:opacity-100">
                    <button
                      type="button"
                      onClick={(e) => {
                        e.preventDefault();
                        e.stopPropagation();
                        setShareExportProjectId(project.id);
                        setShareExportOpen(true);
                      }}
                      aria-label={`Share, import, or export ${project.name}`}
                      title="Share, import, or export this trip"
                      className="rounded-lg border border-plum/30 bg-paper-cream p-2 text-plum-700 shadow-[2px_2px_0_0_rgba(38,22,62,0.08)] transition hover:border-plum hover:bg-lilac-100 hover:text-plum sm:p-1.5"
                    >
                      <Share2 className="h-3.5 w-3.5" />
                    </button>
                    <button
                      type="button"
                      onClick={(e) => handleOpenEdit(project, e)}
                      aria-label={`Edit ${project.name}`}
                      title="Edit trip brief, hotel & dates"
                      className="rounded-lg border border-plum/30 bg-paper-cream p-2 text-plum-700 shadow-[2px_2px_0_0_rgba(38,22,62,0.08)] transition hover:border-plum hover:bg-lilac-100 hover:text-plum sm:p-1.5"
                    >
                      <Edit3 className="h-3.5 w-3.5" />
                    </button>
                    <button
                      type="button"
                      onClick={(e) => handleDelete(project, e)}
                      aria-label={`Delete ${project.name}`}
                      title="Delete travel plan"
                      className="rounded-lg border border-plum/30 bg-paper-cream p-2 text-plum-700 shadow-[2px_2px_0_0_rgba(38,22,62,0.08)] transition hover:border-rose-ink/60 hover:bg-rose-soft hover:text-rose-ink sm:p-1.5"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  </div>
                </div>

                {/* Stacked Loose Paper Sheet Peeking Behind the Folder on Hover */}
                <div className="relative flex flex-1 flex-col">
                  <div
                    aria-hidden="true"
                    className="pointer-events-none absolute inset-0 translate-x-[4px] translate-y-[4px] rounded-2xl rounded-tl-none border-[1.5px] border-plum/30 bg-[#FAF3E3] transition-transform duration-200 ease-out group-hover:translate-x-[7px] group-hover:translate-y-[6px] group-hover:rotate-[0.7deg]"
                  />

                  {/* Flat 2D Ink-Outlined Folder Card Body */}
                  <Link
                    href={`/travel?id=${project.id}`}
                    className="relative z-10 flex flex-1 flex-col overflow-hidden rounded-2xl rounded-tl-none border-[1.5px] border-plum/75 bg-paper-cream transition-transform duration-200 ease-out group-hover:-translate-x-0.5 group-hover:-translate-y-0.5 group-hover:border-plum"
                  >
                    {/* Flat Matte Cardstock Cover Header with Subtle Print Pattern, Handwritten Title & Taped Stamp */}
                    <div
                      className={`relative flex items-start justify-between gap-3 border-b-[1.5px] border-plum/20 px-4 pb-4 pt-4 text-plum sm:px-5 ${palette.coverBg} ${palette.patternClass}`}
                    >
                      <div className="min-w-0 flex-1">
                        <h3 className="truncate pr-1 font-handwritten text-[27px] font-bold leading-[1.08] tracking-[0.01em] text-plum sm:text-[29px]">
                          {project.name}
                        </h3>

                        <HandDrawnUnderline
                          color={palette.inkAccent}
                          delayMs={idx * 70}
                        />

                        {/* Integrated Folder Dateline — ink-printed directly on flat cardstock */}
                        <div className="mt-2 flex items-baseline gap-2 font-mono text-[11px] font-medium leading-none tracking-[0.01em] text-plum-800/90">
                          <span className="truncate">{formattedDates}</span>
                          {project.dateMode !== "flexible" && (
                            <>
                              <span
                                aria-hidden="true"
                                className="text-plum-600/55"
                              >
                                /
                              </span>
                              <span className="shrink-0 font-handwritten text-[16px] font-semibold leading-none text-plum-800">
                                {daysCount} {daysCount === 1 ? "day" : "days"}
                              </span>
                            </>
                          )}
                        </div>
                      </div>

                      {/* Flat 2D Postage Stamp taped with patterned masking tape + die-cut wiggling doodle */}
                      <div className="relative shrink-0 pt-1">
                        <span
                          aria-hidden="true"
                          className={`perla-tape-flat ${palette.tapeBg} ${palette.tapePattern} pointer-events-none absolute -top-1 left-1/2 z-10 h-3 w-11 -translate-x-1/2 -rotate-3`}
                        />
                        <span
                          title={getCityStampDescription(
                            project.emoji,
                            project.destination,
                            project.name
                          )}
                          className="perla-stamp-2d relative flex h-12 w-12 rotate-2 items-center justify-center rounded-xl p-1.5 transition-transform duration-200 group-hover:-rotate-2 sm:h-14 sm:w-14"
                        >
                          <CityStampIcon
                            stamp={project.emoji}
                            destination={project.destination}
                            name={project.name}
                            size={34}
                          />
                          <span className="absolute -bottom-2.5 -right-2.5 rotate-6">
                            <HandDrawnDoodle
                              variant={doodleVariant}
                              fill={palette.doodleFill}
                            />
                          </span>
                        </span>
                      </div>
                    </div>

                    {/* Flat 2D Cotton-Paper Typewriter Folder Interior */}
                    <div className="perla-folder-page relative flex flex-1 flex-col justify-between gap-4 py-4 pl-8 pr-4 sm:pr-5">
                      <div
                        aria-hidden="true"
                        className="perla-notebook-grain pointer-events-none absolute inset-0"
                      />

                      <div className="relative flex flex-1 flex-col gap-4">
                        {/* Typed Journal Note Block */}
                        <div className="flex-1">
                          <div className="flex items-center justify-between gap-2 border-b border-dashed border-plum/20 pb-1.5">
                            <span className="inline-flex items-center gap-1.5 font-mono text-[9.5px] font-medium uppercase tracking-[0.14em] text-plum-600">
                              <NotebookPen className="h-3 w-3 text-plum-600/75" />
                              Journal Note
                            </span>
                            <span className="font-handwritten text-[15px] font-semibold leading-none text-plum-600/80">
                              no. {String(idx + 1).padStart(2, "0")}
                            </span>
                          </div>

                          <div
                            className="mt-2.5 border-l-2 border-dashed pl-3"
                            style={{ borderColor: `${palette.inkAccent}75` }}
                          >
                            <p className="line-clamp-4 font-typewriter text-[12.5px] leading-[1.68] tracking-[-0.01em] text-plum-900/90">
                              {project.instructions ||
                                "No notes yet — tap edit to jot down your pace, dream cafes, and must-hits."}
                            </p>
                          </div>
                        </div>

                        {/* Structured Archival Ledger for Areas & Stay */}
                        {(placeChips.length > 0 || project.hotel) && (
                          <div className="space-y-1.5 border-t border-dotted border-plum/20 pt-3">
                            {placeChips.length > 0 && (
                              <div className="grid grid-cols-[54px_1fr] items-baseline gap-2">
                                <span className="inline-flex items-center gap-1 font-mono text-[9.5px] uppercase tracking-[0.12em] text-plum-600/75">
                                  <MapPin className="h-2.5 w-2.5 shrink-0" />
                                  Areas
                                </span>
                                <div className="flex flex-wrap items-baseline gap-x-1.5 gap-y-0.5 text-[11.5px] leading-[1.45] text-plum-800">
                                  {placeChips.slice(0, 4).map((place, pIdx) => (
                                    <span
                                      key={place}
                                      className="inline-flex items-baseline gap-1.5 whitespace-nowrap"
                                    >
                                      {pIdx > 0 && (
                                        <span
                                          aria-hidden="true"
                                          className="text-plum-400"
                                        >
                                          ·
                                        </span>
                                      )}
                                      <span>{place}</span>
                                    </span>
                                  ))}
                                  {placeChips.length > 4 && (
                                    <span className="whitespace-nowrap font-mono text-[10px] text-plum-600">
                                      +{placeChips.length - 4}
                                    </span>
                                  )}
                                </div>
                              </div>
                            )}

                            {project.hotel && (
                              <div className="grid grid-cols-[54px_1fr] items-baseline gap-2">
                                <span className="inline-flex items-center gap-1 font-mono text-[9.5px] uppercase tracking-[0.12em] text-plum-600/75">
                                  <BedDouble className="h-2.5 w-2.5 shrink-0" />
                                  Stay
                                </span>
                                <p className="truncate text-[11.5px] font-medium text-plum-800">
                                  {project.hotel.name}
                                </p>
                              </div>
                            )}
                          </div>
                        )}
                      </div>

                      {/* Stitched Journal Ledger Footer */}
                      <div className="relative flex flex-wrap items-center justify-between gap-2 border-t border-dashed border-plum/20 pt-2.5">
                        <div className="flex flex-wrap items-center gap-2.5 font-mono text-[11px] text-plum-700">
                          <span className="inline-flex items-center gap-1.5">
                            <span
                              aria-hidden="true"
                              className="h-2 w-2 rounded-full border border-plum/60"
                              style={{ backgroundColor: palette.inkAccent }}
                            />
                            <span>
                              {project.pearls.length}{" "}
                              {project.pearls.length === 1 ? "pearl" : "pearls"}
                            </span>
                          </span>
                          {project.itinerary && (
                            <span className="perla-ink-stamp border-matcha-ink/50 bg-matcha-soft/55 text-matcha-ink">
                              Routed
                            </span>
                          )}
                        </div>

                        <span className="inline-flex shrink-0 items-center gap-1 rounded px-1 font-handwritten text-[20px] font-semibold leading-none text-plum-700 transition-colors group-hover:bg-[#FFF09E]/80 group-hover:text-plum">
                          open journal
                          <ArrowUpRight className="h-3.5 w-3.5 transition-transform group-hover:translate-x-0.5 group-hover:-translate-y-0.5" />
                        </span>
                      </div>
                    </div>
                  </Link>
                </div>
              </div>
            );
          })}

          {/* Flat 2D Blank Stationery Folder Card — Start a New Trip */}
          <button
            type="button"
            onClick={handleOpenCreate}
            className="group flex flex-col text-left"
          >
            <div className="flex items-end px-0">
              <span className="relative z-20 -mb-[1.5px] inline-flex items-center gap-1 rounded-t-xl border-[1.5px] border-b-0 border-dashed border-plum/45 bg-paper-cream px-3.5 pb-1 pt-1 font-handwritten text-[18px] font-semibold leading-tight text-plum-600 transition-colors group-hover:border-plum/80 group-hover:bg-lilac-50 group-hover:text-plum">
                <Plus className="h-3.5 w-3.5" />
                new folder
              </span>
            </div>

            <div className="relative flex flex-1 flex-col">
              <div
                aria-hidden="true"
                className="pointer-events-none absolute inset-0 translate-x-[4px] translate-y-[4px] rounded-2xl rounded-tl-none border-[1.5px] border-dashed border-plum/20 bg-[#FAF3E3]/70 transition-transform duration-200 group-hover:translate-x-[7px] group-hover:translate-y-[6px] group-hover:rotate-[0.6deg]"
              />

              <div className="perla-folder-page relative z-10 flex min-h-[268px] flex-1 flex-col items-center justify-center gap-3 overflow-hidden rounded-2xl rounded-tl-none border-[1.5px] border-dashed border-plum/45 px-8 py-8 text-center transition-transform duration-200 group-hover:-translate-x-0.5 group-hover:-translate-y-0.5 group-hover:border-plum/80">
                <div
                  aria-hidden="true"
                  className="perla-notebook-grain pointer-events-none absolute inset-0"
                />
                <span className="perla-stamp-2d relative flex h-14 w-14 items-center justify-center rounded-xl text-plum-700 transition-transform duration-200 group-hover:-rotate-3">
                  <Plus className="h-6 w-6" />
                  <CutoutPaperPlaneSticker
                    size={26}
                    className="perla-glide-on-hover absolute -right-3 -top-3 -rotate-6"
                  />
                </span>
                <div className="relative">
                  <p className="font-handwritten text-[30px] font-bold leading-tight text-plum">
                    <span className="perla-highlight-lilac">
                      Start a New Trip
                    </span>
                  </p>
                  <p className="mt-1.5 max-w-xs font-typewriter text-[12px] leading-relaxed text-plum-600">
                    Open a blank folder — jot down your dates, paste saved
                    links, and sketch out your next escape.
                  </p>
                </div>
              </div>
            </div>
          </button>
        </div>

        {/* Quiet Stationery Colophon Footer with Tiny Cut-Out Paper Plane */}
        <footer className="mt-12 flex items-center justify-center gap-2.5 border-t border-dashed border-plum/20 pt-6 text-center">
          <CutoutPaperPlaneSticker size={22} className="-rotate-12" />
          <p className="font-handwritten text-[20px] font-medium text-plum-600">
            every saved cafe, back-alley bookshop, and happy detour — kept in
            one travel journal
          </p>
          <span
            aria-hidden="true"
            className="h-1.5 w-1.5 rounded-full bg-plum/25"
          />
        </footer>
      </main>

      <ProjectFormModal
        open={modalOpen}
        mode={editingProject ? "edit" : "create"}
        initialProject={editingProject}
        tourStep={tourStep}
        onTourNext={() => setTourStep((s) => Math.min(4, s + 1))}
        onTourPrev={() => {
          if (tourStep === 2) {
            setModalOpen(false);
            setTourStep(1);
          } else {
            setTourStep((s) => Math.max(1, s - 1));
          }
        }}
        onTourEnd={() => setTourStep(0)}
        onClose={() => {
          setModalOpen(false);
          setEditingProject(null);
          setTourStep(0);
        }}
        onSubmit={handleSubmitModal}
      />

      <ExportTripModal
        open={shareExportOpen}
        project={shareExportProject}
        projects={projects}
        initialTab="share"
        onClose={() => {
          setShareExportOpen(false);
          setShareExportProjectId(null);
        }}
        onImportProjects={importProjects}
        onProjectUpdated={upsertProject}
        onSaveGoogleMapUrl={(url) => {
          if (!shareExportProject) return;
          const updated = {
            ...shareExportProject,
            googleMapUrl: url || undefined,
            updatedAt: new Date().toISOString(),
          };
          upsertProject(updated, false);
        }}
      />

      <AuthModal
        open={authModalOpen}
        onClose={() => setAuthModalOpen(false)}
        folderCount={projects.length}
      />

      <GeminiConnectModal
        open={geminiModalOpen}
        onClose={() => setGeminiModalOpen(false)}
        onStatusChange={setGeminiConnected}
      />

      <InstallAppModal
        open={installModalOpen}
        onClose={() => setInstallModalOpen(false)}
      />
    </div>
  );
}
