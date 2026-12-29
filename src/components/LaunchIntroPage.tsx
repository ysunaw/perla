"use client";

import React from "react";
import {
  ArrowRight,
  Compass,
  FolderHeart,
  LogIn,
  MapPin,
  NotebookPen,
  Route,
  Smartphone,
  User,
} from "lucide-react";
import { PerlaLogo } from "./PerlaLogo";
import {
  RetroPostmarkStamp,
  Y2KHeartSticker,
  Y2KSparkleSticker,
  Y2KStarSticker,
} from "./Y2KStickers";

interface LaunchIntroPageProps {
  projectCount: number;
  userDisplayName?: string | null;
  onOpenAuth?: () => void;
  onOpenInstall?: () => void;
  showInstallButton?: boolean;
  onStartTour: () => void;
  onEnterJournal: () => void;
}

export function LaunchIntroPage({
  projectCount,
  userDisplayName,
  onOpenAuth,
  onOpenInstall,
  showInstallButton = false,
  onStartTour,
  onEnterJournal,
}: LaunchIntroPageProps) {
  return (
    <div className="relative flex min-h-[100dvh] w-full flex-col justify-between overflow-x-clip bg-paper perla-dotgrid bg-soft-mesh text-plum">
      {/* Minimalist Masthead */}
      <header className="mx-auto flex w-full max-w-6xl items-center justify-between gap-2 px-4 pt-[max(0.875rem,env(safe-area-inset-top))] pb-3 sm:px-10 sm:py-5">
        <div className="flex items-center gap-2 sm:gap-2.5">
          <PerlaLogo size={38} className="h-8 w-8 sm:h-[38px] sm:w-[38px]" />
          <span className="font-logo text-[26px] font-normal lowercase leading-none tracking-[-0.02em] text-plum sm:text-[30px]">
            perla
          </span>
        </div>

        <div className="flex items-center gap-1.5 sm:gap-2">
          {showInstallButton && onOpenInstall && (
            <button
              type="button"
              onClick={onOpenInstall}
              aria-label="Install perla mobile app"
              title="Install perla as a mobile app"
              className="inline-flex h-9 w-9 items-center justify-center gap-1.5 rounded-full border border-lilac-200 bg-white/90 text-xs font-semibold text-plum shadow-soft-sm backdrop-blur-sm transition hover:border-lavender hover:bg-lilac-50 sm:h-auto sm:w-auto sm:px-3.5 sm:py-2"
            >
              <Smartphone className="h-4 w-4 text-lavender sm:h-3.5 sm:w-3.5" />
              <span className="hidden sm:inline">Get App</span>
            </button>
          )}

          {onOpenAuth && (
            <button
              type="button"
              onClick={onOpenAuth}
              aria-label={userDisplayName ? userDisplayName : "Sign In"}
              className="inline-flex h-9 w-9 items-center justify-center gap-1.5 rounded-full border border-lilac-200 bg-white/90 text-xs font-semibold text-plum shadow-soft-sm backdrop-blur-sm transition hover:border-lavender hover:bg-lilac-50 sm:h-auto sm:w-auto sm:px-3.5 sm:py-2"
            >
              {userDisplayName ? (
                <>
                  <User className="h-4 w-4 text-lavender sm:h-3.5 sm:w-3.5" />
                  <span className="hidden sm:inline">{userDisplayName}</span>
                </>
              ) : (
                <>
                  <LogIn className="h-4 w-4 text-lavender sm:h-3.5 sm:w-3.5" />
                  <span className="hidden sm:inline">Sign In</span>
                </>
              )}
            </button>
          )}

          <button
            type="button"
            onClick={onEnterJournal}
            className="inline-flex min-h-[36px] items-center gap-1.5 rounded-full border border-lilac-300 bg-white/90 px-3.5 py-2 text-xs font-semibold text-plum shadow-soft-sm backdrop-blur-sm transition hover:border-lavender hover:bg-lilac-50 sm:px-4"
          >
            <FolderHeart className="h-3.5 w-3.5 text-lavender" />
            <span className="sm:hidden">Journal ({projectCount})</span>
            <span className="hidden sm:inline">
              Open Journal ({projectCount})
            </span>
          </button>
        </div>
      </header>

      {/* Editorial Centerpiece */}
      <main className="mx-auto flex w-full max-w-5xl flex-1 flex-col items-center justify-center px-4 py-6 text-center sm:px-10 sm:py-12">
        <p className="mb-2.5 text-xs font-medium tracking-wide text-plum-600 sm:mb-3 sm:text-sm">
          The last travel planning app you&apos;ll ever need
        </p>

        <h1 className="max-w-3xl font-display text-[42px] font-normal leading-[1.04] tracking-tight text-plum sm:text-7xl">
          Meet <span className="lowercase">perla</span>,{" "}
          <span className="bg-gradient-to-r from-[#7251FF] via-[#B452EB] to-[#F06EA6] bg-clip-text font-pearl italic text-transparent">
            your travel agent.
          </span>
        </h1>

        <p className="mt-4 max-w-xl text-sm leading-relaxed text-plum-700/90 sm:mt-5 sm:text-base">
          Plan trips the way you actually collect ideas. Drop in links from
          Instagram, TikTok, or Google Maps, pin your hotel, and let{" "}
          <span className="font-semibold lowercase text-plum">perla</span> turn
          scattered inspiration into smart day-by-day maps.
        </p>

        {/* Primary & Secondary Launch Actions */}
        <div className="mt-7 flex w-full max-w-sm flex-col items-center justify-center gap-3 sm:mt-8 sm:max-w-none sm:flex-row">
          <button
            type="button"
            onClick={onStartTour}
            className="inline-flex min-h-[48px] w-full items-center justify-center gap-2 rounded-full bg-iris-grad px-6 py-3.5 text-sm font-semibold text-white shadow-soft-hover transition hover:-translate-y-0.5 hover:brightness-105 sm:w-auto"
          >
            <Compass className="h-4 w-4" />
            <span>Get started</span>
            <ArrowRight className="h-4 w-4" />
          </button>

          <button
            type="button"
            onClick={onEnterJournal}
            className="inline-flex min-h-[48px] w-full items-center justify-center gap-2 rounded-full border border-lilac-300 bg-white/95 px-6 py-3.5 text-sm font-semibold text-plum shadow-soft-sm transition hover:border-lavender hover:bg-lilac-50 sm:w-auto"
          >
            <span>Go straight to my journal</span>
          </button>
        </div>

        {/* 3 Minimalist Feature Preview Cards taped like Y2K journal clippings */}
        <div className="mt-10 grid w-full max-w-4xl grid-cols-1 gap-5 px-1 text-left sm:mt-12 sm:grid-cols-3 sm:px-0">
          <div className="relative rounded-3xl border border-lilac-200 bg-paper-cream/95 p-5 pt-6 shadow-soft backdrop-blur-sm transition-transform duration-200 hover:-translate-y-0.5">
            <span
              aria-hidden="true"
              className="perla-washi-lilac pointer-events-none absolute -top-2.5 left-7 h-4 w-20 -rotate-2"
            />
            <Y2KStarSticker
              size={24}
              className="absolute -right-1.5 -top-2.5 rotate-12 sm:-right-2"
            />
            <span className="inline-flex h-9 w-9 items-center justify-center rounded-2xl bg-lilac-100 text-lavender">
              <MapPin className="h-4 w-4" />
            </span>
            <p className="mt-3 font-mono text-[10px] uppercase tracking-wider text-plum-400">
              01 · Smart Paste
            </p>
            <h2 className="mt-0.5 font-display text-2xl font-normal text-plum">
              Save spots effortlessly
            </h2>
            <p className="mt-1.5 text-xs leading-relaxed text-plum-600">
              Paste a Google Maps link, reel caption, or quick note and watch it
              turn into a categorized Pearl pin on your map.
            </p>
          </div>

          <div className="relative rounded-3xl border border-lilac-200 bg-paper-cream/95 p-5 pt-6 shadow-soft backdrop-blur-sm transition-transform duration-200 hover:-translate-y-0.5">
            <span
              aria-hidden="true"
              className="perla-washi-butter pointer-events-none absolute -top-2.5 left-1/2 h-4 w-20 -translate-x-1/2 rotate-1"
            />
            <Y2KHeartSticker
              size={22}
              className="absolute -bottom-2 -right-1.5 -rotate-12 sm:-right-2"
            />
            <span className="inline-flex h-9 w-9 items-center justify-center rounded-2xl bg-butter-soft text-butter-ink">
              <Route className="h-4 w-4" />
            </span>
            <p className="mt-3 font-mono text-[10px] uppercase tracking-wider text-plum-400">
              02 · Itinerary Planning
            </p>
            <h2 className="mt-0.5 font-display text-2xl font-normal text-plum">
              Shape days around your vibe
            </h2>
            <p className="mt-1.5 text-xs leading-relaxed text-plum-600">
              Weave saved spots, timely exhibitions, and gems Along Your Way
              into relaxed or packed daily routes — drag and reorder anytime.
            </p>
          </div>

          <div className="relative rounded-3xl border border-lilac-200 bg-paper-cream/95 p-5 pt-6 shadow-soft backdrop-blur-sm transition-transform duration-200 hover:-translate-y-0.5">
            <span
              aria-hidden="true"
              className="perla-washi-rose pointer-events-none absolute -top-2.5 right-7 h-4 w-20 rotate-2"
            />
            <Y2KSparkleSticker
              size={22}
              className="absolute -left-1.5 -top-2.5 -rotate-12 sm:-left-2"
            />
            <RetroPostmarkStamp
              label="AIR MAIL"
              sub="PERLA"
              className="absolute -bottom-3 -right-3 hidden rotate-12 sm:inline-flex"
            />
            <span className="inline-flex h-9 w-9 items-center justify-center rounded-2xl bg-rose-soft text-rose-ink">
              <NotebookPen className="h-4 w-4" />
            </span>
            <p className="mt-3 font-mono text-[10px] uppercase tracking-wider text-plum-400">
              03 · Journal &amp; Share
            </p>
            <h2 className="mt-0.5 font-display text-2xl font-normal text-plum">
              Co-plan, jot &amp; export
            </h2>
            <p className="mt-1.5 text-xs leading-relaxed text-plum-600">
              Keep freeform notes on your Canvas, collaborate live with friends,
              and export straight to Google Maps, Markdown, or PDF.
            </p>
          </div>
        </div>
      </main>

      {/* Subtle Stationery Footer */}
      <footer className="mx-auto flex w-full max-w-6xl items-center justify-center gap-2.5 px-6 pt-4 pb-[max(1.25rem,env(safe-area-inset-bottom))] text-[11px] text-plum-400">
        <span className="h-px w-8 border-t border-dashed border-lilac-300" />
        <span className="font-mono text-[10px] tracking-wider">
          perla · the world is your oyster
        </span>
        <span className="h-px w-8 border-t border-dashed border-lilac-300" />
      </footer>
    </div>
  );
}
