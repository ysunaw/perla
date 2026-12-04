"use client";

import React, { useEffect, useRef, useState } from "react";
import {
  BedDouble,
  Check,
  Loader2,
  MapPin,
  Minimize2,
  Plus,
  Send,
  Sparkles,
} from "lucide-react";
import {
  AgentChatMessage,
  AgentSuggestedPearl,
  HotelStay,
  Pearl,
  ProjectBrief,
} from "@/types/perla";
import { PerlaLogo } from "./PerlaLogo";
import { Y2KSparkleSticker, Y2KStarSticker } from "./Y2KStickers";
import { askTravelAgentApi } from "@/lib/apiClient";
import { extractFirstUrl } from "@/lib/exportTrip";

interface HoveringTravelAgentProps {
  projectBrief: ProjectBrief;
  pearls: Pearl[];
  onAddPearl: (pearl: Omit<Pearl, "id" | "createdAt">) => Pearl;
  onSelectPearl: (pearl: Pearl) => void;
  onSetHotel: (hotel: HotelStay) => void;
  onAiModeDetected: (mode: "gemini" | "demo") => void;
}

const QUICK_PROMPTS = [
  "Spots near my hotel",
  "Staying at TRUNK Hotel Shibuya",
  "Add Fuglen Tokyo in Tomigaya",
  "Transit tips",
];

function renderBoldInline(text: string): React.ReactNode {
  const parts = text.split(/(\*\*[^*]+\*\*)/g);
  return parts.map((part, idx) => {
    if (part.startsWith("**") && part.endsWith("**")) {
      return (
        <strong key={idx} className="font-semibold text-plum">
          {part.slice(2, -2)}
        </strong>
      );
    }
    return <React.Fragment key={idx}>{part}</React.Fragment>;
  });
}

/**
 * Classic, clean Perla Assistant floating on the right side of the map.
 * Wired to POST /api/agent (with live URL resolution, hotel detection, & Gemini AI).
 */
export function HoveringTravelAgent({
  projectBrief,
  pearls,
  onAddPearl,
  onSelectPearl,
  onSetHotel,
  onAiModeDetected,
}: HoveringTravelAgentProps) {
  const [open, setOpen] = useState(false);
  const [input, setInput] = useState("");
  const [isThinking, setIsThinking] = useState(false);
  const [addedNames, setAddedNames] = useState<Set<string>>(new Set());
  const [messages, setMessages] = useState<AgentChatMessage[]>([
    {
      id: "welcome-assistant",
      role: "assistant",
      content: `Hi! I'm **Perla Assistant** for **${projectBrief.name}**. Paste any Google Maps or IG link to pin it onto the map, share your hotel name or link, or ask for nearby spots and transit advice.`,
      createdAt: new Date().toISOString(),
    },
  ]);

  const scrollRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    setMessages([
      {
        id: `welcome-${projectBrief.name}`,
        role: "assistant",
        content: `Hi! I'm **Perla Assistant** for **${projectBrief.name}**. Paste any Maps or IG link to pin it, set your hotel (e.g. "Staying at TRUNK Hotel Shibuya"), or ask for convenient spots nearby.`,
        createdAt: new Date().toISOString(),
      },
    ]);
    setAddedNames(new Set());
  }, [projectBrief.name]);

  useEffect(() => {
    if (open && scrollRef.current) {
      scrollRef.current.scrollTop = scrollRef.current.scrollHeight;
    }
  }, [messages, open, isThinking]);

  const handleAddSuggested = (spot: AgentSuggestedPearl) => {
    const created = onAddPearl({
      ...spot,
      sourceNote: "Added via Perla Assistant",
    });
    setAddedNames((prev) => new Set(prev).add(spot.name.toLowerCase()));
    onSelectPearl(created);
  };

  const sendMessage = async (textOverride?: string) => {
    const text = (textOverride ?? input).trim();
    if (!text || isThinking) return;

    const userMsg: AgentChatMessage = {
      id: `user-${Date.now()}`,
      role: "user",
      content: text,
      createdAt: new Date().toISOString(),
    };

    setMessages((prev) => [...prev, userMsg]);
    if (!textOverride) setInput("");
    setIsThinking(true);

    try {
      const historyPayload = messages.slice(-6).map((m) => ({
        role: m.role,
        content: m.content,
      }));

      const data = await askTravelAgentApi({
        message: text,
        history: historyPayload,
        pearls,
        projectBrief,
      });

      if (data.aiMode) {
        onAiModeDetected(data.aiMode);
      }

      const autoAddedNames: string[] = [];

      if (
        data.intent === "add_spots" &&
        Array.isArray(data.suggestedPearls) &&
        data.suggestedPearls.length > 0
      ) {
        for (const spot of data.suggestedPearls as AgentSuggestedPearl[]) {
          const created = onAddPearl({
            ...spot,
            sourceNote: "Smart-pasted via Perla Assistant",
            sourceUrl: extractFirstUrl(text),
          });
          autoAddedNames.push(spot.name);
          setAddedNames((prev) => new Set(prev).add(spot.name.toLowerCase()));
          onSelectPearl(created);
        }
      }

      if (data.intent === "set_hotel" && data.detectedHotel) {
        onSetHotel(data.detectedHotel);
      }

      const assistantMsg: AgentChatMessage = {
        id: `assistant-${Date.now()}`,
        role: "assistant",
        content: data.reply,
        suggestedPearls:
          data.intent === "add_spots" ? [] : data.suggestedPearls || [],
        autoAddedNames,
        detectedHotel: data.detectedHotel || null,
        createdAt: new Date().toISOString(),
      };

      setMessages((prev) => [...prev, assistantMsg]);
    } catch (err) {
      setMessages((prev) => [
        ...prev,
        {
          id: `err-${Date.now()}`,
          role: "assistant",
          content:
            err instanceof Error
              ? err.message
              : "Could not reach Perla Assistant right now.",
          createdAt: new Date().toISOString(),
        },
      ]);
    } finally {
      setIsThinking(false);
    }
  };

  if (!open) {
    return (
      <div className="pointer-events-none absolute right-6 top-0 z-[550] hidden flex-col items-center font-sans lg:flex">
        {/* Hanging Silk / Paper Journal Bookmark tucked into top edge of the map */}
        <button
          type="button"
          onClick={() => setOpen(true)}
          aria-label="Open Perla Assistant"
          className="pointer-events-auto group relative flex flex-col items-center transition-transform duration-200 hover:translate-y-1.5 focus:outline-none"
        >
          {/* Swallowtail Bookmark Ribbon Body */}
          <div className="perla-hanging-bookmark perla-y2k-gloss relative w-[124px] bg-iris-grad px-2.5 pb-6 pt-2.5 text-center text-white shadow-[0_12px_26px_-8px_rgba(38,22,62,0.34)]">
            {/* Inner stitched stationery border */}
            <div className="pointer-events-none absolute inset-x-1.5 bottom-4 top-1 rounded-b-sm border-x border-b border-dashed border-white/45" />

            {/* Glossy Y2K chrome eyelet hole + silk thread */}
            <div className="mx-auto mb-1.5 flex flex-col items-center">
              <span className="flex h-3.5 w-3.5 items-center justify-center rounded-full border-2 border-white/90 bg-plum/30 shadow-inner">
                <span className="h-1.5 w-1.5 rounded-full bg-paper-cream" />
              </span>
            </div>

            <div className="relative flex flex-col items-center">
              <span className="inline-flex items-center gap-1 rounded-full bg-white/20 px-2 py-0.5 font-mono text-[9px] font-semibold uppercase tracking-wider text-white backdrop-blur-xs">
                <Sparkles className="h-2.5 w-2.5" />
                Bookmark
              </span>
              <p className="mt-1.5 font-display text-[17px] leading-none tracking-tight text-white drop-shadow-[0_1px_1px_rgba(38,22,62,0.2)]">
                Perla Assistant
              </p>
              <p className="mt-1 text-[9.5px] font-medium text-white/90">
                Paste links &amp; ask
              </p>
            </div>
          </div>

          {/* Cute puffy Y2K star charm sticker perched on the bookmark edge */}
          <Y2KStarSticker
            size={24}
            className="absolute -left-2.5 top-8 -rotate-12 transition-transform duration-200 group-hover:rotate-6 group-hover:scale-110"
          />
          <Y2KSparkleSticker
            size={18}
            className="absolute -right-2 bottom-4 rotate-12 transition-transform duration-200 group-hover:scale-110"
          />
        </button>
      </div>
    );
  }

  return (
    <div
      className="pointer-events-auto absolute bottom-14 right-5 top-5 z-[550] hidden w-[348px] max-w-[calc(100vw-2rem)] flex-col rounded-3xl border border-lilac-300 bg-paper-cream/98 font-sans shadow-soft-hover backdrop-blur-md sm:w-[376px] lg:flex"
      aria-label="Perla Assistant"
    >
      {/* Peeking Ribbon Bookmark Tab + Washi Tape on top of opened journal slip */}
      <span
        aria-hidden="true"
        className="perla-washi-lilac pointer-events-none absolute -top-2 left-10 z-10 h-4 w-16 -rotate-2"
      />
      <span
        aria-hidden="true"
        className="perla-bookmark-ribbon pointer-events-none absolute -top-2.5 right-7 z-10 h-6 w-4 bg-iris-grad shadow-soft-sm"
      />
      <Y2KStarSticker
        size={22}
        className="absolute -left-2.5 -top-2.5 z-20 -rotate-12"
      />

      {/* Retro-Modern Journal Slip Header */}
      <div className="perla-y2k-gloss flex items-center justify-between rounded-t-3xl border-b border-dashed border-lilac-300/80 bg-pearl-mist/85 px-4 py-3">
        <div className="flex items-center gap-2.5">
          <PerlaLogo size={28} />
          <div>
            <div className="flex items-center gap-1.5">
              <h3 className="text-sm font-semibold tracking-tight text-plum">
                Perla Assistant
              </h3>
              <span className="rounded-full bg-white/80 px-1.5 py-0.2 font-mono text-[9px] font-semibold uppercase tracking-wider text-lavender-700">
                Bookmark
              </span>
            </div>
            <p className="text-[11px] text-plum-600">
              Paste links, set hotel, or ask anything
            </p>
          </div>
        </div>

        <button
          type="button"
          onClick={() => setOpen(false)}
          aria-label="Tuck bookmark back in"
          title="Tuck bookmark back in"
          className="flex h-7 w-7 items-center justify-center rounded-full bg-white text-plum shadow-soft-sm transition hover:bg-lilac-50"
        >
          <Minimize2 className="h-3.5 w-3.5" />
        </button>
      </div>

      {/* Chat Thread */}
      <div
        ref={scrollRef}
        className="perla-scroll perla-dotgrid flex-1 space-y-3 overflow-y-auto bg-paper-cream/70 px-3.5 py-3"
      >
        {messages.map((msg) => {
          const isUser = msg.role === "user";
          return (
            <div
              key={msg.id}
              className={`flex flex-col ${isUser ? "items-end" : "items-start"}`}
            >
              <div
                className={`max-w-[90%] break-words [overflow-wrap:anywhere] rounded-2xl px-3.5 py-2.5 text-xs leading-relaxed shadow-soft-sm ${
                  isUser
                    ? "rounded-br-md bg-lavender text-white"
                    : "rounded-bl-md border border-lilac-200 bg-white text-plum-800"
                }`}
              >
                {renderBoldInline(msg.content)}
              </div>

              {msg.autoAddedNames && msg.autoAddedNames.length > 0 && (
                <div className="mt-1.5 flex flex-wrap gap-1">
                  {msg.autoAddedNames.map((name) => (
                    <span
                      key={name}
                      className="inline-flex items-center gap-1 rounded-full bg-matcha-soft px-2.5 py-0.5 text-[10px] font-semibold text-matcha-ink"
                    >
                      <Check className="h-3 w-3" />
                      Pinned {name}
                    </span>
                  ))}
                </div>
              )}

              {msg.detectedHotel && (
                <div className="mt-1.5 inline-flex items-center gap-1.5 rounded-full bg-butter-soft px-2.5 py-1 text-[10px] font-semibold text-butter-ink">
                  <BedDouble className="h-3 w-3" />
                  Hotel Base: {msg.detectedHotel.name}
                </div>
              )}

              {msg.suggestedPearls && msg.suggestedPearls.length > 0 && (
                <div className="mt-2 flex w-full flex-col gap-2">
                  {msg.suggestedPearls.map((spot) => {
                    const alreadyAdded =
                      addedNames.has(spot.name.toLowerCase()) ||
                      pearls.some(
                        (p) => p.name.toLowerCase() === spot.name.toLowerCase()
                      );
                    return (
                      <div
                        key={spot.name}
                        className="rounded-2xl border border-lilac-200 bg-white p-2.5 shadow-soft-sm"
                      >
                        <div className="flex items-start justify-between gap-2">
                          <div className="min-w-0">
                            <p className="text-xs font-semibold text-plum">
                              {spot.name}
                            </p>
                            <p className="flex items-center gap-1 text-[10px] text-plum-600">
                              <MapPin className="h-2.5 w-2.5 text-lavender" />
                              {spot.neighborhood} · {spot.category}
                            </p>
                          </div>
                          <button
                            type="button"
                            disabled={alreadyAdded}
                            onClick={() => handleAddSuggested(spot)}
                            className={`inline-flex shrink-0 items-center gap-1 rounded-full px-2.5 py-1 text-[10px] font-semibold transition ${
                              alreadyAdded
                                ? "bg-matcha-soft text-matcha-ink"
                                : "bg-lavender text-white hover:bg-lavender-700"
                            }`}
                          >
                            {alreadyAdded ? (
                              <>
                                <Check className="h-2.5 w-2.5" />
                                Added
                              </>
                            ) : (
                              <>
                                <Plus className="h-2.5 w-2.5" />
                                Add
                              </>
                            )}
                          </button>
                        </div>
                        <p className="mt-1 line-clamp-2 text-[11px] leading-snug text-plum-700">
                          {spot.summary}
                        </p>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          );
        })}

        {isThinking && (
          <div className="flex items-center gap-2 rounded-2xl border border-lilac-200 bg-white px-3 py-2 text-xs text-plum-600">
            <Loader2 className="h-3.5 w-3.5 animate-spin text-lavender" />
            <span>Perla Assistant is thinking…</span>
          </div>
        )}
      </div>

      {/* Quick Prompt Chips */}
      <div className="flex gap-1.5 overflow-x-auto border-t border-lilac-100 bg-lilac-50/70 px-3 py-2">
        {QUICK_PROMPTS.map((qp) => (
          <button
            key={qp}
            type="button"
            onClick={() => sendMessage(qp)}
            disabled={isThinking}
            className="shrink-0 rounded-full border border-lilac-200 bg-white px-2.5 py-1 text-[10px] font-medium text-plum-700 transition hover:border-lavender hover:bg-lilac-100 disabled:opacity-50"
          >
            {qp}
          </button>
        ))}
      </div>

      {/* Smart Paste & Chat Composer */}
      <form
        onSubmit={(e) => {
          e.preventDefault();
          sendMessage();
        }}
        className="flex items-end gap-2 rounded-b-3xl border-t border-lilac-200 bg-white p-3"
      >
        <textarea
          rows={2}
          value={input}
          onChange={(e) => setInput(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === "Enter" && !e.shiftKey) {
              e.preventDefault();
              sendMessage();
            }
          }}
          placeholder="Smart-paste a Maps/IG link, set your hotel, or ask a question…"
          className="flex-1 resize-none rounded-2xl border border-lilac-200 bg-lilac-50/60 px-3 py-2 text-xs text-plum placeholder:text-plum-400 focus:border-lavender focus:bg-white focus:outline-none"
        />
        <button
          type="submit"
          disabled={!input.trim() || isThinking}
          aria-label="Send to Perla Assistant"
          className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-iris-grad text-white shadow-soft-sm transition hover:brightness-105 disabled:opacity-45"
        >
          <Send className="h-4 w-4" />
        </button>
      </form>
    </div>
  );
}
