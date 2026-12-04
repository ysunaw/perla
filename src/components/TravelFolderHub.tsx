"use client";

import React, { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  ArrowUpRight,
  BedDouble,
  Calendar,
  Cloud,
  Download,
  Edit3,
  FolderHeart,
  HelpCircle,
  LogIn,
  MapPin,
  Plus,
  RotateCcw,
  Search,
  Sparkles,
  Trash2,
  User,
  X,
} from "lucide-react";
import { PerlaLogo } from "./PerlaLogo";
import { CityStampIcon } from "./CityStampIcon";
import {
  RetroPostmarkStamp,
  Y2KHeartSticker,
  Y2KSparkleSticker,
  Y2KStarSticker,
} from "./Y2KStickers";
import { ProjectFormModal } from "./ProjectFormModal";
import { WorkspaceSyncModal } from "./WorkspaceSyncModal";
import { ExportTripModal } from "./ExportTripModal";
import { LaunchIntroPage } from "./LaunchIntroPage";
import { AuthModal } from "./AuthModal";
import { GeminiConnectModal } from "./GeminiConnectModal";
import { useAuth } from "@/hooks/useAuth";
import {
  CreateProjectInput,
  useTravelProjects,
} from "@/hooks/useTravelProjects";
import {
  computeTripDays,
  formatDateRange,
  PROJECT_ACCENTS,
  TravelProject,
} from "@/types/perla";

export function TravelFolderHub() {
  const router = useRouter();
  const { user } = useAuth();
  const {
    projects,
    createProject,
    updateProjectBrief,
    deleteProject,
    resetAllProjects,
    importProjects,
    upsertProject,
  } = useTravelProjects();

  const [query, setQuery] = useState("");
  const [modalOpen, setModalOpen] = useState(false);
  const [syncModalOpen, setSyncModalOpen] = useState(false);
  const [authModalOpen, setAuthModalOpen] = useState(false);
  const [geminiModalOpen, setGeminiModalOpen] = useState(false);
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
  const [exportProject, setExportProject] = useState<TravelProject | null>(
    null
  );
  const [editingProject, setEditingProject] = useState<TravelProject | null>(
    null
  );
  const [showIntro, setShowIntro] = useState(false);
  const [introChecked, setIntroChecked] = useState(false);
  const [tourStep, setTourStep] = useState<number>(0);

  useEffect(() => {
    try {
      const seen = window.localStorage.getItem("perla_intro_seen_v1");
      if (!seen) {
        setShowIntro(true);
      }
    } catch {
      // ignore storage errors
    } finally {
      setIntroChecked(true);
    }
  }, []);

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
    if (editingProject) {
      updateProjectBrief(editingProject.id, values);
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
          onStartTour={() => dismissIntro(true)}
          onEnterJournal={() => dismissIntro(false)}
        />
        <AuthModal
          open={authModalOpen}
          onClose={() => setAuthModalOpen(false)}
          folderCount={projects.length}
        />
      </>
    );
  }

  return (
    <div className="min-h-screen bg-paper perla-dotgrid bg-soft-mesh text-plum">
      {/* Soft Airy Masthead */}
      <header className="sticky top-0 z-30 border-b border-lilac-200/90 bg-paper-cream/85 backdrop-blur-md">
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
              className={`inline-flex h-8 w-8 items-center justify-center gap-1.5 rounded-full border text-xs font-semibold shadow-soft-sm transition sm:h-auto sm:w-auto sm:px-3 sm:py-2 ${
                geminiConnected
                  ? "border-lavender/35 bg-pearl-mist text-plum hover:brightness-95"
                  : "border-lilac-200 bg-white text-plum-700 hover:border-lavender hover:bg-lilac-50"
              }`}
            >
              <Sparkles className="h-3.5 w-3.5 text-lavender" />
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
              className="inline-flex h-8 w-8 items-center justify-center gap-1.5 rounded-full border border-lilac-300 bg-white text-xs font-semibold text-plum shadow-soft-sm transition hover:border-lavender hover:bg-lilac-50 sm:h-auto sm:w-auto sm:px-3 sm:py-2"
            >
              {user ? (
                <>
                  <User className="h-3.5 w-3.5 text-lavender" />
                  <span className="hidden max-w-[96px] truncate sm:inline">
                    {user.displayName}
                  </span>
                </>
              ) : (
                <>
                  <LogIn className="h-3.5 w-3.5 text-lavender" />
                  <span className="hidden sm:inline">Sign In</span>
                </>
              )}
            </button>

            <button
              type="button"
              onClick={() => setShowIntro(true)}
              aria-label="Open guide"
              title="Open launch intro & project walkthrough"
              className="inline-flex h-8 w-8 items-center justify-center gap-1.5 rounded-full border border-lilac-200 bg-white text-xs font-semibold text-plum-700 shadow-soft-sm transition hover:border-lavender hover:bg-lilac-50 sm:h-auto sm:w-auto sm:px-3 sm:py-2"
            >
              <HelpCircle className="h-3.5 w-3.5 text-lavender" />
              <span className="hidden sm:inline">Guide</span>
            </button>

            <button
              type="button"
              onClick={() => setSyncModalOpen(true)}
              aria-label="Share trip folders"
              title="Share & collaborate on trip folders"
              className="inline-flex h-8 w-8 items-center justify-center gap-1.5 rounded-full border border-lilac-300 bg-white text-xs font-bold text-plum shadow-soft-sm transition hover:border-lavender hover:bg-lilac-100 sm:h-auto sm:w-auto sm:px-3.5 sm:py-2"
            >
              <Cloud className="h-3.5 w-3.5 text-lavender" />
              <span className="hidden sm:inline">Share</span>
            </button>

            <div className="relative">
              <button
                type="button"
                onClick={handleOpenCreate}
                aria-label="New Travel Plan"
                title="New Travel Plan"
                className={`inline-flex h-8 w-8 items-center justify-center gap-1.5 rounded-full bg-iris-grad text-xs font-bold text-white shadow-soft-sm transition hover:-translate-y-0.5 hover:brightness-105 sm:h-auto sm:w-auto sm:px-4 sm:py-2 ${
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
                  className="absolute right-0 top-[calc(100%+12px)] z-50 w-[290px] max-w-[calc(100vw-2rem)] rounded-2xl border border-lavender/30 bg-plum p-4 text-left text-white shadow-soft-hover sm:w-[320px]"
                >
                  <span
                    aria-hidden="true"
                    className="absolute -top-1.5 right-8 h-3 w-3 rotate-45 bg-plum"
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
                    Click <strong className="text-white">New Travel Plan</strong>{" "}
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
      <main className="mx-auto max-w-7xl px-5 py-8 sm:px-8 sm:py-10">
        {/* Soft Notebook Hero Card with Washi Tape & Y2K Journal Stickers */}
        <section className="relative mb-9 flex flex-col justify-between gap-6 rounded-3xl border border-lilac-200 bg-paper-cream/95 p-6 shadow-soft backdrop-blur-sm sm:p-8 lg:flex-row lg:items-end">
          {/* Decorative translucent washi tape strips */}
          <span
            aria-hidden="true"
            className="perla-washi-lilac pointer-events-none absolute -top-2.5 left-10 h-5 w-24 -rotate-2 rounded-sm"
          />
          <span
            aria-hidden="true"
            className="perla-washi-matcha pointer-events-none absolute -top-2 right-12 hidden h-5 w-20 rotate-2 rounded-sm sm:block"
          />
          {/* Cute 2000s puffy die-cut stickers + subtle postmark */}
          <Y2KStarSticker
            size={30}
            className="absolute -left-3.5 -top-3.5 -rotate-12"
          />
          <Y2KSparkleSticker
            size={24}
            className="absolute -bottom-2.5 right-6 hidden rotate-12 sm:block"
          />
          <RetroPostmarkStamp
            label="PERLA POST"
            sub="2000s"
            className="absolute -top-4 right-36 hidden rotate-12 lg:inline-flex"
          />

          <div className="max-w-2xl">
            <p className="mb-2 text-xs font-medium tracking-wide text-plum-600 sm:text-sm">
              The last travel planning app you&apos;ll ever need
            </p>
            <h1 className="font-display text-4xl font-normal leading-[1.08] tracking-tight text-plum sm:text-5xl">
              Meet <span className="lowercase">perla</span>, your{" "}
              <span className="bg-gradient-to-r from-[#7251FF] via-[#B452EB] to-[#F06EA6] bg-clip-text font-pearl italic text-transparent">
                travel planning journal.
              </span>
            </h1>
            <p className="mt-3 max-w-xl text-sm leading-relaxed text-plum-700/90">
              Keep every trip, saved link, and travel note in one effortless
              place. Drop in spots from Instagram, TikTok, or Google Maps, pin
              your hotel, and turn scattered ideas into smart day-by-day routes
              — with local gems and detours discovered along the way.
            </p>
          </div>

          <div className="flex w-full flex-col gap-2 sm:flex-row lg:w-auto lg:flex-col">
            <div className="relative min-w-[260px]">
              <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-plum-400" />
              <input
                type="text"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="Search trips, cities, or notes…"
                className="w-full rounded-2xl border border-lilac-200 bg-lilac-50/80 py-2.5 pl-10 pr-4 text-xs font-medium text-plum placeholder:text-plum-400 transition focus:border-lavender focus:bg-white focus:outline-none focus:ring-2 focus:ring-lavender/15"
              />
            </div>

            <button
              type="button"
              onClick={resetAllProjects}
              className="inline-flex items-center justify-center gap-1.5 rounded-2xl border border-lilac-200 bg-white px-3 py-2 text-[11px] font-medium text-plum-600 transition hover:border-lilac-300 hover:bg-lilac-100 hover:text-plum"
            >
              <RotateCcw className="h-3.5 w-3.5" />
              Reset Demo Trips
            </button>
          </div>
        </section>

        {/* Soft Pastel Tabbed Folder Cards Grid */}
        <div className="grid grid-cols-1 gap-7 md:grid-cols-2 xl:grid-cols-3">
          {filteredProjects.map((project, idx) => {
            const accentStyle =
              PROJECT_ACCENTS[project.accent] || PROJECT_ACCENTS.violet;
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

            return (
              <div key={project.id} className="group flex flex-col">
                {/* Soft Physical Folder Tab */}
                <div className="flex items-end justify-between px-3">
                  <div
                    className={`perla-y2k-gloss inline-flex items-center gap-1.5 rounded-t-2xl border border-b-0 px-3.5 py-1.5 font-mono text-[11px] font-medium ${accentStyle.tabBg} ${accentStyle.border} ${accentStyle.text}`}
                  >
                    <span className="opacity-65">
                      {String(idx + 1).padStart(2, "0")}
                    </span>
                    <span className="opacity-40">·</span>
                    <span className="max-w-[170px] truncate">
                      {project.destination}
                    </span>
                  </div>

                  <div className="mb-1.5 flex items-center gap-1 opacity-80 transition-opacity group-hover:opacity-100">
                    <button
                      type="button"
                      onClick={(e) => {
                        e.preventDefault();
                        e.stopPropagation();
                        setExportProject(project);
                      }}
                      aria-label={`Export ${project.name}`}
                      title="Export to Google Maps, Notion Markdown, or PDF"
                      className="rounded-xl border border-lilac-200 bg-white p-1.5 text-plum-600 shadow-soft-sm transition hover:border-lavender hover:bg-lilac-100 hover:text-lavender-700"
                    >
                      <Download className="h-3.5 w-3.5" />
                    </button>
                    <button
                      type="button"
                      onClick={(e) => handleOpenEdit(project, e)}
                      aria-label={`Edit ${project.name}`}
                      title="Edit trip brief, hotel & dates"
                      className="rounded-xl border border-lilac-200 bg-white p-1.5 text-plum-600 shadow-soft-sm transition hover:border-lilac-300 hover:bg-lilac-100 hover:text-plum"
                    >
                      <Edit3 className="h-3.5 w-3.5" />
                    </button>
                    <button
                      type="button"
                      onClick={(e) => handleDelete(project, e)}
                      aria-label={`Delete ${project.name}`}
                      title="Delete travel plan"
                      className="rounded-xl border border-lilac-200 bg-white p-1.5 text-plum-600 shadow-soft-sm transition hover:border-rose-accent/40 hover:bg-rose-soft hover:text-rose-ink"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  </div>
                </div>

                {/* Folder Card Body */}
                <Link
                  href={`/travel?id=${project.id}`}
                  className="flex flex-1 flex-col overflow-hidden rounded-3xl rounded-tl-none border border-lilac-200 bg-white shadow-soft transition-all duration-200 hover:-translate-y-1 hover:border-lilac-300 hover:shadow-soft-hover"
                >
                  {/* Muted Pastel Cover Header with Y2K Glossy Stationery Sheen */}
                  <div
                    className={`perla-y2k-gloss flex items-start justify-between gap-3 border-b px-5 py-4 ${accentStyle.bg} ${accentStyle.border} ${accentStyle.text}`}
                  >
                    <div className="min-w-0">
                      <h2 className="font-display text-[26px] font-normal leading-tight tracking-tight">
                        {project.name}
                      </h2>
                      <div className="mt-2 flex flex-wrap items-center gap-1.5">
                        <span className="inline-flex items-center gap-1 rounded-full bg-white/80 px-2.5 py-0.5 font-mono text-[10px] font-medium text-plum backdrop-blur-sm">
                          <Calendar className="h-3 w-3 text-lavender" />
                          {formatDateRange(
                            project.startDate,
                            project.endDate,
                            project.dateMode,
                            project.flexibleDays,
                            project.flexibleWindow
                          )}
                        </span>
                        {project.dateMode !== "flexible" && (
                          <span className="rounded-full bg-white/65 px-2 py-0.5 font-mono text-[10px] font-medium text-plum">
                            {daysCount}d
                          </span>
                        )}
                      </div>
                    </div>

                    <span className="perla-stamp relative flex h-14 w-14 shrink-0 items-center justify-center rounded-2xl p-1.5 transition-transform duration-200 group-hover:-rotate-3 group-hover:scale-105">
                      <CityStampIcon
                        stamp={project.emoji}
                        destination={project.destination}
                        name={project.name}
                        size={36}
                      />
                      {idx % 3 === 0 ? (
                        <Y2KStarSticker
                          size={18}
                          className="absolute -bottom-2 -right-2 rotate-12"
                        />
                      ) : idx % 3 === 1 ? (
                        <Y2KHeartSticker
                          size={17}
                          className="absolute -bottom-1.5 -right-1.5 -rotate-12"
                        />
                      ) : (
                        <Y2KSparkleSticker
                          size={17}
                          className="absolute -bottom-1.5 -right-1.5 rotate-6"
                        />
                      )}
                    </span>
                  </div>

                  {/* Brief & Places */}
                  <div className="flex flex-1 flex-col justify-between gap-4 bg-paper-cream p-5">
                    <div>
                      <span className="text-[10px] font-bold uppercase tracking-wider text-plum-400">
                        Journal Note &amp; Vibe
                      </span>
                      <p className="mt-1 line-clamp-3 font-pearl text-[19px] italic leading-[1.3] text-plum-800">
                        {project.instructions ||
                          "No notes yet — tap edit to jot down your pace, dream cafes, and must-hits~"}
                      </p>

                      {placeChips.length > 0 && (
                        <div className="mt-3.5 flex flex-wrap gap-1.5">
                          {placeChips.slice(0, 4).map((place) => (
                            <span
                              key={place}
                              className={`inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-[11px] font-medium text-plum ${accentStyle.softBg}`}
                            >
                              <MapPin className="h-2.5 w-2.5 text-lavender" />
                              {place}
                            </span>
                          ))}
                          {placeChips.length > 4 && (
                            <span className="rounded-full border border-lilac-200 bg-lilac-50 px-2 py-0.5 font-mono text-[10px] text-plum-600">
                              +{placeChips.length - 4}
                            </span>
                          )}
                        </div>
                      )}
                    </div>

                    {/* Soft Footer Row with Journal Stitch Line */}
                    <div className="flex items-center justify-between border-t border-dashed border-lilac-200/90 pt-3.5">
                      <div className="flex flex-wrap items-center gap-1.5 font-mono text-[11px] text-plum-700">
                        <span className="rounded-full border border-lilac-200 bg-pearl-mist px-2.5 py-0.5 font-medium">
                          {project.pearls.length}{" "}
                          {project.pearls.length === 1 ? "pearl" : "pearls"}
                        </span>
                        {project.hotel && (
                          <span className="inline-flex items-center gap-1 rounded-full bg-butter-soft px-2 py-0.5 font-sans text-[10px] font-bold text-butter-ink">
                            <BedDouble className="h-2.5 w-2.5" />
                            hotel
                          </span>
                        )}
                        {project.itinerary && (
                          <span className="rounded-full bg-matcha-soft px-2.5 py-0.5 text-[10px] font-medium text-matcha-ink">
                            routed
                          </span>
                        )}
                      </div>

                      <span className="inline-flex items-center gap-1 text-xs font-semibold text-lavender-600 transition-colors group-hover:text-plum">
                        Open Map
                        <ArrowUpRight className="h-3.5 w-3.5 transition-transform group-hover:translate-x-0.5 group-hover:-translate-y-0.5" />
                      </span>
                    </div>
                  </div>
                </Link>
              </div>
            );
          })}

          {/* Soft Add Folder Ghost Card */}
          <button
            type="button"
            onClick={handleOpenCreate}
            className="group mt-7 flex min-h-[280px] flex-col items-center justify-center gap-3 rounded-3xl border border-dashed border-lilac-300 bg-white/65 p-8 text-center transition-all duration-200 hover:-translate-y-1 hover:border-lavender hover:bg-pearl-mist/70 hover:shadow-soft"
          >
            <span className="flex h-12 w-12 items-center justify-center rounded-2xl border border-lilac-200 bg-white text-lavender shadow-soft-sm transition-transform duration-200 group-hover:scale-105">
              <Plus className="h-6 w-6" />
            </span>
            <div>
              <p className="font-display text-xl font-normal text-plum">
                Start a New Trip
              </p>
              <p className="mt-1 max-w-xs text-xs leading-relaxed text-plum-600">
                Name your trip, set dates &amp; neighborhoods, and open your
                interactive perla map.
              </p>
            </div>
          </button>
        </div>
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

      <WorkspaceSyncModal
        open={syncModalOpen}
        projects={projects}
        onClose={() => setSyncModalOpen(false)}
        onImportProjects={importProjects}
        onProjectUpdated={upsertProject}
      />

      <ExportTripModal
        open={Boolean(exportProject)}
        project={exportProject}
        onClose={() => setExportProject(null)}
        onSaveGoogleMapUrl={(url) => {
          if (!exportProject) return;
          const updated = {
            ...exportProject,
            googleMapUrl: url || undefined,
            updatedAt: new Date().toISOString(),
          };
          upsertProject(updated, false);
          setExportProject(updated);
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
    </div>
  );
}
