"use client";

import React, { useMemo, useState } from "react";
import { ChevronLeft, ChevronRight } from "lucide-react";
import { DateMode } from "@/types/perla";
import { JournalSelect } from "./JournalSelect";

export interface DateRangeValue {
  dateMode: DateMode;
  startDate: string;
  endDate: string;
  flexibleDays: number;
  flexibleWindow: string;
}

const FLEXIBLE_WINDOW_OPTIONS = [
  { value: "Anytime", label: "Anytime", subtitle: "Open schedule", swatchColor: "#7251FF" },
  { value: "Spring 2026", label: "Spring 2026", subtitle: "Mar – May", swatchColor: "#EE66A2" },
  { value: "Summer 2026", label: "Summer 2026", subtitle: "Jun – Aug", swatchColor: "#FB8458" },
  { value: "Autumn 2026", label: "Autumn 2026", subtitle: "Sep – Nov", swatchColor: "#D99B1C" },
  { value: "Winter 2026", label: "Winter 2026", subtitle: "Dec – Feb", swatchColor: "#47B2EA" },
  { value: "Spring 2027", label: "Spring 2027", subtitle: "Mar – May", swatchColor: "#589E3E" },
  { value: "Summer 2027", label: "Summer 2027", subtitle: "Jun – Aug", swatchColor: "#37917D" },
];

const WEEKDAYS = ["Su", "Mo", "Tu", "We", "Th", "Fr", "Sa"];

function toIsoDate(year: number, monthIndex: number, day: number): string {
  return `${year}-${String(monthIndex + 1).padStart(2, "0")}-${String(day).padStart(2, "0")}`;
}

function parseIsoParts(iso?: string): { year: number; month: number } {
  if (iso && /^\d{4}-\d{2}-\d{2}$/.test(iso)) {
    const [y, m] = iso.split("-").map(Number);
    if (y >= 2020 && m >= 1 && m <= 12) {
      return { year: y, month: m - 1 };
    }
  }
  const now = new Date();
  return { year: now.getFullYear(), month: now.getMonth() };
}

function addDaysIso(startIso: string, deltaDays: number): string {
  const base =
    startIso && /^\d{4}-\d{2}-\d{2}$/.test(startIso)
      ? new Date(`${startIso}T12:00:00`)
      : new Date();
  if (Number.isNaN(base.getTime())) return startIso;
  base.setDate(base.getDate() + deltaDays);
  return base.toISOString().slice(0, 10);
}

interface DateRangePickerProps {
  value: DateRangeValue;
  onChange: (next: DateRangeValue) => void;
  onDone?: () => void;
}

/**
 * Interactive visual calendar range picker + Flexible Days selector.
 * Click a start day, then click an end day to highlight the full range cleanly.
 */
export function DateRangePicker({
  value,
  onChange,
  onDone,
}: DateRangePickerProps) {
  const initialMonth = parseIsoParts(value.startDate);
  const [viewYear, setViewYear] = useState(initialMonth.year);
  const [viewMonth, setViewMonth] = useState(initialMonth.month);
  const [selectingEnd, setSelectingEnd] = useState(false);

  const today = useMemo(() => {
    const now = new Date();
    const year = now.getFullYear();
    const month = now.getMonth();
    const day = now.getDate();
    return { year, month, day, iso: toIsoDate(year, month, day) };
  }, []);

  const isViewingTodayMonth =
    viewYear === today.year && viewMonth === today.month;

  const jumpToToday = () => {
    setViewYear(today.year);
    setViewMonth(today.month);
  };

  const monthLabel = useMemo(() => {
    const d = new Date(viewYear, viewMonth, 1);
    return d.toLocaleDateString("en-US", { month: "long", year: "numeric" });
  }, [viewYear, viewMonth]);

  const calendarCells = useMemo(() => {
    const firstWeekday = new Date(viewYear, viewMonth, 1).getDay();
    const daysInMonth = new Date(viewYear, viewMonth + 1, 0).getDate();
    const cells: Array<{ iso: string; day: number } | null> = [];
    for (let i = 0; i < firstWeekday; i++) cells.push(null);
    for (let day = 1; day <= daysInMonth; day++) {
      cells.push({ iso: toIsoDate(viewYear, viewMonth, day), day });
    }
    return cells;
  }, [viewYear, viewMonth]);

  const goPrevMonth = () => {
    if (viewMonth === 0) {
      setViewYear((y) => y - 1);
      setViewMonth(11);
    } else {
      setViewMonth((m) => m - 1);
    }
  };

  const goNextMonth = () => {
    if (viewMonth === 11) {
      setViewYear((y) => y + 1);
      setViewMonth(0);
    } else {
      setViewMonth((m) => m + 1);
    }
  };

  const handleDayClick = (iso: string) => {
    if (!selectingEnd || !value.startDate || iso < value.startDate) {
      onChange({
        ...value,
        dateMode: "exact",
        startDate: iso,
        endDate: iso,
      });
      setSelectingEnd(true);
    } else {
      onChange({
        ...value,
        dateMode: "exact",
        endDate: iso,
      });
      setSelectingEnd(false);
    }
  };

  const applyPresetRange = (deltaDays: number) => {
    const base =
      value.startDate || toIsoDate(viewYear, viewMonth, new Date().getDate());
    onChange({
      ...value,
      dateMode: "exact",
      startDate: base,
      endDate: addDaysIso(base, deltaDays),
    });
    setSelectingEnd(false);
  };

  return (
    <div className="rounded-2xl border-[1.5px] border-plum/65 bg-paper-cream p-3.5 shadow-[4px_4px_0_0_rgba(38,22,62,0.12)]">
      {/* Mode Toggle */}
      <div className="mb-3 grid grid-cols-2 gap-1 rounded-xl border-[1.5px] border-plum/25 bg-paper p-1">
        <button
          type="button"
          onClick={() => onChange({ ...value, dateMode: "exact" })}
          className={`rounded-lg py-1.5 text-xs font-semibold transition ${
            value.dateMode === "exact"
              ? "border border-plum/70 bg-lavender text-white shadow-[1.5px_1.5px_0_0_rgba(38,22,62,0.18)]"
              : "text-plum-600 hover:text-plum"
          }`}
        >
          Exact Dates
        </button>
        <button
          type="button"
          onClick={() => onChange({ ...value, dateMode: "flexible" })}
          className={`rounded-lg py-1.5 text-xs font-semibold transition ${
            value.dateMode === "flexible"
              ? "border border-plum/70 bg-lavender text-white shadow-[1.5px_1.5px_0_0_rgba(38,22,62,0.18)]"
              : "text-plum-600 hover:text-plum"
          }`}
        >
          Dates Flexible
        </button>
      </div>

      {value.dateMode === "exact" ? (
        <div className="space-y-3">
          {/* Direct Start & End Inputs (also sync calendar) */}
          <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
            <div className="min-w-0">
              <label className="mb-0.5 block text-[10px] font-semibold uppercase tracking-wider text-plum-600">
                Start
              </label>
              <input
                type="date"
                value={value.startDate}
                onChange={(e) => {
                  const nextStart = e.target.value;
                  const parts = parseIsoParts(nextStart);
                  setViewYear(parts.year);
                  setViewMonth(parts.month);
                  onChange({
                    ...value,
                    dateMode: "exact",
                    startDate: nextStart,
                    endDate:
                      value.endDate && nextStart > value.endDate
                        ? addDaysIso(nextStart, 3)
                        : value.endDate || nextStart,
                  });
                }}
                className="w-full rounded-xl border border-lilac-200 bg-white px-2.5 py-2 font-mono text-xs text-plum focus:border-lavender focus:outline-none sm:py-1.5 sm:text-[11px]"
              />
            </div>
            <div className="min-w-0">
              <label className="mb-0.5 block text-[10px] font-semibold uppercase tracking-wider text-plum-600">
                End
              </label>
              <input
                type="date"
                min={value.startDate || undefined}
                value={value.endDate}
                onChange={(e) => {
                  onChange({
                    ...value,
                    dateMode: "exact",
                    endDate: e.target.value,
                  });
                  setSelectingEnd(false);
                }}
                className="w-full rounded-xl border border-lilac-200 bg-white px-2.5 py-2 font-mono text-xs text-plum focus:border-lavender focus:outline-none sm:py-1.5 sm:text-[11px]"
              />
            </div>
          </div>

          {/* Interactive Mini Calendar Grid */}
          <div className="rounded-2xl border border-lilac-200 bg-white p-2.5">
            <div className="mb-2 flex items-center justify-between gap-2">
              <div className="flex flex-col pl-1">
                <span className="text-xs font-bold text-plum">{monthLabel}</span>
                {value.startDate && value.endDate && (
                  <span className="text-[10px] font-medium text-lavender-dark">
                    {Math.max(
                      1,
                      Math.round(
                        (new Date(`${value.endDate}T00:00:00`).getTime() -
                          new Date(`${value.startDate}T00:00:00`).getTime()) /
                          86400000
                      ) + 1
                    )}{" "}
                    days selected
                  </span>
                )}
              </div>

              <div className="flex items-center gap-1">
                <button
                  type="button"
                  onClick={jumpToToday}
                  title={`Jump to today (${today.iso})`}
                  className={`rounded-full border px-2.5 py-1 text-[10px] font-semibold transition sm:py-0.5 ${
                    isViewingTodayMonth
                      ? "border-lilac-200 bg-lilac-50 text-plum-600 hover:border-lavender hover:text-lavender-700"
                      : "border-lavender/40 bg-lilac-100 text-lavender-700 hover:border-lavender hover:bg-lavender hover:text-white"
                  }`}
                >
                  Today
                </button>
                <button
                  type="button"
                  onClick={goPrevMonth}
                  aria-label="Previous month"
                  className="rounded-lg p-1.5 text-plum-600 transition hover:bg-lilac-100 hover:text-plum sm:p-1"
                >
                  <ChevronLeft className="h-4 w-4" />
                </button>
                <button
                  type="button"
                  onClick={goNextMonth}
                  aria-label="Next month"
                  className="rounded-lg p-1.5 text-plum-600 transition hover:bg-lilac-100 hover:text-plum sm:p-1"
                >
                  <ChevronRight className="h-4 w-4" />
                </button>
              </div>
            </div>

            <div className="mb-1 grid grid-cols-7 text-center font-mono text-[10px] text-plum-400">
              {WEEKDAYS.map((w) => (
                <span key={w}>{w}</span>
              ))}
            </div>

            <div className="grid grid-cols-7 gap-y-1 sm:gap-y-0.5">
              {calendarCells.map((cell, idx) => {
                if (!cell) return <span key={`empty-${idx}`} />;
                const isStart = cell.iso === value.startDate;
                const isEnd = cell.iso === value.endDate;
                const isToday = cell.iso === today.iso;
                const inRange =
                  Boolean(value.startDate && value.endDate) &&
                  cell.iso > value.startDate &&
                  cell.iso < value.endDate;

                return (
                  <button
                    key={cell.iso}
                    type="button"
                    onClick={() => handleDayClick(cell.iso)}
                    title={isToday ? "Today" : undefined}
                    className={`relative mx-auto flex h-9 w-9 items-center justify-center rounded-full font-mono text-xs transition sm:h-7 sm:w-7 sm:text-[11px] ${
                      isStart || isEnd
                        ? "bg-lavender font-bold text-white shadow-soft-sm"
                        : inRange
                          ? "bg-lilac-200/85 font-semibold text-plum"
                          : isToday
                            ? "bg-lilac-50 font-bold text-lavender-700 ring-1 ring-lavender/70 hover:bg-lilac-100"
                            : "text-plum-700 hover:bg-lilac-100"
                    }`}
                  >
                    {cell.day}
                    {isToday && (
                      <span
                        aria-hidden="true"
                        className={`pointer-events-none absolute bottom-1 h-1 w-1 rounded-full sm:bottom-0.5 ${
                          isStart || isEnd ? "bg-white" : "bg-lavender"
                        }`}
                      />
                    )}
                  </button>
                );
              })}
            </div>

            <p className="mt-2 text-center text-[10px] text-plum-400">
              {selectingEnd
                ? "Now tap an end date to complete your range"
                : "Tap a start date, then tap an end date"}
            </p>
          </div>

          {/* Quick Range Presets */}
          <div className="flex flex-wrap items-center gap-1.5">
            <span className="text-[10px] font-semibold text-plum-600">
              Quick:
            </span>
            {[
              { label: "3d", delta: 2 },
              { label: "5d", delta: 4 },
              { label: "7d", delta: 6 },
              { label: "10d", delta: 9 },
            ].map((p) => (
              <button
                key={p.label}
                type="button"
                onClick={() => applyPresetRange(p.delta)}
                className="rounded-full border border-lilac-200 bg-white px-3 py-1 font-mono text-[11px] font-medium text-plum-700 transition hover:border-lavender hover:bg-lilac-100 sm:px-2.5 sm:py-0.5 sm:text-[10px]"
              >
                {p.label}
              </button>
            ))}
          </div>
        </div>
      ) : (
        <div className="space-y-3">
          <div>
            <label
              htmlFor="perla-flexible-days-input"
              className="mb-1.5 block text-[11px] font-semibold text-plum-700"
            >
              How many days do you plan to be there?
            </label>
            <div className="relative flex items-center">
              <input
                id="perla-flexible-days-input"
                type="number"
                min={1}
                max={30}
                inputMode="numeric"
                value={value.flexibleDays || ""}
                onChange={(e) => {
                  const raw = e.target.value;
                  if (raw === "") {
                    onChange({
                      ...value,
                      dateMode: "flexible",
                      flexibleDays: 0,
                    });
                    return;
                  }
                  const parsed = Math.max(1, Math.min(30, Math.floor(Number(raw))));
                  if (!Number.isNaN(parsed)) {
                    onChange({
                      ...value,
                      dateMode: "flexible",
                      flexibleDays: parsed,
                    });
                  }
                }}
                onBlur={() => {
                  if (!value.flexibleDays || value.flexibleDays < 1) {
                    onChange({
                      ...value,
                      dateMode: "flexible",
                      flexibleDays: 4,
                    });
                  }
                }}
                placeholder="e.g. 5"
                className="w-full rounded-xl border border-lilac-200 bg-white py-2 pl-3 pr-14 font-mono text-xs font-medium text-plum placeholder:text-plum-400 focus:border-lavender focus:outline-none focus:ring-2 focus:ring-lavender/15"
              />
              <span className="pointer-events-none absolute right-3 text-xs font-medium text-plum-500">
                {value.flexibleDays === 1 ? "day" : "days"}
              </span>
            </div>
          </div>

          <div>
            <label className="mb-1 block font-mono text-[10px] font-semibold uppercase tracking-[0.1em] text-plum-600">
              Approximate season or window (optional)
            </label>
            <JournalSelect
              ariaLabel="Approximate season or window"
              value={value.flexibleWindow}
              onChange={(nextWin) =>
                onChange({
                  ...value,
                  dateMode: "flexible",
                  flexibleWindow: nextWin,
                })
              }
              options={FLEXIBLE_WINDOW_OPTIONS}
            />
          </div>
        </div>
      )}

      {onDone && (
        <div className="mt-3 flex justify-end">
          <button
            type="button"
            onClick={() => {
              if (value.dateMode === "flexible" && (!value.flexibleDays || value.flexibleDays < 1)) {
                onChange({ ...value, flexibleDays: 4 });
              }
              onDone();
            }}
            className="rounded-xl border-[1.5px] border-plum/85 bg-plum px-4 py-1.5 text-[11px] font-bold text-white shadow-[2px_2px_0_0_rgba(38,22,62,0.18)] transition hover:bg-lavender"
          >
            Apply Dates
          </button>
        </div>
      )}
    </div>
  );
}
