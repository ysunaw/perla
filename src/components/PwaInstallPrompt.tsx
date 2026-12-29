"use client";

import React, { useEffect, useState } from "react";
import {
  CheckCircle2,
  Download,
  MoreVertical,
  PlusSquare,
  Share,
  Smartphone,
  Sparkles,
  X,
} from "lucide-react";
import { PerlaLogo } from "./PerlaLogo";

export interface BeforeInstallPromptEvent extends Event {
  prompt: () => Promise<void>;
  userChoice: Promise<{ outcome: "accepted" | "dismissed"; platform: string }>;
}

declare global {
  interface Window {
    __perlaDeferredInstallPrompt?: BeforeInstallPromptEvent | null;
  }
}

export function usePwaInstall() {
  const [deferredPrompt, setDeferredPrompt] =
    useState<BeforeInstallPromptEvent | null>(null);
  const [isStandalone, setIsStandalone] = useState(false);
  const [isIos, setIsIos] = useState(false);

  useEffect(() => {
    if (typeof window === "undefined") return;

    const checkStandalone = () => {
      const standaloneMedia = window.matchMedia(
        "(display-mode: standalone)"
      ).matches;
      const iosStandalone = Boolean(
        (window.navigator as Navigator & { standalone?: boolean }).standalone
      );
      setIsStandalone(standaloneMedia || iosStandalone);
    };

    checkStandalone();

    const ua = window.navigator.userAgent || "";
    const iosDevice =
      /iPad|iPhone|iPod/.test(ua) ||
      (ua.includes("Mac") && "ontouchend" in document);
    setIsIos(iosDevice);

    if (window.__perlaDeferredInstallPrompt) {
      setDeferredPrompt(window.__perlaDeferredInstallPrompt);
    }

    const onBeforeInstall = (e: Event) => {
      e.preventDefault();
      const promptEvent = e as BeforeInstallPromptEvent;
      window.__perlaDeferredInstallPrompt = promptEvent;
      setDeferredPrompt(promptEvent);
    };

    const onInstalled = () => {
      window.__perlaDeferredInstallPrompt = null;
      setDeferredPrompt(null);
      setIsStandalone(true);
    };

    window.addEventListener("beforeinstallprompt", onBeforeInstall);
    window.addEventListener("appinstalled", onInstalled);

    return () => {
      window.removeEventListener("beforeinstallprompt", onBeforeInstall);
      window.removeEventListener("appinstalled", onInstalled);
    };
  }, []);

  const triggerInstall = async (): Promise<"accepted" | "dismissed" | "manual"> => {
    const promptEvent = deferredPrompt || window.__perlaDeferredInstallPrompt;
    if (!promptEvent) return "manual";
    try {
      await promptEvent.prompt();
      const choice = await promptEvent.userChoice;
      if (choice.outcome === "accepted") {
        window.__perlaDeferredInstallPrompt = null;
        setDeferredPrompt(null);
      }
      return choice.outcome;
    } catch {
      return "manual";
    }
  };

  return {
    canNativeInstall: Boolean(deferredPrompt),
    isStandalone,
    isIos,
    triggerInstall,
  };
}

/**
 * Registers Perla's lightweight PWA service worker and captures beforeinstallprompt
 * globally across every route.
 */
export function PwaRegistrar() {
  useEffect(() => {
    if (typeof window === "undefined") return;

    const onBeforeInstall = (e: Event) => {
      e.preventDefault();
      window.__perlaDeferredInstallPrompt = e as BeforeInstallPromptEvent;
    };
    window.addEventListener("beforeinstallprompt", onBeforeInstall);

    if ("serviceWorker" in navigator) {
      const basePath = (process.env.NEXT_PUBLIC_BASE_PATH || "").replace(
        /\/$/,
        ""
      );
      navigator.serviceWorker
        .register(`${basePath}/sw.js`, { scope: `${basePath}/` })
        .catch(() => {
          // Non-blocking: ignore if running in a restricted context
        });
    }

    return () => {
      window.removeEventListener("beforeinstallprompt", onBeforeInstall);
    };
  }, []);

  return null;
}

interface InstallAppModalProps {
  open: boolean;
  onClose: () => void;
}

export function InstallAppModal({ open, onClose }: InstallAppModalProps) {
  const { canNativeInstall, isStandalone, isIos, triggerInstall } =
    usePwaInstall();
  const [installing, setInstalling] = useState(false);
  const [installedJustNow, setInstalledJustNow] = useState(false);

  if (!open) return null;

  const handleNativeInstall = async () => {
    setInstalling(true);
    const outcome = await triggerInstall();
    setInstalling(false);
    if (outcome === "accepted") {
      setInstalledJustNow(true);
    }
  };

  return (
    <div
      className="fixed inset-0 z-[1100] flex items-end justify-center bg-plum/35 p-0 backdrop-blur-sm sm:items-center sm:p-4"
      role="dialog"
      aria-modal="true"
      aria-label="Install perla mobile app"
      onClick={onClose}
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="relative flex max-h-[90dvh] w-full max-w-md flex-col overflow-hidden rounded-t-3xl border border-b-0 border-lilac-200 bg-paper-cream shadow-soft-hover sm:rounded-3xl sm:border-b"
      >
        {/* Mobile Sheet Grabber */}
        <div className="flex justify-center bg-pearl-mist/70 pt-2 sm:hidden">
          <span className="h-1 w-10 rounded-full bg-lilac-300/80" />
        </div>

        {/* Header */}
        <div className="flex items-center justify-between border-b border-lilac-200 bg-pearl-mist/70 px-5 py-4 sm:px-6">
          <div className="flex items-center gap-3">
            <div className="flex h-11 w-11 items-center justify-center rounded-2xl bg-white shadow-soft-sm">
              <PerlaLogo size={32} />
            </div>
            <div>
              <p className="font-mono text-[10px] font-medium uppercase tracking-wider text-plum-600">
                Mobile App · PWA
              </p>
              <h2 className="font-display text-2xl font-normal leading-tight text-plum">
                Add perla to Home Screen
              </h2>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label="Close install dialog"
            className="flex h-9 w-9 items-center justify-center rounded-full bg-white/90 text-plum transition hover:bg-white"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {/* Body */}
        <div className="perla-scroll flex-1 space-y-4 overflow-y-auto px-5 py-5 pb-[max(1.5rem,env(safe-area-inset-bottom))] sm:px-6">
          {isStandalone || installedJustNow ? (
            <div className="rounded-2xl border border-matcha-ink/20 bg-matcha-soft/55 p-4 text-center">
              <CheckCircle2 className="mx-auto mb-2 h-7 w-7 text-matcha-ink" />
              <p className="font-display text-xl text-plum">
                perla is installed!
              </p>
              <p className="mt-1 text-xs leading-relaxed text-plum-700">
                You&apos;re using perla in full-screen app mode — your trips,
                pearls, and maps open right from your home screen.
              </p>
            </div>
          ) : (
            <>
              <p className="text-xs leading-relaxed text-plum-700">
                Install <strong className="lowercase text-plum">perla</strong>{" "}
                as a full-screen mobile app on iPhone or Android — no app store
                needed, instant launch from your home screen, and offline access
                to your travel folders.
              </p>

              {canNativeInstall && (
                <button
                  type="button"
                  disabled={installing}
                  onClick={handleNativeInstall}
                  className="flex w-full items-center justify-center gap-2 rounded-full bg-iris-grad px-5 py-3 text-sm font-semibold text-white shadow-soft-sm transition hover:brightness-105 disabled:opacity-50"
                >
                  <Download className="h-4 w-4" />
                  <span>
                    {installing ? "Installing…" : "Install perla App Now"}
                  </span>
                  <Sparkles className="h-4 w-4" />
                </button>
              )}

              {/* iPhone / iPad Instructions */}
              <div
                className={`rounded-2xl border p-4 ${
                  isIos
                    ? "border-lavender/45 bg-white shadow-soft-sm"
                    : "border-lilac-200 bg-white/80"
                }`}
              >
                <div className="mb-2 flex items-center justify-between gap-2">
                  <span className="inline-flex items-center gap-1.5 text-xs font-bold text-plum">
                    <Smartphone className="h-3.5 w-3.5 text-lavender" />
                    iPhone &amp; iPad (Safari)
                  </span>
                  {isIos && (
                    <span className="rounded-full bg-lilac-100 px-2 py-0.5 text-[10px] font-semibold text-lavender-700">
                      Your device
                    </span>
                  )}
                </div>
                <ol className="space-y-2 text-xs text-plum-700">
                  <li className="flex items-start gap-2">
                    <span className="mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-lilac-100 font-mono text-[10px] font-bold text-lavender-700">
                      1
                    </span>
                    <span>
                      Tap the{" "}
                      <strong className="inline-flex items-center gap-0.5 text-plum">
                        <Share className="h-3 w-3 text-lavender" /> Share
                      </strong>{" "}
                      button in Safari&apos;s toolbar.
                    </span>
                  </li>
                  <li className="flex items-start gap-2">
                    <span className="mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-lilac-100 font-mono text-[10px] font-bold text-lavender-700">
                      2
                    </span>
                    <span>
                      Scroll down and tap{" "}
                      <strong className="inline-flex items-center gap-0.5 text-plum">
                        <PlusSquare className="h-3 w-3 text-lavender" /> Add to
                        Home Screen
                      </strong>
                      , then tap <strong className="text-plum">Add</strong>.
                    </span>
                  </li>
                </ol>
              </div>

              {/* Android Instructions */}
              <div
                className={`rounded-2xl border p-4 ${
                  !isIos
                    ? "border-lavender/45 bg-white shadow-soft-sm"
                    : "border-lilac-200 bg-white/80"
                }`}
              >
                <div className="mb-2 flex items-center gap-1.5 text-xs font-bold text-plum">
                  <Smartphone className="h-3.5 w-3.5 text-rose-accent" />
                  Android (Chrome / Edge)
                </div>
                <ol className="space-y-2 text-xs text-plum-700">
                  <li className="flex items-start gap-2">
                    <span className="mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-lilac-100 font-mono text-[10px] font-bold text-lavender-700">
                      1
                    </span>
                    <span>
                      Tap the browser menu{" "}
                      <strong className="inline-flex items-center text-plum">
                        <MoreVertical className="h-3 w-3 text-lavender" />
                      </strong>{" "}
                      at the top right.
                    </span>
                  </li>
                  <li className="flex items-start gap-2">
                    <span className="mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-lilac-100 font-mono text-[10px] font-bold text-lavender-700">
                      2
                    </span>
                    <span>
                      Tap <strong className="text-plum">Install app</strong> or{" "}
                      <strong className="text-plum">Add to Home screen</strong>.
                    </span>
                  </li>
                </ol>
              </div>
            </>
          )}
        </div>
      </div>
    </div>
  );
}
