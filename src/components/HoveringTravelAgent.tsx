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
      <div className="pointer-events-none absolute right-4 top-16 z-[550] hidden flex-col items-end font-sans lg:flex">
        <button
          type="button"
          onClick={() => setOpen(true)}
          aria-label="Open Perla Assistant"
          className="pointer-events-auto group flex items-center gap-2.5 rounded-full border border-lilac-300 bg-white/95 py-2 pl-2.5 pr-4 shadow-soft-hover backdrop-blur-md transition hover:-translate-y-0.5 hover:border-lavender"
        >
          <span className="flex h-8 w-8 items-center justify-center rounded-full bg-iris-grad text-white shadow-soft-sm transition-transform group-hover:scale-105">
            <Sparkles className="h-4 w-4" />
          </span>
          <div className="text-left">
            <p className="text-xs font-semibold tracking-tight text-plum">
              Perla Assistant
            </p>
            <p className="text-[10px] font-medium text-plum-600">
              Smart paste &amp; trip help
            </p>
          </div>
        </button>
      </div>
    );
  }

  return (
    <div
      className="pointer-events-auto absolute bottom-16 right-4 top-16 z-[550] hidden w-[345px] max-w-[calc(100vw-2rem)] flex-col rounded-3xl border border-lilac-300 bg-white/96 font-sans shadow-soft-hover backdrop-blur-md sm:w-[372px] lg:flex"
      aria-label="Perla Assistant"
    >
      {/* Peeking Washi Tape Accent */}
      <span
        aria-hidden="true"
        className="perla-washi-lilac pointer-events-none absolute -top-2 left-1/2 z-10 h-4 w-16 -translate-x-1/2 -rotate-1"
      />
      {/* Classic Clean Assistant Header */}
      <div className="flex items-center justify-between rounded-t-3xl border-b border-dashed border-lilac-200 bg-lilac-100/80 px-4 py-3">
        <div className="flex items-center gap-2.5">
          <PerlaLogo size={28} />
          <div>
            <div className="flex items-center gap-1.5">
              <h3 className="text-sm font-semibold tracking-tight text-plum">
                Perla Assistant
              </h3>
              <span className="h-2 w-2 rounded-full bg-matcha-ink/70" />
            </div>
            <p className="text-[11px] text-plum-600">
              Paste links, set hotel, or ask anything
            </p>
          </div>
        </div>

        <button
          type="button"
          onClick={() => setOpen(false)}
          aria-label="Minimize Perla Assistant"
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
