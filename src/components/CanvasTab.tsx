"use client";

import React, { useEffect, useMemo, useRef, useState } from "react";
import {
  Car,
  Check,
  CheckSquare,
  CopyPlus,
  CreditCard,
  Footprints,
  Grid,
  NotebookPen,
  Plus,
  Sparkles,
  Square,
  StickyNote,
  Ticket,
  TrainFront,
  Trash2,
} from "lucide-react";
import {
  CanvasPaperStyle,
  CanvasStickyNote,
  Pearl,
  ProjectBrief,
  ProjectCanvas,
  StickyNoteColor,
  TravelMode,
} from "@/types/perla";
import { getDestinationTransitProfile } from "@/lib/transitGuide";

interface CanvasTabProps {
  projectBrief: ProjectBrief;
  pearls?: Pearl[];
  canvas: ProjectCanvas | null | undefined;
  onChangeCanvas: (next: ProjectCanvas) => void;
}

const PAPER_STYLES: { id: CanvasPaperStyle; label: string }[] = [
  { id: "lined", label: "Lined" },
  { id: "grid", label: "Grid" },
  { id: "blank", label: "Blank" },
];

const STICKY_COLORS: Record<
  StickyNoteColor,
  { bg: string; border: string; text: string; dot: string; label: string }
> = {
  butter: {
    bg: "bg-[#FFF6CC]",
    border: "border-[#F0DC8A]",
    text: "text-[#5C410A]",
    dot: "bg-[#F4D058]",
    label: "Butter",
  },
  rose: {
    bg: "bg-[#FFE4F0]",
    border: "border-[#F6BBD6]",
    text: "text-[#6E1A41]",
    dot: "bg-[#F06EA6]",
    label: "Rose",
  },
  lilac: {
    bg: "bg-[#F3ECFF]",
    border: "border-[#D6C2FA]",
    text: "text-[#3B245C]",
    dot: "bg-[#8D6EFF]",
    label: "Lilac",
  },
  matcha: {
    bg: "bg-[#E9F8D5]",
    border: "border-[#C2E699]",
    text: "text-[#234717]",
    dot: "bg-[#8FD464]",
    label: "Matcha",
  },
  sky: {
    bg: "bg-[#E0F3FF]",
    border: "border-[#B3DEFB]",
    text: "text-[#114262]",
    dot: "bg-[#47B2EA]",
    label: "Sky",
  },
};

const QUICK_BLOCKS = [
  {
    label: "+ Flights",
    snippet:
      "\n✈️ Flights & Transfers\n- Outbound: \n- Return: \n- Airport transit: \n",
  },
  {
    label: "+ Packing",
    snippet:
      "\n🧳 Packing Checklist\n- [ ] Passport & IC / transit card\n- [ ] Comfortable walking shoes\n- [ ] Portable charger & adapter\n",
  },
  {
    label: "+ Bookings",
    snippet:
      "\n🎟️ Reservations & Codes\n- Dinner: \n- Museum / tickets: \n",
  },
  {
    label: "+ Shopping",
    snippet: "\n🛍️ Shopping & Souvenir List\n- \n",
  },
];

function createDefaultCanvas(): ProjectCanvas {
  return {
    content: "",
    paperStyle: "lined",
    stickyNotes: [],
    transitNote: null,
    updatedAt: new Date().toISOString(),
  };
}

export function CanvasTab({
  projectBrief,
  pearls = [],
  canvas,
  onChangeCanvas,
}: CanvasTabProps) {
  const activeCanvas = canvas || createDefaultCanvas();
  const [draftText, setDraftText] = useState(activeCanvas.content);
  const [transitMemoDraft, setTransitMemoDraft] = useState(
    activeCanvas.transitNote?.customNote || ""
  );
  const [newNoteText, setNewNoteText] = useState("");
  const [newNoteColor, setNewNoteColor] = useState<StickyNoteColor>("butter");
  const [justSaved, setJustSaved] = useState(false);
  const textareaRef = useRef<HTMLTextAreaElement | null>(null);
  const saveTimerRef = useRef<number | null>(null);
  const transitTimerRef = useRef<number | null>(null);

  const transitProfile = useMemo(
    () => getDestinationTransitProfile(projectBrief.destination, pearls),
    [projectBrief.destination, pearls]
  );

  const selectedTransitMode: TravelMode =
    activeCanvas.transitNote?.preferredMode || transitProfile.recommendedMode;

  // Sync drafts when switching projects or receiving collaborative updates
  useEffect(() => {
    setDraftText(canvas?.content ?? "");
    setTransitMemoDraft(canvas?.transitNote?.customNote ?? "");
  }, [projectBrief.name, canvas?.content, canvas?.transitNote?.customNote]);

  const commitCanvas = (patch: Partial<ProjectCanvas>) => {
    const next: ProjectCanvas = {
      content: patch.content ?? draftText,
      paperStyle: patch.paperStyle ?? activeCanvas.paperStyle,
      stickyNotes: patch.stickyNotes ?? activeCanvas.stickyNotes,
      transitNote:
        patch.transitNote !== undefined
          ? patch.transitNote
          : activeCanvas.transitNote,
      updatedAt: new Date().toISOString(),
    };
    onChangeCanvas(next);
    setJustSaved(true);
    window.setTimeout(() => setJustSaved(false), 1600);
  };

  const handleTextChange = (nextText: string) => {
    setDraftText(nextText);
    if (saveTimerRef.current) {
      window.clearTimeout(saveTimerRef.current);
    }
    saveTimerRef.current = window.setTimeout(() => {
      commitCanvas({ content: nextText });
    }, 350);
  };

  const handleTransitMemoChange = (nextMemo: string) => {
    setTransitMemoDraft(nextMemo);
    if (transitTimerRef.current) {
      window.clearTimeout(transitTimerRef.current);
    }
    transitTimerRef.current = window.setTimeout(() => {
      commitCanvas({
        transitNote: {
          ...activeCanvas.transitNote,
          preferredMode: selectedTransitMode,
          customNote: nextMemo,
        },
      });
    }, 350);
  };

  const handleTransitModeSelect = (mode: TravelMode) => {
    commitCanvas({
      transitNote: {
        ...activeCanvas.transitNote,
        preferredMode: mode,
        customNote: transitMemoDraft,
      },
    });
  };

  const handleInsertSnippet = (snippet: string) => {
    const prefix =
      draftText.trim().length === 0
        ? snippet.trimStart()
        : `${draftText.trimEnd()}\n${snippet}`;
    setDraftText(prefix);
    commitCanvas({ content: prefix });
    window.setTimeout(() => {
      if (textareaRef.current) {
        textareaRef.current.focus();
        textareaRef.current.selectionStart = prefix.length;
        textareaRef.current.selectionEnd = prefix.length;
      }
    }, 20);
  };

  const handleCopyTransitToNotebook = () => {
    const snippet = [
      `🎫 Getting Around ${projectBrief.destination} (${transitProfile.modeLabel})`,
      `- Transit Pass: ${transitProfile.passCardName}`,
      `- System: ${transitProfile.transitSystemName}`,
      ...transitProfile.tips.map((t) => `- ${t}`),
      ...(transitMemoDraft.trim()
        ? [`- My note: ${transitMemoDraft.trim()}`]
        : []),
      "",
    ].join("\n");
    handleInsertSnippet(snippet);
  };

  const handleAddSticky = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = newNoteText.trim();
    if (!trimmed) return;
    const note: CanvasStickyNote = {
      id: `sticky-${Date.now().toString(36)}-${Math.random()
        .toString(36)
        .slice(2, 5)}`,
      text: trimmed,
      color: newNoteColor,
      done: false,
      createdAt: new Date().toISOString(),
    };
    commitCanvas({ stickyNotes: [note, ...activeCanvas.stickyNotes] });
    setNewNoteText("");
  };

  const handleToggleSticky = (id: string) => {
    const next = activeCanvas.stickyNotes.map((n) =>
      n.id === id ? { ...n, done: !n.done } : n
    );
    commitCanvas({ stickyNotes: next });
  };

  const handleDeleteSticky = (id: string) => {
    const next = activeCanvas.stickyNotes.filter((n) => n.id !== id);
    commitCanvas({ stickyNotes: next });
  };

  const paperClass =
    activeCanvas.paperStyle === "lined"
      ? "perla-paper-lined"
      : activeCanvas.paperStyle === "grid"
        ? "perla-paper-grid"
        : "perla-paper-blank";

  const wordCount = draftText.trim()
    ? draftText.trim().split(/\s+/).length
    : 0;

  return (
    <div className="flex flex-col gap-4 pb-6">
      {/* Notebook Header Controls */}
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div>
          <h2 className="flex items-center gap-1.5 font-display text-2xl font-normal leading-tight text-plum">
            <NotebookPen className="h-4 w-4 text-lavender" />
            <span>Trip Canvas</span>
          </h2>
          <p className="text-[11px] text-plum-600">
            Freeform notebook, transit pass stub &amp; sticky scraps.
          </p>
        </div>

        {/* Paper Ruling Switcher */}
        <div
          role="group"
          aria-label="Notebook paper style"
          className="inline-flex items-center gap-0.5 rounded-full border border-lilac-200 bg-white p-0.5 shadow-soft-sm"
        >
          {PAPER_STYLES.map((style) => {
            const active = activeCanvas.paperStyle === style.id;
            return (
              <button
                key={style.id}
                type="button"
                onClick={() => commitCanvas({ paperStyle: style.id })}
                className={`rounded-full px-2.5 py-1 text-[10px] font-semibold transition ${
                  active
                    ? "bg-plum text-white shadow-soft-sm"
                    : "text-plum-600 hover:text-plum"
                }`}
              >
                {style.label}
              </button>
            );
          })}
        </div>
      </div>

      {/* Cute Perforated Vintage Transit Pass Stub (Suggested Transportation Journaling Card) */}
      <section
        aria-label="Suggested Transportation Pass"
        className="perla-transit-ticket relative overflow-hidden rounded-3xl border border-lilac-200/90"
      >
        {/* Decorative Washi Tape holding the ticket stub */}
        <span
          aria-hidden="true"
          className="perla-washi-butter pointer-events-none absolute -top-2 right-12 z-10 h-4 w-16 rotate-2 rounded-sm"
        />

        {/* Scalloped half-circle ticket punch notches on left & right */}
        <span aria-hidden="true" className="perla-ticket-notch-l" />
        <span aria-hidden="true" className="perla-ticket-notch-r" />

        {/* Upper Ticket Header */}
        <div className="relative px-4 pt-3.5 pb-3">
          <div className="flex items-start justify-between gap-2">
            <div>
              <div className="flex items-center gap-1.5">
                <span className="inline-flex items-center gap-1 rounded-full bg-plum px-2 py-0.5 font-mono text-[9.5px] font-bold uppercase tracking-wider text-white">
                  <Ticket className="h-2.5 w-2.5 text-butter-accent" />
                  {transitProfile.cityCode} · TRANSIT PASS
                </span>
                <span className="inline-flex items-center gap-0.5 rounded-full bg-matcha-soft px-2 py-0.5 text-[10px] font-semibold text-matcha-ink">
                  <Sparkles className="h-2.5 w-2.5" />
                  Suggested
                </span>
              </div>
              <h3 className="mt-1.5 font-display text-[20px] font-normal leading-tight text-plum">
                Getting Around {projectBrief.destination.split(",")[0]}
              </h3>
            </div>

            {/* Tilted Circular Ink Postmark Stamp */}
            <div
              aria-hidden="true"
              className="perla-postmark flex h-12 w-12 shrink-0 -rotate-6 flex-col items-center justify-center rounded-full bg-white/80 text-center"
            >
              <span className="font-mono text-[7.5px] font-bold uppercase tracking-tight text-lavender-700">
                BEST MODE
              </span>
              <span className="font-display text-[11px] font-semibold leading-none text-plum">
                {transitProfile.recommendedMode === "subway"
                  ? "Metro"
                  : transitProfile.recommendedMode === "drive"
                    ? "Drive"
                    : "Walk"}
              </span>
            </div>
          </div>

          <p className="mt-1.5 text-[11.5px] leading-relaxed text-plum-700">
            {transitProfile.vibeHeadline}
          </p>

          {/* Compact Pass Card & Mode Selector Row */}
          <div className="mt-2.5 flex flex-wrap items-center justify-between gap-2">
            <div className="inline-flex items-center gap-1.5 rounded-xl border border-lilac-200/80 bg-white/90 px-2.5 py-1 text-[10.5px] font-semibold text-plum shadow-soft-sm">
              <CreditCard className="h-3.5 w-3.5 text-lavender" />
              <span>{transitProfile.passCardName}</span>
            </div>

            {/* Mode Preference Toggle on the Ticket */}
            <div className="inline-flex items-center gap-0.5 rounded-full border border-lilac-200 bg-white/85 p-0.5">
              {(
                [
                  { id: "walk", label: "Walk", Icon: Footprints },
                  { id: "subway", label: "Subway", Icon: TrainFront },
                  { id: "drive", label: "Drive", Icon: Car },
                ] as const
              ).map(({ id, label, Icon }) => {
                const active = selectedTransitMode === id;
                return (
                  <button
                    key={id}
                    type="button"
                    onClick={() => handleTransitModeSelect(id)}
                    className={`inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-[10px] font-semibold transition ${
                      active
                        ? "bg-lavender text-white"
                        : "text-plum-600 hover:bg-lilac-100"
                    }`}
                  >
                    <Icon className="h-2.5 w-2.5" />
                    <span>{label}</span>
                  </button>
                );
              })}
            </div>
          </div>
        </div>

        {/* Perforated Dashed Ticket Tear Line */}
        <div className="mx-3 border-t-2 border-dashed border-lilac-300/80" />

        {/* Lower Ticket Stub: Station Clusters + Local Tips + Personal Jot Field */}
        <div className="space-y-2.5 px-4 pt-3 pb-3.5">
          {transitProfile.corridors.length > 0 && (
            <div className="flex flex-wrap gap-1.5">
              {transitProfile.corridors.slice(0, 3).map((corridor) => (
                <span
                  key={corridor.name}
                  className="inline-flex items-center gap-1.5 rounded-full border border-lilac-200/80 bg-white/90 px-2.5 py-0.5 text-[10px] font-medium text-plum-700"
                >
                  <span
                    className="h-2 w-2 rounded-full"
                    style={{ backgroundColor: corridor.lineColor }}
                  />
                  <strong className="font-semibold text-plum">
                    {corridor.line}:
                  </strong>{" "}
                  {corridor.stations.slice(0, 3).join(" ↔ ")}
                </span>
              ))}
            </div>
          )}

          <ul className="space-y-1 text-[11px] leading-snug text-plum-700">
            {transitProfile.tips.map((tip, i) => (
              <li key={i} className="flex items-start gap-1.5">
                <span className="mt-1 h-1.5 w-1.5 shrink-0 rounded-full bg-lavender" />
                <span>{tip}</span>
              </li>
            ))}
          </ul>

          {/* Handwritten Personal Transit Note Strip on the Stub */}
          <div className="rounded-2xl border border-lilac-200/80 bg-white/85 px-3 py-2">
            <label
              htmlFor="canvas-transit-memo"
              className="mb-0.5 block font-mono text-[9.5px] font-semibold uppercase tracking-wider text-plum-500"
            >
              My Ticket Memo (Pass #, Exit, Parking or Airport Train)
            </label>
            <input
              id="canvas-transit-memo"
              type="text"
              value={transitMemoDraft}
              onChange={(e) => handleTransitMemoChange(e.target.value)}
              onBlur={() =>
                commitCanvas({
                  transitNote: {
                    ...activeCanvas.transitNote,
                    preferredMode: selectedTransitMode,
                    customNote: transitMemoDraft,
                  },
                })
              }
              placeholder={`e.g. Load ${transitProfile.passCardName.split(" ")[0]} at airport, hotel is Exit B2…`}
              className="w-full bg-transparent text-xs text-plum placeholder:italic placeholder:text-plum-400 focus:outline-none"
            />
          </div>

          {/* Ticket Footer: Faux Serial Barcode + Copy to Notebook */}
          <div className="flex flex-wrap items-center justify-between gap-2 pt-0.5">
            <div className="flex items-center gap-1.5">
              <div
                aria-hidden="true"
                className="flex h-3.5 items-stretch gap-[1.5px] opacity-45"
              >
                {[2, 1, 3, 1, 2, 1, 1, 3, 2, 1, 2, 1].map((w, idx) => (
                  <span
                    key={idx}
                    className="bg-plum"
                    style={{ width: `${w}px` }}
                  />
                ))}
              </div>
              <span className="font-mono text-[9px] tracking-widest text-plum-500">
                PERLA-{transitProfile.cityCode}-01
              </span>
            </div>

            <button
              type="button"
              onClick={handleCopyTransitToNotebook}
              className="inline-flex shrink-0 items-center gap-1 rounded-full border border-lilac-200 bg-white px-3 py-1.5 text-[10px] font-semibold text-plum-700 shadow-soft-sm transition hover:border-lavender hover:bg-lilac-50 hover:text-lavender-700 sm:px-2.5 sm:py-1"
            >
              <CopyPlus className="h-3 w-3 text-lavender" />
              Copy to Notebook
            </button>
          </div>
        </div>
      </section>

      {/* Quick Starter Insert Chips */}
      <div className="flex flex-wrap items-center gap-1.5">
        <span className="text-[10px] font-semibold uppercase tracking-wider text-plum-400">
          Insert:
        </span>
        {QUICK_BLOCKS.map((block) => (
          <button
            key={block.label}
            type="button"
            onClick={() => handleInsertSnippet(block.snippet)}
            className="rounded-full border border-lilac-200 bg-white px-3 py-1.5 text-[11px] font-medium text-plum-700 shadow-soft-sm transition hover:border-lavender hover:bg-lilac-50 hover:text-plum sm:px-2.5 sm:py-1"
          >
            {block.label}
          </button>
        ))}
      </div>

      {/* Tactile Real Notebook Paper Sheet */}
      <div className="perla-notebook-sheet relative overflow-hidden rounded-3xl border border-[#E5DAC8]">
        {/* Decorative Translucent Washi Tape */}
        <span
          aria-hidden="true"
          className="perla-washi-lilac pointer-events-none absolute -top-2 left-8 z-10 h-4 w-20 -rotate-2 rounded-sm"
        />
        <span
          aria-hidden="true"
          className="perla-washi-matcha pointer-events-none absolute -top-2 right-10 z-10 h-4 w-16 rotate-2 rounded-sm"
        />

        {/* Subtle Paper Grain Overlay */}
        <div
          aria-hidden="true"
          className="perla-notebook-grain pointer-events-none absolute inset-0 z-[1]"
        />

        {/* Notebook Page Top Margin / Date Stamp */}
        <div className="relative z-[2] flex items-center justify-between gap-2 border-b border-[#EAE0D0] bg-[#FAF6EC]/90 px-4 py-2.5">
          <div className="flex min-w-0 items-center gap-2">
            {/* Subtle three-ring binder punch dots */}
            <div className="flex shrink-0 items-center gap-1" aria-hidden="true">
              <span className="h-2 w-2 rounded-full border border-[#D8CBB8] bg-paper shadow-inner" />
              <span className="h-2 w-2 rounded-full border border-[#D8CBB8] bg-paper shadow-inner" />
            </div>
            <span className="truncate font-display text-lg font-normal italic text-plum">
              {projectBrief.name}
            </span>
          </div>
          <div className="flex shrink-0 items-center gap-2 font-mono text-[10px] text-plum-500">
            <span>
              {wordCount} {wordCount === 1 ? "word" : "words"}
            </span>
            {justSaved && (
              <span className="inline-flex items-center gap-0.5 rounded-full bg-matcha-soft px-2 py-0.5 font-sans text-[10px] font-semibold text-matcha-ink">
                <Check className="h-2.5 w-2.5" />
                Saved
              </span>
            )}
          </div>
        </div>

        {/* Ruled / Grid / Blank Writing Sheet */}
        <div className={`relative z-[2] ${paperClass}`}>
          <textarea
            ref={textareaRef}
            aria-label="Trip notebook canvas"
            value={draftText}
            onChange={(e) => handleTextChange(e.target.value)}
            onBlur={() => commitCanvas({ content: draftText })}
            rows={10}
            placeholder={`Write anything you need for ${projectBrief.destination} — flight times, outfit notes, reservation reminders, café wishlists, or journal thoughts…`}
            className={`min-h-[280px] w-full resize-y bg-transparent py-2 text-[13.5px] leading-[28px] text-plum-900 placeholder:italic placeholder:text-plum-400/80 focus:outline-none sm:min-h-[336px] ${
              activeCanvas.paperStyle === "lined"
                ? "pl-[46px] pr-4 sm:pr-5"
                : "px-4 sm:px-5"
            }`}
          />
        </div>
      </div>

      {/* Pinned Pastel Sticky Scraps Section */}
      <div className="rounded-3xl border border-lilac-200 bg-white/95 p-4 shadow-soft-sm">
        <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-1.5">
            <StickyNote className="h-3.5 w-3.5 text-lavender" />
            <h3 className="text-xs font-bold text-plum">Quick Sticky Notes</h3>
            <span className="rounded-full bg-lilac-100 px-2 py-0.5 font-mono text-[10px] text-plum-700">
              {activeCanvas.stickyNotes.length}
            </span>
          </div>

          {/* Sticky Tint Picker */}
          <div className="flex items-center gap-1.5 sm:gap-1">
            {(Object.keys(STICKY_COLORS) as StickyNoteColor[]).map((color) => (
              <button
                key={color}
                type="button"
                onClick={() => setNewNoteColor(color)}
                aria-label={`${STICKY_COLORS[color].label} sticky note`}
                title={STICKY_COLORS[color].label}
                className={`h-6 w-6 rounded-full sm:h-4 sm:w-4 ${STICKY_COLORS[color].dot} transition ${
                  newNoteColor === color
                    ? "scale-110 ring-2 ring-plum ring-offset-1"
                    : "opacity-70 hover:opacity-100"
                }`}
              />
            ))}
          </div>
        </div>

        <form onSubmit={handleAddSticky} className="flex gap-2">
          <input
            type="text"
            value={newNoteText}
            onChange={(e) => setNewNoteText(e.target.value)}
            placeholder="Pin a quick reminder (e.g. Pick up Suica card)"
            className="min-w-0 flex-1 rounded-xl border border-lilac-200 bg-lilac-50/60 px-3 py-2 text-xs text-plum placeholder:text-plum-400 focus:border-lavender focus:bg-white focus:outline-none"
          />
          <button
            type="submit"
            disabled={!newNoteText.trim()}
            className="inline-flex shrink-0 items-center gap-1 rounded-xl bg-plum px-3.5 py-2 text-xs font-semibold text-white transition hover:bg-lavender disabled:opacity-45"
          >
            <Plus className="h-3.5 w-3.5" />
            Pin
          </button>
        </form>

        {activeCanvas.stickyNotes.length > 0 && (
          <div className="mt-3 grid grid-cols-1 gap-2 sm:grid-cols-2">
            {activeCanvas.stickyNotes.map((note, idx) => {
              const style = STICKY_COLORS[note.color] || STICKY_COLORS.butter;
              const tilt =
                idx % 2 === 0 ? "-rotate-[0.6deg]" : "rotate-[0.6deg]";
              return (
                <div
                  key={note.id}
                  className={`group flex items-start justify-between gap-2 rounded-2xl border p-3 shadow-soft-sm transition hover:rotate-0 ${style.bg} ${style.border} ${style.text} ${tilt}`}
                >
                  <button
                    type="button"
                    onClick={() => handleToggleSticky(note.id)}
                    className="flex min-w-0 flex-1 items-start gap-2 text-left"
                  >
                    {note.done ? (
                      <CheckSquare className="mt-0.5 h-4 w-4 shrink-0 opacity-75 sm:h-3.5 sm:w-3.5" />
                    ) : (
                      <Square className="mt-0.5 h-4 w-4 shrink-0 opacity-60 sm:h-3.5 sm:w-3.5" />
                    )}
                    <span
                      className={`text-xs leading-snug ${
                        note.done ? "line-through opacity-60" : "font-medium"
                      }`}
                    >
                      {note.text}
                    </span>
                  </button>

                  <button
                    type="button"
                    onClick={() => handleDeleteSticky(note.id)}
                    aria-label="Delete sticky note"
                    className="rounded-lg p-1.5 opacity-100 transition hover:bg-white/60 sm:p-1 sm:opacity-55 sm:group-hover:opacity-100"
                  >
                    <Trash2 className="h-3.5 w-3.5 sm:h-3 sm:w-3" />
                  </button>
                </div>
              );
            })}
          </div>
        )}
      </div>

      {/* Subtle Paper Info */}
      <div className="flex items-center justify-center gap-1.5 text-[10px] text-plum-400">
        <Grid className="h-3 w-3" />
        <span>Notes &amp; transit pass auto-save &amp; export with PDF</span>
      </div>
    </div>
  );
}
