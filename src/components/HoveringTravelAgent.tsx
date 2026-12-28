"use client";

import React, { useEffect, useRef, useState } from "react";
import {
  BedDouble,
  Check,
  Loader2,
  MapPin,
  Minimize2,
  Plus,
  RotateCcw,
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
  projectId: string;
  projectBrief: ProjectBrief;
  pearls: Pearl[];
  savedMessages?: AgentChatMessage[];
  onMessagesChange?: (messages: AgentChatMessage[]) => void;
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

function createWelcomeMessage(projectName: string): AgentChatMessage {
  return {
    id: `welcome-${projectName}`,
    role: "assistant",
    content: `Hi! I'm **perla assistant** for **${projectName}**. Paste any Google Maps or IG link to pin it, share your hotel name or link, or ask for nearby spots and transit advice.`,
    createdAt: new Date().toISOString(),
  };
}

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
 * Slim vertical silk-ribbon perla assistant tucked into the top-right edge of the map.
 * Wired to POST /api/agent (live URL resolution, hotel detection, & Gemini AI) with
 * persistent per-trip conversation history.
 */
export function HoveringTravelAgent({
  projectId,
  projectBrief,
  pearls,
  savedMessages,
  onMessagesChange,
  onAddPearl,
  onSelectPearl,
  onSetHotel,
  onAiModeDetected,
}: HoveringTravelAgentProps) {
  const [open, setOpen] = useState(false);
  const [input, setInput] = useState("");
  const [isThinking, setIsThinking] = useState(false);
  const [addedNames, setAddedNames] = useState<Set<string>>(new Set());
  const [messages, setMessages] = useState<AgentChatMessage[]>(() =>
    savedMessages && savedMessages.length > 0
      ? savedMessages
      : [createWelcomeMessage(projectBrief.name)]
  );

  const scrollRef = useRef<HTMLDivElement | null>(null);
  const lastProjectIdRef = useRef<string>(projectId);

  useEffect(() => {
    if (lastProjectIdRef.current !== projectId) {
      lastProjectIdRef.current = projectId;
      setMessages(
        savedMessages && savedMessages.length > 0
          ? savedMessages
          : [createWelcomeMessage(projectBrief.name)]
      );
      setAddedNames(new Set());
    }
  }, [projectId, projectBrief.name, savedMessages]);

  useEffect(() => {
    if (open && scrollRef.current) {
      scrollRef.current.scrollTop = scrollRef.current.scrollHeight;
    }
  }, [messages, open, isThinking]);

  const commitMessages = (next: AgentChatMessage[]) => {
    setMessages(next);
    onMessagesChange?.(next);
  };

  const handleClearChat = () => {
    const fresh = [createWelcomeMessage(projectBrief.name)];
    commitMessages(fresh);
    setAddedNames(new Set());
  };

  const handleAddSuggested = (spot: AgentSuggestedPearl) => {
    const created = onAddPearl({
      ...spot,
      sourceNote: "Added via perla assistant",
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

    const withUser = [...messages, userMsg];
    commitMessages(withUser);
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
            sourceNote: "Smart-pasted via perla assistant",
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

      commitMessages([...withUser, assistantMsg]);
    } catch (err) {
      commitMessages([
        ...withUser,
        {
          id: `err-${Date.now()}`,
          role: "assistant",
          content:
            err instanceof Error
              ? err.message
              : "Could not reach perla assistant right now.",
          createdAt: new Date().toISOString(),
        },
      ]);
    } finally {
      setIsThinking(false);
    }
  };

  if (!open) {
    return (
      <div className="pointer-events-none absolute right-3.5 top-0 z-[550] flex flex-col items-center font-sans lg:right-5">
        <button
          type="button"
          onClick={() => setOpen(true)}
          aria-label="Open perla assistant"
          title="perla assistant"
          className="pointer-events-auto group relative flex flex-col items-center transition-transform duration-200 hover:translate-y-1 focus:outline-none"
        >
          {/* Slim vertical swallowtail ribbon */}
          <div className="perla-hanging-bookmark relative flex w-[34px] flex-col items-center gap-2 bg-iris-grad pb-5 pt-2.5 text-white shadow-[0_10px_22px_-8px_rgba(38,22,62,0.38)] transition-shadow duration-200 group-hover:shadow-[0_14px_26px_-6px_rgba(38,22,62,0.45)]">
            {/* Subtle vertical stitched stationery seam */}
            <div className="pointer-events-none absolute inset-x-[3px] bottom-3.5 top-0 border-x border-dashed border-white/35" />

            {/* Delicate top eyelet dot */}
            <span
              aria-hidden="true"
              className="h-2 w-2 shrink-0 rounded-full border border-white/85 bg-paper-cream/95 shadow-inner"
            />

            {/* Tiny sparkle */}
            <Sparkles className="h-3 w-3 shrink-0 text-white/95 transition-transform duration-200 group-hover:scale-110" />

            {/* Straight-to-the-point vertical label */}
            <span className="select-none whitespace-nowrap text-[11px] font-semibold tracking-[0.05em] text-white [writing-mode:vertical-rl]">
              perla assistant
            </span>
          </div>
        </button>
      </div>
    );
  }

  return (
    <div
      className="pointer-events-auto absolute bottom-3 left-3 right-3 top-3 z-[550] flex flex-col rounded-3xl border border-lilac-300 bg-paper-cream/98 font-sans shadow-soft-hover backdrop-blur-md sm:left-auto sm:w-[364px] lg:bottom-12 lg:right-5 lg:top-5"
      aria-label="perla assistant"
    >
      {/* Subtle peeking ribbon tab + washi strip */}
      <span
        aria-hidden="true"
        className="perla-washi-lilac pointer-events-none absolute -top-2 left-8 z-10 h-3.5 w-14 -rotate-2"
      />
      <span
        aria-hidden="true"
        className="perla-bookmark-ribbon pointer-events-none absolute -top-2 right-6 z-10 h-4 w-3 bg-iris-grad shadow-soft-sm"
      />

      {/* Clean Header */}
      <div className="flex items-center justify-between rounded-t-3xl border-b border-dashed border-lilac-300/80 bg-pearl-mist/85 px-4 py-2.5">
        <div className="flex items-center gap-2.5">
          <PerlaLogo size={26} />
          <div>
            <h3 className="text-sm font-semibold tracking-tight text-plum">
              perla assistant
            </h3>
            <p className="text-[11px] text-plum-600">
              Paste links, set hotel, or ask anything
            </p>
          </div>
        </div>

        <div className="flex items-center gap-1.5">
          {messages.length > 1 && (
            <button
              type="button"
              onClick={handleClearChat}
              aria-label="Clear chat"
              title="Clear chat"
              className="flex h-7 w-7 items-center justify-center rounded-full bg-white/85 text-plum-600 shadow-soft-sm transition hover:bg-white hover:text-plum"
            >
              <RotateCcw className="h-3.5 w-3.5" />
            </button>
          )}
          <button
            type="button"
            onClick={() => setOpen(false)}
            aria-label="Minimize perla assistant"
            title="Minimize"
            className="flex h-7 w-7 items-center justify-center rounded-full bg-white text-plum shadow-soft-sm transition hover:bg-lilac-50"
          >
            <Minimize2 className="h-3.5 w-3.5" />
          </button>
        </div>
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
            <span>perla assistant is thinking…</span>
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
          aria-label="Send to perla assistant"
          className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-iris-grad text-white shadow-soft-sm transition hover:brightness-105 disabled:opacity-45"
        >
          <Send className="h-4 w-4" />
        </button>
      </form>
    </div>
  );
}
