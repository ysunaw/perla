"use client";

import React, { useEffect } from "react";
import { Check, PenLine, RotateCcw, Settings2, X } from "lucide-react";
import {
  DEFAULT_HANDWRITTEN_FONT_ID,
  HANDWRITTEN_FONT_OPTIONS,
} from "@/lib/handwrittenFonts";
import { useHandwrittenFont } from "@/hooks/useHandwrittenFont";

interface JournalSettingsModalProps {
  open: boolean;
  onClose: () => void;
}

export function JournalSettingsModal({
  open,
  onClose,
}: JournalSettingsModalProps) {
  const { fontId, fontOption, setFontId, resetFont } = useHandwrittenFont();

  useEffect(() => {
    if (!open) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [open, onClose]);

  if (!open) return null;

  const isDefault = fontId === DEFAULT_HANDWRITTEN_FONT_ID;

  return (
    <div
      className="fixed inset-0 z-50 flex items-end justify-center bg-plum-950/45 p-0 backdrop-blur-[2px] sm:items-center sm:p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="journal-settings-title"
      onClick={onClose}
    >
      <div
        className="relative flex max-h-[92dvh] w-full flex-col overflow-hidden rounded-t-3xl border-[1.5px] border-plum/80 bg-paper-cream shadow-[6px_6px_0_0_rgba(38,22,62,0.18)] sm:max-w-xl sm:rounded-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Decorative patterned masking tape strip */}
        <span
          aria-hidden="true"
          className="perla-tape-flat perla-tape-stripes pointer-events-none absolute -top-2 left-1/2 z-20 hidden h-4 w-28 -translate-x-1/2 -rotate-1 bg-[#E5DCFF]/90 sm:block"
        />

        {/* Header */}
        <div className="relative flex items-start justify-between gap-3 border-b-[1.5px] border-dashed border-plum/25 bg-paper-warm/90 px-5 py-4 sm:px-6">
          <div className="flex items-start gap-2.5">
            <span className="mt-0.5 inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-xl border-[1.5px] border-plum/60 bg-white text-lavender shadow-[2px_2px_0_0_rgba(38,22,62,0.1)]">
              <Settings2 className="h-4 w-4" />
            </span>
            <div>
              <h2
                id="journal-settings-title"
                className="font-display text-[24px] font-normal leading-tight text-plum"
              >
                Journal Settings
              </h2>
              <p className="mt-0.5 text-xs text-plum-600">
                Choose the handwriting pen style for your folders, dates &amp;
                notes.
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label="Close journal settings"
            className="rounded-xl border border-plum/25 bg-white p-1.5 text-plum-600 shadow-[1.5px_1.5px_0_0_rgba(38,22,62,0.06)] transition hover:border-plum hover:text-plum"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {/* Scrollable Body */}
        <div className="perla-scroll flex-1 space-y-4 overflow-y-auto px-5 py-4 sm:px-6">
          {/* Live Stationery Specimen Preview */}
          <div className="overflow-hidden rounded-2xl border-[1.5px] border-plum/65 bg-paper shadow-[3px_3px_0_0_rgba(38,22,62,0.08)]">
            <div
              className="perla-pattern-polka border-b border-plum/20 px-4 py-3"
              style={{ backgroundColor: fontOption.swatchBg }}
            >
              <div className="flex items-center justify-between gap-2">
                <span className="font-mono text-[9.5px] uppercase tracking-[0.14em] text-plum-700/85">
                  LIVE PREVIEW · {fontOption.name}
                </span>
                <span className="perla-ink-stamp border-plum/45 bg-paper-cream/90 text-plum">
                  TOKYO
                </span>
              </div>
              <div className="mt-1.5 flex flex-wrap items-baseline justify-between gap-x-3 gap-y-1">
                <span className="font-handwritten text-[calc(23px*var(--perla-hw-scale))] leading-[1.2] text-plum">
                  Tokyo Drift &apos;26
                </span>
                <span className="font-handwritten text-[calc(15.5px*var(--perla-hw-scale))] leading-none text-plum-900 underline decoration-plum/35 decoration-dotted underline-offset-[4px]">
                  May 14 – May 18, 2026 / 5d
                </span>
              </div>
            </div>
            <div className="perla-folder-page px-4 py-2.5 pl-8">
              <p className="font-handwritten text-[calc(14px*var(--perla-hw-scale))] leading-[1.65] text-plum-800">
                pack film roll, Suica card &amp; tiny notebook for station
                stamps ~
              </p>
            </div>
          </div>

          {/* 5 Handwritten Font Options */}
          <div>
            <div className="mb-2 flex items-center justify-between">
              <span className="inline-flex items-center gap-1.5 font-mono text-[10px] font-medium uppercase tracking-[0.14em] text-plum-600">
                <PenLine className="h-3 w-3 text-lavender" />
                Handwritten Pen Style ({HANDWRITTEN_FONT_OPTIONS.length})
              </span>
              <span className="font-mono text-[10px] text-plum-400">
                updates instantly
              </span>
            </div>

            <div
              role="radiogroup"
              aria-label="Handwritten font options"
              className="space-y-2.5"
            >
              {HANDWRITTEN_FONT_OPTIONS.map((option) => {
                const selected = option.id === fontId;
                return (
                  <button
                    key={option.id}
                    type="button"
                    role="radio"
                    aria-checked={selected}
                    onClick={() => setFontId(option.id)}
                    className={`group relative flex w-full flex-col gap-1.5 rounded-2xl border-[1.5px] px-4 py-3 text-left transition-all ${
                      selected
                        ? "border-plum bg-white shadow-[3.5px_3.5px_0_0_rgba(38,22,62,0.16)]"
                        : "border-plum/30 bg-paper/90 shadow-[2px_2px_0_0_rgba(38,22,62,0.05)] hover:-translate-y-0.5 hover:border-plum/70 hover:bg-white"
                    }`}
                  >
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div className="flex flex-wrap items-center gap-1.5">
                        <span className="text-xs font-bold text-plum">
                          {option.name}
                        </span>
                        {option.isDefault && (
                          <span className="rounded-md border border-plum/25 bg-butter-soft/90 px-1.5 py-0.5 font-mono text-[9px] font-medium uppercase tracking-wider text-butter-ink">
                            Default
                          </span>
                        )}
                        <span
                          className="rounded-md border border-plum/20 px-1.5 py-0.5 font-mono text-[9.5px]"
                          style={{
                            backgroundColor: option.swatchBg,
                            color: option.swatchInk,
                          }}
                        >
                          {option.tagline}
                        </span>
                      </div>

                      <span
                        className={`inline-flex h-5 w-5 shrink-0 items-center justify-center rounded-full border-[1.5px] transition ${
                          selected
                            ? "border-plum bg-lavender text-white"
                            : "border-plum/30 bg-paper-cream text-transparent group-hover:border-plum/60"
                        }`}
                      >
                        <Check className="h-3 w-3 stroke-[2.75]" />
                      </span>
                    </div>

                    {/* Authentic live font specimen */}
                    <div
                      className="truncate py-0.5 leading-[1.35] text-plum"
                      style={{
                        fontFamily: option.cssFamily,
                        fontSize: `${option.previewPx}px`,
                        fontWeight: 400,
                      }}
                    >
                      Tokyo Drift &apos;26 · May 14 – May 18 ~
                    </div>

                    <p className="text-[11px] leading-snug text-plum-600">
                      {option.description}
                    </p>
                  </button>
                );
              })}
            </div>
          </div>
        </div>

        {/* Footer */}
        <div className="flex flex-wrap items-center justify-between gap-2 border-t-[1.5px] border-dashed border-plum/20 bg-paper-warm/80 px-5 py-3 sm:px-6">
          <div className="flex items-center gap-2">
            {!isDefault ? (
              <button
                type="button"
                onClick={resetFont}
                className="inline-flex items-center gap-1 rounded-xl border border-plum/30 bg-white px-2.5 py-1.5 text-[11px] font-semibold text-plum-700 transition hover:border-plum hover:text-plum"
              >
                <RotateCcw className="h-3 w-3" />
                Reset to Default
              </button>
            ) : (
              <span className="font-mono text-[10.5px] text-plum-500">
                Saved automatically to this browser
              </span>
            )}
          </div>

          <button
            type="button"
            onClick={onClose}
            className="inline-flex items-center gap-1.5 rounded-xl border-[1.5px] border-plum/85 bg-lavender px-4 py-1.5 text-xs font-bold text-white shadow-[2px_2px_0_0_rgba(38,22,62,0.18)] transition hover:brightness-105"
          >
            <Check className="h-3.5 w-3.5" />
            Done
          </button>
        </div>
      </div>
    </div>
  );
}
