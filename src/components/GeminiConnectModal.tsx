"use client";

import React, { useEffect, useState } from "react";
import {
  CheckCircle2,
  ExternalLink,
  KeyRound,
  Loader2,
  Sparkles,
  Unplug,
  X,
} from "lucide-react";

interface GeminiConnectModalProps {
  open: boolean;
  onClose: () => void;
  onStatusChange?: (configured: boolean) => void;
}

const API_BASE = (process.env.NEXT_PUBLIC_API_BASE_URL || "").replace(/\/$/, "");

export function GeminiConnectModal({
  open,
  onClose,
  onStatusChange,
}: GeminiConnectModalProps) {
  const [loadingStatus, setLoadingStatus] = useState(true);
  const [configured, setConfigured] = useState(false);
  const [model, setModel] = useState("gemini-4-hydrogen");
  const [maskedKey, setMaskedKey] = useState<string | null>(null);
  const [staticMode, setStaticMode] = useState(false);

  const [apiKeyInput, setApiKeyInput] = useState("");
  const [verifying, setVerifying] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [successMsg, setSuccessMsg] = useState<string | null>(null);

  useEffect(() => {
    if (!open) return;
    let active = true;
    setLoadingStatus(true);
    setError(null);
    setSuccessMsg(null);
    fetch(`${API_BASE}/api/gemini/connect`)
      .then(async (res) => {
        const ct = res.headers.get("content-type") || "";
        if (!res.ok || !ct.includes("application/json")) {
          if (active) setStaticMode(true);
          return;
        }
        const data = (await res.json()) as {
          configured: boolean;
          model: string;
          maskedKey: string | null;
        };
        if (!active) return;
        setStaticMode(false);
        setConfigured(data.configured);
        setModel(data.model || "gemini-4-hydrogen");
        setMaskedKey(data.maskedKey);
        onStatusChange?.(data.configured);
      })
      .catch(() => {
        if (active) setStaticMode(true);
      })
      .finally(() => {
        if (active) setLoadingStatus(false);
      });
    return () => {
      active = false;
    };
  }, [open, onStatusChange]);

  if (!open) return null;

  const handleConnect = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!apiKeyInput.trim() || verifying) return;
    setVerifying(true);
    setError(null);
    setSuccessMsg(null);
    try {
      const res = await fetch(`${API_BASE}/api/gemini/connect`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ apiKey: apiKeyInput.trim() }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || "Could not verify your Gemini API key.");
        return;
      }
      setConfigured(true);
      setModel(data.model || "gemini-4-hydrogen");
      setMaskedKey(data.maskedKey || null);
      setApiKeyInput("");
      setSuccessMsg(
        data.savedToEnvLocal === false
          ? `Connected live to ${data.model || "gemini-4-hydrogen"}! Since this host uses a read-only filesystem, also add GEMINI_API_KEY in your host's Environment Variables (e.g. Vercel → Settings → Environment Variables) so it persists across restarts.`
          : `Connected live to ${data.model || "gemini-4-hydrogen"}! All AI features (Spot Extraction, Itinerary, Along Your Way, Timely Events & perla assistant) are now powered by Google Gemini.`
      );
      onStatusChange?.(true);
    } catch {
      setError("Network error reaching the backend server.");
    } finally {
      setVerifying(false);
    }
  };

  const handleDisconnect = async () => {
    setVerifying(true);
    setError(null);
    setSuccessMsg(null);
    try {
      await fetch(`${API_BASE}/api/gemini/connect`, { method: "DELETE" });
      setConfigured(false);
      setMaskedKey(null);
      setSuccessMsg("Disconnected — switched back to built-in offline engine.");
      onStatusChange?.(false);
    } finally {
      setVerifying(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-[1100] flex items-end justify-center bg-plum/35 p-0 backdrop-blur-sm sm:items-center sm:p-4"
      role="dialog"
      aria-modal="true"
      aria-label="Connect Google Gemini API"
    >
      <div className="relative flex max-h-[92dvh] w-full max-w-md flex-col overflow-hidden rounded-t-3xl border border-b-0 border-lilac-200 bg-white shadow-soft-hover sm:max-h-[90vh] sm:rounded-3xl sm:border-b">
        {/* Mobile grab handle */}
        <div className="flex justify-center bg-pearl-mist/70 pt-2 sm:hidden">
          <span className="h-1 w-10 rounded-full bg-lilac-300/80" />
        </div>

        {/* Header */}
        <div className="flex shrink-0 items-center justify-between border-b border-lilac-200 bg-pearl-mist/70 px-5 py-3.5 sm:px-6 sm:py-4">
          <div className="flex items-center gap-3">
            <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-2xl bg-iris-grad text-white shadow-soft-sm">
              <Sparkles className="h-5 w-5" />
            </span>
            <div>
              <p className="font-mono text-[10px] font-medium uppercase tracking-wider text-plum-600">
                Google Gemini API
              </p>
              <h2 className="font-display text-xl font-normal leading-tight text-plum sm:text-2xl">
                Connect Live AI
              </h2>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label="Close Gemini settings"
            className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-white/90 text-plum transition hover:bg-white sm:h-8 sm:w-8"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="perla-scroll flex-1 space-y-4 overflow-y-auto px-5 py-5 pb-[max(1.5rem,env(safe-area-inset-bottom))] sm:p-6">
          {loadingStatus ? (
            <div className="flex items-center justify-center gap-2 py-8 text-xs text-plum-600">
              <Loader2 className="h-4 w-4 animate-spin text-lavender" />
              Checking Gemini connection…
            </div>
          ) : staticMode ? (
            <div className="space-y-3 rounded-2xl border border-lilac-200 bg-paper-cream p-4 text-xs leading-relaxed text-plum-700">
              <p className="font-semibold text-plum">
                Static hosting detected (no server backend here)
              </p>
              <p>
                To keep your Google Gemini API key completely private on the
                server, live <code className="rounded bg-white px-1 font-mono">gemini-4-hydrogen</code>{" "}
                calls run through your Next.js backend (locally on{" "}
                <code className="rounded bg-white px-1 font-mono">localhost:3000</code>{" "}
                or deployed on Vercel with{" "}
                <code className="rounded bg-white px-1 font-mono">GEMINI_API_KEY</code>).
              </p>
            </div>
          ) : (
            <>
              {/* Live Connection Status Card */}
              <div
                className={`rounded-2xl border p-4 ${
                  configured
                    ? "border-matcha-ink/20 bg-matcha-soft/45"
                    : "border-lilac-200 bg-paper-cream"
                }`}
              >
                <div className="flex items-center justify-between gap-2">
                  <div className="flex items-center gap-2">
                    <span
                      className={`h-2.5 w-2.5 rounded-full ${
                        configured ? "bg-matcha-ink" : "bg-plum-400"
                      }`}
                    />
                    <span className="text-xs font-bold text-plum">
                      {configured
                        ? "Connected to Google Gemini"
                        : "Demo Mode (No API Key Yet)"}
                    </span>
                  </div>
                  <span className="rounded-full bg-white px-2.5 py-0.5 font-mono text-[10px] font-medium text-plum-700 shadow-soft-sm">
                    {model}
                  </span>
                </div>

                {configured && maskedKey && (
                  <div className="mt-2.5 flex items-center justify-between gap-2">
                    <span className="font-mono text-[11px] text-plum-700">
                      Key: {maskedKey}
                    </span>
                    <button
                      type="button"
                      disabled={verifying}
                      onClick={handleDisconnect}
                      className="inline-flex items-center gap-1 rounded-full border border-lilac-300 bg-white px-2.5 py-1 text-[10px] font-semibold text-plum transition hover:border-rose-accent hover:text-rose-ink"
                    >
                      <Unplug className="h-3 w-3" />
                      Disconnect
                    </button>
                  </div>
                )}

                <p className="mt-2 text-[11px] leading-relaxed text-plum-600">
                  Powered by the modern <strong>Gemini Interactions API</strong>{" "}
                  with live Google Search &amp; URL Context grounding for real
                  spots, hotels, itineraries, timely exhibitions, and Perla
                  Assistant.
                </p>
              </div>

              {/* Paste API Key Form */}
              <form onSubmit={handleConnect} className="space-y-3">
                <div>
                  <div className="mb-1 flex items-center justify-between">
                    <label
                      htmlFor="gemini-api-key-input"
                      className="flex items-center gap-1.5 text-xs font-semibold text-plum-700"
                    >
                      <KeyRound className="h-3.5 w-3.5 text-lavender" />
                      {configured ? "Replace Gemini API Key" : "Google AI Studio API Key"}
                    </label>
                    <a
                      href="https://aistudio.google.com/apikey"
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-1 text-[11px] font-semibold text-lavender hover:underline"
                    >
                      Get free key
                      <ExternalLink className="h-2.5 w-2.5" />
                    </a>
                  </div>
                  <input
                    id="gemini-api-key-input"
                    type="password"
                    value={apiKeyInput}
                    onChange={(e) => {
                      setApiKeyInput(e.target.value);
                      setError(null);
                    }}
                    placeholder="AIzaSy..."
                    className="w-full rounded-2xl border border-lilac-200 bg-lilac-50/60 px-3.5 py-2.5 font-mono text-xs text-plum placeholder:text-plum-400 focus:border-lavender focus:bg-white focus:outline-none focus:ring-2 focus:ring-lavender/15"
                  />
                  <p className="mt-1 text-[10px] text-plum-500">
                    Saved locally in gitignored <code className="font-mono">.env.local</code>{" "}
                    — never committed to GitHub or exposed to browsers.
                  </p>
                </div>

                {error && (
                  <div className="rounded-2xl border border-rose-accent/30 bg-rose-soft/60 px-3 py-2 text-xs font-medium text-rose-ink">
                    {error}
                  </div>
                )}

                {successMsg && (
                  <div className="flex items-start gap-2 rounded-2xl border border-matcha-ink/20 bg-matcha-soft/60 px-3 py-2 text-xs font-medium text-matcha-ink">
                    <CheckCircle2 className="mt-0.5 h-3.5 w-3.5 shrink-0" />
                    <span>{successMsg}</span>
                  </div>
                )}

                <button
                  type="submit"
                  disabled={!apiKeyInput.trim() || verifying}
                  className="flex w-full items-center justify-center gap-2 rounded-full bg-iris-grad px-5 py-2.5 text-xs font-semibold text-white shadow-soft-sm transition hover:brightness-105 disabled:opacity-50"
                >
                  {verifying ? (
                    <>
                      <Loader2 className="h-3.5 w-3.5 animate-spin" />
                      Verifying with {model}…
                    </>
                  ) : (
                    <>
                      <Sparkles className="h-3.5 w-3.5" />
                      Verify &amp; Connect Gemini API
                    </>
                  )}
                </button>
              </form>
            </>
          )}
        </div>
      </div>
    </div>
  );
}
