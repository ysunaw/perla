"use client";

import React, { useEffect, useId, useMemo, useRef, useState } from "react";
import { Check, ChevronDown } from "lucide-react";

export interface JournalSelectOption {
  value: string;
  label: string;
  subtitle?: string;
  badge?: string;
  swatchColor?: string;
  icon?: React.ReactNode;
}

interface JournalSelectProps {
  value: string;
  onChange: (nextValue: string) => void;
  options: JournalSelectOption[];
  placeholder?: string;
  ariaLabel?: string;
  variant?: "field" | "pill" | "compact";
  align?: "left" | "right";
  menuMinWidthClass?: string;
  className?: string;
  triggerClassName?: string;
  prefixLabel?: string;
  handwrittenTrigger?: boolean;
  disabled?: boolean;
}

/**
 * Custom flat-2D stationery dropdown replacing native browser <select> controls.
 * Tactile cotton-paper popover, ink outlines, color swatches, keyboard navigation & click-outside dismiss.
 */
export function JournalSelect({
  value,
  onChange,
  options,
  placeholder = "Select…",
  ariaLabel,
  variant = "field",
  align = "left",
  menuMinWidthClass,
  className = "",
  triggerClassName = "",
  prefixLabel,
  handwrittenTrigger = false,
  disabled = false,
}: JournalSelectProps) {
  const [open, setOpen] = useState(false);
  const [openUpward, setOpenUpward] = useState(false);
  const [highlightedIdx, setHighlightedIdx] = useState<number>(-1);
  const containerRef = useRef<HTMLDivElement | null>(null);
  const listRef = useRef<HTMLDivElement | null>(null);
  const listboxId = useId();

  const selectedIndex = useMemo(
    () => options.findIndex((o) => o.value === value),
    [options, value]
  );
  const selectedOption = selectedIndex >= 0 ? options[selectedIndex] : null;

  // Determine menu direction when opening so it never clips near viewport bottom
  const toggleOpen = () => {
    if (disabled) return;
    if (!open && containerRef.current && typeof window !== "undefined") {
      const rect = containerRef.current.getBoundingClientRect();
      const spaceBelow = window.innerHeight - rect.bottom;
      const estimatedHeight = Math.min(260, options.length * 44 + 16);
      setOpenUpward(spaceBelow < estimatedHeight && rect.top > estimatedHeight);
      setHighlightedIdx(selectedIndex >= 0 ? selectedIndex : 0);
    }
    setOpen((prev) => !prev);
  };

  // Close on click outside or Escape
  useEffect(() => {
    if (!open) return;
    const handlePointerDown = (e: MouseEvent) => {
      if (
        containerRef.current &&
        !containerRef.current.contains(e.target as Node)
      ) {
        setOpen(false);
      }
    };
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        setOpen(false);
      }
    };
    document.addEventListener("mousedown", handlePointerDown);
    document.addEventListener("keydown", handleKey);
    return () => {
      document.removeEventListener("mousedown", handlePointerDown);
      document.removeEventListener("keydown", handleKey);
    };
  }, [open]);

  const handleKeyDown = (e: React.KeyboardEvent<HTMLButtonElement>) => {
    if (disabled) return;
    if (e.key === "ArrowDown") {
      e.preventDefault();
      if (!open) {
        toggleOpen();
      } else {
        setHighlightedIdx((idx) => (idx + 1) % Math.max(1, options.length));
      }
    } else if (e.key === "ArrowUp") {
      e.preventDefault();
      if (!open) {
        toggleOpen();
      } else {
        setHighlightedIdx((idx) =>
          idx <= 0 ? Math.max(0, options.length - 1) : idx - 1
        );
      }
    } else if (e.key === "Enter" || e.key === " ") {
      if (open && highlightedIdx >= 0 && options[highlightedIdx]) {
        e.preventDefault();
        onChange(options[highlightedIdx].value);
        setOpen(false);
      }
    }
  };

  const baseTrigger =
    variant === "pill"
      ? "rounded-xl border-[1.5px] border-plum/30 bg-paper-cream px-2.5 py-1.5 text-[11px] font-semibold text-plum shadow-[2px_2px_0_0_rgba(38,22,62,0.07)] hover:border-plum/70 hover:bg-white"
      : variant === "compact"
        ? "rounded-xl border-[1.5px] border-plum/25 bg-paper-cream px-2.5 py-1.5 text-xs font-medium text-plum shadow-[1.5px_1.5px_0_0_rgba(38,22,62,0.06)] hover:border-plum/60 hover:bg-white"
        : "rounded-xl border-[1.5px] border-plum/30 bg-paper-cream px-3 py-2 text-xs font-medium text-plum shadow-[2px_2px_0_0_rgba(38,22,62,0.06)] hover:border-plum/65 hover:bg-white";

  const alignClass = align === "right" ? "right-0" : "left-0";
  const widthClass = menuMinWidthClass || "min-w-full w-max max-w-[280px]";

  return (
    <div ref={containerRef} className={`relative ${className}`}>
      <button
        type="button"
        disabled={disabled}
        aria-label={ariaLabel}
        aria-haspopup="listbox"
        aria-expanded={open}
        aria-controls={open ? listboxId : undefined}
        onClick={toggleOpen}
        onKeyDown={handleKeyDown}
        className={`flex w-full items-center justify-between gap-2 text-left transition focus:border-plum focus:bg-white focus:outline-none disabled:cursor-not-allowed disabled:opacity-50 ${baseTrigger} ${
          open ? "border-plum bg-white" : ""
        } ${triggerClassName}`}
      >
        <span className="flex min-w-0 flex-1 items-center gap-1.5">
          {selectedOption?.icon ? (
            <span className="shrink-0">{selectedOption.icon}</span>
          ) : selectedOption?.swatchColor ? (
            <span
              aria-hidden="true"
              className="h-2.5 w-2.5 shrink-0 rounded-full border border-plum/45"
              style={{ backgroundColor: selectedOption.swatchColor }}
            />
          ) : null}
          {prefixLabel && (
            <span className="shrink-0 font-mono text-[10px] uppercase tracking-wider text-plum-600/80">
              {prefixLabel}
            </span>
          )}
          <span
            className={`truncate ${
              handwrittenTrigger
                ? "font-handwritten text-[calc(14px*var(--perla-hw-scale))] leading-[1.2] text-plum"
                : selectedOption
                  ? "text-plum"
                  : "text-plum-400"
            }`}
          >
            {selectedOption ? selectedOption.label : placeholder}
          </span>
        </span>
        <ChevronDown
          className={`h-3.5 w-3.5 shrink-0 text-plum-600 transition-transform duration-150 ${
            open ? "rotate-180 text-plum" : ""
          }`}
        />
      </button>

      {open && (
        <div
          id={listboxId}
          ref={listRef}
          role="listbox"
          aria-label={ariaLabel}
          className={`perla-scroll absolute z-[240] max-h-64 overflow-y-auto rounded-2xl border-[1.5px] border-plum/75 bg-paper-cream p-1.5 shadow-[4px_4px_0_0_rgba(38,22,62,0.14)] ${alignClass} ${widthClass} ${
            openUpward ? "bottom-[calc(100%+6px)]" : "top-[calc(100%+6px)]"
          }`}
        >
          {options.map((opt, idx) => {
            const isSelected = opt.value === value;
            const isHighlighted = idx === highlightedIdx;
            return (
              <button
                key={opt.value}
                type="button"
                role="option"
                aria-selected={isSelected}
                onMouseEnter={() => setHighlightedIdx(idx)}
                onClick={() => {
                  onChange(opt.value);
                  setOpen(false);
                }}
                className={`flex w-full items-center justify-between gap-2.5 rounded-xl px-2.5 py-2 text-left transition ${
                  isSelected
                    ? "bg-lilac-100/95 text-plum"
                    : isHighlighted
                      ? "bg-paper-warm text-plum"
                      : "text-plum-800 hover:bg-paper-warm"
                }`}
              >
                <div className="flex min-w-0 flex-1 items-center gap-2">
                  {opt.icon ? (
                    <span className="shrink-0">{opt.icon}</span>
                  ) : opt.swatchColor ? (
                    <span
                      aria-hidden="true"
                      className="h-3 w-3 shrink-0 rounded-full border border-plum/50 shadow-[1px_1px_0_0_rgba(38,22,62,0.12)]"
                      style={{ backgroundColor: opt.swatchColor }}
                    />
                  ) : null}
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-xs font-semibold leading-snug text-plum">
                      {opt.label}
                    </p>
                    {opt.subtitle && (
                      <p className="truncate font-mono text-[10px] text-plum-600/85">
                        {opt.subtitle}
                      </p>
                    )}
                  </div>
                </div>

                <div className="flex shrink-0 items-center gap-1.5">
                  {opt.badge && (
                    <span className="rounded-md border border-plum/20 bg-white/85 px-1.5 py-0.5 font-mono text-[9.5px] font-medium text-plum-700">
                      {opt.badge}
                    </span>
                  )}
                  {isSelected && (
                    <span className="flex h-4 w-4 items-center justify-center rounded-full bg-lavender text-white">
                      <Check className="h-2.5 w-2.5" />
                    </span>
                  )}
                </div>
              </button>
            );
          })}
        </div>
      )}
    </div>
  );
}
