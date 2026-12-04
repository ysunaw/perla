"use client";

import React, { useRef, useState } from "react";
import {
  Check,
  Cloud,
  Copy,
  Download,
  Globe,
  Link2,
  Upload,
  X,
} from "lucide-react";
import { TravelProject } from "@/types/perla";
import {
  buildWorkspaceBackup,
  encodeProjectForShare,
  isSupabaseConfigured,
  parseWorkspaceBackup,
} from "@/lib/workspaceShare";
import { CityStampIcon } from "./CityStampIcon";

interface WorkspaceSyncModalProps {
  open: boolean;
  projects: TravelProject[];
  activeProject?: TravelProject | null;
  onClose: () => void;
  onImportProjects: (incoming: TravelProject[]) => void;
}

export function WorkspaceSyncModal({
  open,
  projects,
  activeProject,
  onClose,
  onImportProjects,
}: WorkspaceSyncModalProps) {
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const [selectedShareId, setSelectedShareId] = useState<string>(
    activeProject?.id || projects[0]?.id || ""
  );
  const [copied, setCopied] = useState(false);
  const [importStatus, setImportStatus] = useState<string | null>(null);
  const [importError, setImportError] = useState<string | null>(null);

  if (!open) return null;

  const cloudReady = isSupabaseConfigured();
  const shareTarget =
    projects.find((p) => p.id === selectedShareId) ||
    activeProject ||
    projects[0] ||
    null;

  const handleCopyShareLink = async () => {
    if (!shareTarget || typeof window === "undefined") return;
    const token = encodeProjectForShare(shareTarget);
    const basePath = process.env.NEXT_PUBLIC_BASE_PATH || "";
    const url = `${window.location.origin}${basePath}/import#trip=${token}`;
    try {
      await navigator.clipboard.writeText(url);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 2600);
    } catch {
      window.prompt("Copy your shareable trip link:", url);
    }
  };

  const handleDownloadBackup = () => {
    const payload = buildWorkspaceBackup(projects);
    const blob = new Blob([JSON.stringify(payload, null, 2)], {
      type: "application/json",
    });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `perla-travel-workspace-${new Date().toISOString().slice(0, 10)}.perla.json`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const handleFileImport = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setImportError(null);
    setImportStatus(null);
    try {
      const text = await file.text();
      const parsed = parseWorkspaceBackup(text);
      if (!parsed) {
        setImportError("That file doesn't look like a valid .perla.json backup.");
        return;
      }
      onImportProjects(parsed);
      setImportStatus(`Imported ${parsed.length} travel folder${parsed.length === 1 ? "" : "s"}!`);
    } catch {
      setImportError("Could not read that backup file.");
    } finally {
      if (fileInputRef.current) fileInputRef.current.value = "";
    }
  };

  return (
    <div
      className="fixed inset-0 z-[1000] flex items-center justify-center bg-plum/30 p-4 backdrop-blur-sm"
      role="dialog"
      aria-modal="true"
      aria-label="Online Workspace & Share"
    >
      <div className="relative max-h-[90vh] w-full max-w-lg overflow-y-auto rounded-3xl border border-lilac-200 bg-paper-cream shadow-soft-hover">
        {/* Header */}
        <div className="flex items-center justify-between border-b border-lilac-200 bg-pearl-mist px-6 py-4">
          <div className="flex items-center gap-3">
            <span className="flex h-10 w-10 items-center justify-center rounded-2xl bg-white/90 text-lavender shadow-soft-sm">
              <Cloud className="h-5 w-5" />
            </span>
            <div>
              <span className="font-mono text-[10px] font-medium uppercase tracking-wider text-plum-600">
                {cloudReady ? "Cloud Synced · Supabase" : "Local Journal · Ready for Web"}
              </span>
              <h2 className="font-display text-xl font-semibold text-plum">
                Online Workspace &amp; Share
              </h2>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label="Close modal"
            className="flex h-8 w-8 items-center justify-center rounded-full bg-white/85 text-plum transition hover:bg-white"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="space-y-5 p-6">
          {/* 1. Share a Travel Plan Link */}
          {shareTarget && (
            <div className="rounded-2xl border border-lilac-200 bg-white p-4 shadow-soft-sm">
              <div className="mb-2 flex items-center gap-1.5 text-xs font-bold text-plum">
                <Link2 className="h-3.5 w-3.5 text-lavender" />
                Share a Travel Folder Link
              </div>
              <p className="font-hand text-sm text-plum-600">
                Send a snapshot link of any trip so friends (or your phone!) can open and import it in one click.
              </p>

              <div className="mt-3 flex flex-col gap-2 sm:flex-row">
                <div className="flex flex-1 items-center gap-2 rounded-xl border border-lilac-200 bg-lilac-50/70 px-2.5 py-1.5">
                  <CityStampIcon
                    stamp={shareTarget.emoji}
                    destination={shareTarget.destination}
                    name={shareTarget.name}
                    size={22}
                  />
                  <select
                    aria-label="Choose trip to share"
                    value={shareTarget.id}
                    onChange={(e) => setSelectedShareId(e.target.value)}
                    className="w-full bg-transparent text-xs font-semibold text-plum focus:outline-none"
                  >
                    {projects.map((p) => (
                      <option key={p.id} value={p.id}>
                        {p.name} ({p.pearls.length} pearls)
                      </option>
                    ))}
                  </select>
                </div>

                <button
                  type="button"
                  onClick={handleCopyShareLink}
                  className="inline-flex shrink-0 items-center justify-center gap-1.5 rounded-full bg-iris-grad px-4 py-2 text-xs font-bold text-white shadow-soft-sm transition hover:brightness-105"
                >
                  {copied ? (
                    <>
                      <Check className="h-3.5 w-3.5" />
                      Copied Link!
                    </>
                  ) : (
                    <>
                      <Copy className="h-3.5 w-3.5" />
                      Copy Share Link
                    </>
                  )}
                </button>
              </div>
            </div>
          )}

          {/* 2. Export / Import for Instant Online Migration */}
          <div className="rounded-2xl border border-lilac-200 bg-white p-4 shadow-soft-sm">
            <div className="mb-1.5 flex items-center gap-1.5 text-xs font-bold text-plum">
              <Globe className="h-3.5 w-3.5 text-rose-accent" />
              Move Your Journal to an Online URL
            </div>
            <p className="text-xs leading-relaxed text-plum-600">
              Export all <strong className="text-plum">{projects.length} Travel Folders</strong> from localhost and import them straight into your live deployed PERLA workspace.
            </p>

            <div className="mt-3 flex flex-wrap gap-2">
              <button
                type="button"
                onClick={handleDownloadBackup}
                className="inline-flex items-center gap-1.5 rounded-full border border-lilac-300 bg-lilac-100 px-3.5 py-2 text-xs font-bold text-plum transition hover:border-lavender hover:bg-lilac-200"
              >
                <Download className="h-3.5 w-3.5 text-lavender" />
                Export .perla.json
              </button>

              <button
                type="button"
                onClick={() => fileInputRef.current?.click()}
                className="inline-flex items-center gap-1.5 rounded-full border border-lilac-200 bg-white px-3.5 py-2 text-xs font-bold text-plum-700 transition hover:border-lavender hover:bg-lilac-50"
              >
                <Upload className="h-3.5 w-3.5 text-rose-accent" />
                Import Backup
              </button>
              <input
                ref={fileInputRef}
                type="file"
                accept=".json,.perla.json,application/json"
                onChange={handleFileImport}
                className="hidden"
              />
            </div>

            {importStatus && (
              <p className="mt-2.5 rounded-xl bg-matcha-soft/80 px-3 py-1.5 text-xs font-semibold text-matcha-ink">
                {importStatus}
              </p>
            )}
            {importError && (
              <p className="mt-2.5 rounded-xl bg-rose-soft/80 px-3 py-1.5 text-xs font-semibold text-rose-ink">
                {importError}
              </p>
            )}
          </div>

          {/* 3. Quick 3-Step Cloud Deployment Guide */}
          <div className="rounded-2xl border border-dashed border-lilac-300 bg-paper-warm p-4">
            <p className="font-display text-sm font-semibold text-plum">
              Go Live Online in 3 Steps
            </p>
            <ol className="mt-2 space-y-1.5 text-xs text-plum-700">
              <li>
                <span className="font-mono font-bold text-lavender">1.</span>{" "}
                Push <code className="rounded bg-white px-1 py-0.5 font-mono text-[10px]">PERLA/</code> to GitHub &amp; import on{" "}
                <strong className="text-plum">Vercel</strong> or{" "}
                <strong className="text-plum">Netlify</strong>.
              </li>
              <li>
                <span className="font-mono font-bold text-lavender">2.</span>{" "}
                Add <code className="rounded bg-white px-1 py-0.5 font-mono text-[10px]">GEMINI_API_KEY</code> in your hosting env vars.
              </li>
              <li>
                <span className="font-mono font-bold text-lavender">3.</span>{" "}
                For automatic multi-device sync, run{" "}
                <code className="rounded bg-white px-1 py-0.5 font-mono text-[10px]">supabase/schema.sql</code>{" "}
                in Supabase &amp; add its URL + anon key (see <code className="rounded bg-white px-1 py-0.5 font-mono text-[10px]">DEPLOY.md</code>).
              </li>
            </ol>
          </div>
        </div>
      </div>
    </div>
  );
}
