"use client";

import React, { useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import {
  Check,
  Copy,
  Download,
  ExternalLink,
  FileText,
  KeyRound,
  Link2,
  Loader2,
  Map,
  Printer,
  Share2,
  Sparkles,
  Upload,
  UserPlus,
  Users,
  X,
} from "lucide-react";
import { generateShareId, TravelProject } from "@/types/perla";
import {
  buildGoogleMyMapsKml,
  buildTripMarkdown,
  openPrintablePdfJournal,
} from "@/lib/exportTrip";
import {
  buildWorkspaceBackup,
  parseWorkspaceBackup,
} from "@/lib/workspaceShare";
import {
  joinCollaborativeFolder,
  publishCollaborativeFolder,
} from "@/lib/collabClient";
import { useAuth } from "@/hooks/useAuth";
import { CityStampIcon } from "./CityStampIcon";

export type TripTransferTab = "share" | "export";

interface ExportTripModalProps {
  open: boolean;
  project: TravelProject | null;
  projects?: TravelProject[];
  initialTab?: TripTransferTab;
  onClose: () => void;
  onSaveGoogleMapUrl?: (url: string) => void;
  onImportProjects?: (incoming: TravelProject[]) => void;
  onProjectUpdated?: (updated: TravelProject) => void;
}

export function ExportTripModal({
  open,
  project,
  projects = [],
  initialTab = "share",
  onClose,
  onSaveGoogleMapUrl,
  onImportProjects,
  onProjectUpdated,
}: ExportTripModalProps) {
  const router = useRouter();
  const { user } = useAuth();
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  const [tab, setTab] = useState<TripTransferTab>(initialTab);

  // Export state
  const [copiedMd, setCopiedMd] = useState(false);
  const [kmlDownloaded, setKmlDownloaded] = useState(false);
  const [pdfNotice, setPdfNotice] = useState<string | null>(null);
  const [savedMapDraft, setSavedMapDraft] = useState("");
  const [savedMapToast, setSavedMapToast] = useState(false);

  // Share & Import state
  const [copiedId, setCopiedId] = useState(false);
  const [copiedLink, setCopiedLink] = useState(false);
  const [togglingCollab, setTogglingCollab] = useState(false);
  const [joinCode, setJoinCode] = useState("");
  const [joining, setJoining] = useState(false);
  const [joinError, setJoinError] = useState<string | null>(null);
  const [statusMessage, setStatusMessage] = useState<string | null>(null);
  const [importError, setImportError] = useState<string | null>(null);

  useEffect(() => {
    if (!open) return;
    setTab(project ? initialTab : "share");
    setSavedMapDraft(project?.googleMapUrl || "");
    setPdfNotice(null);
    setKmlDownloaded(false);
    setSavedMapToast(false);
    setJoinError(null);
    setStatusMessage(null);
    setImportError(null);
  }, [open, project, initialTab]);

  if (!open) return null;

  const activeProjectsList =
    projects.length > 0 ? projects : project ? [project] : [];

  const slug = (project?.name || "perla-trip")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "") || "perla-trip";

  const effectiveShareId = project?.shareId || "";
  const isCollabEnabled = Boolean(project?.collaborationEnabled);
  const collaborators = project?.collaborators || [];

  // ---------- Share & Import Handlers ----------

  const ensurePublished = async (enable: boolean) => {
    if (!project || togglingCollab) return null;
    setTogglingCollab(true);
    setStatusMessage(null);
    try {
      const withId: TravelProject = {
        ...project,
        shareId: project.shareId || generateShareId(),
      };
      const published = await publishCollaborativeFolder({
        project: withId,
        collaborationEnabled: enable,
        actor: user,
      });
      onProjectUpdated?.(published);
      setStatusMessage(
        enable
          ? `Collaboration enabled — share Trip ID ${published.shareId} so others can edit together!`
          : "Collaboration paused. Only you can edit this trip for now."
      );
      return published;
    } finally {
      setTogglingCollab(false);
    }
  };

  const handleToggleCollab = async () => {
    await ensurePublished(!isCollabEnabled);
  };

  const handleCopyTripId = async () => {
    let target: TravelProject | null = project;
    if (!target) return;
    if (!target.shareId || !target.collaborationEnabled) {
      target = await ensurePublished(true);
    }
    if (!target?.shareId) return;
    try {
      await navigator.clipboard.writeText(target.shareId);
      setCopiedId(true);
      window.setTimeout(() => setCopiedId(false), 2400);
    } catch {
      window.prompt("Copy this unique Trip ID:", target.shareId);
    }
  };

  const handleCopyInviteLink = async () => {
    if (typeof window === "undefined") return;
    let target: TravelProject | null = project;
    if (!target) return;
    if (!target.shareId || !target.collaborationEnabled) {
      target = await ensurePublished(true);
    }
    if (!target?.shareId) return;
    const basePath = process.env.NEXT_PUBLIC_BASE_PATH || "";
    const url = `${window.location.origin}${basePath}/travel?share=${encodeURIComponent(
      target.shareId
    )}`;
    try {
      await navigator.clipboard.writeText(url);
      setCopiedLink(true);
      window.setTimeout(() => setCopiedLink(false), 2400);
    } catch {
      window.prompt("Copy your invite link:", url);
    }
  };

  const handleJoinByCode = async (e: React.FormEvent) => {
    e.preventDefault();
    const cleaned = joinCode.trim().toUpperCase();
    if (!cleaned || joining) return;
    setJoining(true);
    setJoinError(null);
    setStatusMessage(null);
    try {
      const joined = await joinCollaborativeFolder({
        code: cleaned,
        actor: user,
      });
      onProjectUpdated?.(joined);
      setJoinCode("");
      onClose();
      router.push(
        `/travel?id=${encodeURIComponent(joined.id)}&share=${encodeURIComponent(
          joined.shareId || cleaned
        )}`
      );
    } catch (err) {
      setJoinError(
        err instanceof Error ? err.message : "Could not join that Trip ID."
      );
    } finally {
      setJoining(false);
    }
  };

  const handleDownloadBackup = () => {
    const payload = buildWorkspaceBackup(
      project ? [project] : activeProjectsList
    );
    const blob = new Blob([JSON.stringify(payload, null, 2)], {
      type: "application/json",
    });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `${slug}-${new Date().toISOString().slice(0, 10)}.perla.json`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const handleFileImport = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setImportError(null);
    setStatusMessage(null);
    try {
      const text = await file.text();
      const parsed = parseWorkspaceBackup(text);
      if (!parsed) {
        setImportError(
          "That file doesn't look like a valid .perla.json backup."
        );
        return;
      }
      onImportProjects?.(parsed);
      setStatusMessage(
        `Imported ${parsed.length} travel folder${parsed.length === 1 ? "" : "s"}!`
      );
    } catch {
      setImportError("Could not read that backup file.");
    } finally {
      if (fileInputRef.current) fileInputRef.current.value = "";
    }
  };

  // ---------- Export Handlers ----------

  const handleDownloadKml = () => {
    if (!project) return;
    const kml = buildGoogleMyMapsKml(project);
    const blob = new Blob([kml], {
      type: "application/vnd.google-earth.kml+xml",
    });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `${slug}-google-mymaps.kml`;
    a.click();
    URL.revokeObjectURL(url);
    setKmlDownloaded(true);
  };

  const handleSaveCustomMapLink = (e: React.FormEvent) => {
    e.preventDefault();
    if (!onSaveGoogleMapUrl) return;
    onSaveGoogleMapUrl(savedMapDraft.trim());
    setSavedMapToast(true);
    window.setTimeout(() => setSavedMapToast(false), 2400);
  };

  const handleCopyMarkdown = async () => {
    if (!project) return;
    const md = buildTripMarkdown(project);
    try {
      await navigator.clipboard.writeText(md);
      setCopiedMd(true);
      window.setTimeout(() => setCopiedMd(false), 2400);
    } catch {
      handleDownloadMarkdown();
    }
  };

  const handleDownloadMarkdown = () => {
    if (!project) return;
    const md = buildTripMarkdown(project);
    const blob = new Blob([md], { type: "text/markdown;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `${slug}-itinerary.md`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const handleExportPdf = () => {
    if (!project) return;
    const ok = openPrintablePdfJournal(project);
    if (!ok) {
      setPdfNotice(
        "Could not open the print dialog in this browser. Try downloading Markdown or printing from a standard tab."
      );
    } else {
      setPdfNotice(
        "Print dialog opened — choose “Save as PDF” as the destination."
      );
    }
  };

  return (
    <div
      className="fixed inset-0 z-[1000] flex items-end justify-center bg-plum/30 p-0 backdrop-blur-sm sm:items-center sm:p-4"
      role="dialog"
      aria-modal="true"
      aria-label={
        project ? `Share & Export ${project.name}` : "Share & Import Trips"
      }
    >
      <div className="relative flex max-h-[92dvh] w-full max-w-xl flex-col overflow-hidden rounded-t-3xl border border-b-0 border-lilac-200 bg-paper-cream shadow-soft-hover sm:max-h-[90vh] sm:rounded-3xl sm:border-b">
        {/* Mobile grab handle */}
        <div className="flex justify-center bg-pearl-blush pt-2 sm:hidden">
          <span className="h-1 w-10 rounded-full bg-plum/20" />
        </div>

        {/* Header */}
        <div className="shrink-0 border-b border-lilac-200 bg-pearl-blush px-5 py-3.5 sm:px-6 sm:py-4">
          <div className="flex items-center justify-between gap-3">
            <div className="flex min-w-0 items-center gap-3">
              {project ? (
                <span className="perla-stamp flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl p-1 sm:h-12 sm:w-12">
                  <CityStampIcon
                    stamp={project.emoji}
                    destination={project.destination}
                    name={project.name}
                    size={30}
                  />
                </span>
              ) : (
                <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-2xl bg-white/90 text-lavender shadow-soft-sm sm:h-11 sm:w-11">
                  <Share2 className="h-5 w-5" />
                </span>
              )}
              <div className="min-w-0">
                <span className="font-mono text-[10px] font-medium uppercase tracking-wider text-plum-600">
                  Share, Import &amp; Export
                </span>
                <h2 className="truncate font-display text-xl font-normal text-plum sm:text-2xl">
                  {project ? project.name : "Trips"}
                </h2>
              </div>
            </div>

            <button
              type="button"
              onClick={onClose}
              aria-label="Close share and export modal"
              className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-white/85 text-plum transition hover:bg-white sm:h-8 sm:w-8"
            >
              <X className="h-4 w-4" />
            </button>
          </div>

          {/* Unified Modal Tab Switcher */}
          {project && (
            <div className="mt-3.5 grid grid-cols-2 gap-1 rounded-full border border-lilac-200/80 bg-white/85 p-1 shadow-soft-sm">
              <button
                type="button"
                onClick={() => setTab("share")}
                className={`inline-flex items-center justify-center gap-1.5 rounded-full py-2 text-xs font-semibold transition sm:py-1.5 ${
                  tab === "share"
                    ? "bg-plum text-white shadow-soft-sm"
                    : "text-plum-600 hover:text-plum"
                }`}
              >
                <Share2 className="h-3.5 w-3.5" />
                Share &amp; Import
              </button>
              <button
                type="button"
                onClick={() => setTab("export")}
                className={`inline-flex items-center justify-center gap-1.5 rounded-full py-2 text-xs font-semibold transition sm:py-1.5 ${
                  tab === "export"
                    ? "bg-plum text-white shadow-soft-sm"
                    : "text-plum-600 hover:text-plum"
                }`}
              >
                <ExternalLink className="h-3.5 w-3.5" />
                Export Trip
              </button>
            </div>
          )}
        </div>

        <div className="perla-scroll flex-1 space-y-4 overflow-y-auto px-5 py-5 pb-[max(1.5rem,env(safe-area-inset-bottom))] sm:p-6">
          {tab === "share" || !project ? (
            <>
              {/* 1. Share & Collaborate on this Trip */}
              {project && (
                <div className="rounded-2xl border border-lilac-200 bg-white p-4 shadow-soft-sm">
                  <div className="mb-2.5 flex flex-wrap items-center justify-between gap-2">
                    <span className="flex items-center gap-1.5 text-xs font-bold text-plum">
                      <Users className="h-3.5 w-3.5 text-lavender" />
                      Share &amp; Collaborate
                    </span>
                    {isCollabEnabled && (
                      <span className="inline-flex items-center gap-1 rounded-full bg-matcha-soft px-2.5 py-0.5 text-[10px] font-semibold text-matcha-ink">
                        Live Co-Editing On
                      </span>
                    )}
                  </div>

                  {/* Allow Others to Collaborate Toggle */}
                  <div className="flex items-center justify-between gap-3 rounded-2xl border border-lilac-200 bg-paper-cream px-3.5 py-3">
                    <div className="min-w-0">
                      <p className="text-xs font-semibold text-plum">
                        Allow others to collaborate
                      </p>
                      <p className="mt-0.5 text-[11px] leading-snug text-plum-600">
                        Anyone with this Trip ID can join, add spots, edit days,
                        and use perla assistant together.
                      </p>
                    </div>
                    <button
                      type="button"
                      role="switch"
                      aria-checked={isCollabEnabled}
                      disabled={togglingCollab}
                      onClick={handleToggleCollab}
                      className={`relative inline-flex h-6 w-11 shrink-0 items-center rounded-full transition ${
                        isCollabEnabled ? "bg-lavender" : "bg-lilac-300"
                      }`}
                    >
                      <span
                        className={`inline-block h-4 w-4 transform rounded-full bg-white shadow transition ${
                          isCollabEnabled ? "translate-x-6" : "translate-x-1"
                        }`}
                      />
                    </button>
                  </div>

                  {/* Unique Trip ID & Invite Link */}
                  <div className="mt-3 rounded-2xl border border-lilac-200 bg-lilac-50/60 p-3">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div className="min-w-0">
                        <p className="text-[10px] font-semibold uppercase tracking-wider text-plum-500">
                          Unique Trip ID
                        </p>
                        <p className="mt-0.5 break-all font-mono text-sm font-semibold tracking-wider text-plum">
                          {effectiveShareId || "Tap below to generate Trip ID"}
                        </p>
                      </div>
                      <button
                        type="button"
                        disabled={togglingCollab}
                        onClick={handleCopyTripId}
                        className="inline-flex shrink-0 items-center gap-1 rounded-full border border-lilac-300 bg-white px-3 py-1.5 text-[11px] font-semibold text-plum transition hover:border-lavender hover:bg-lilac-100"
                      >
                        {copiedId ? (
                          <>
                            <Check className="h-3 w-3 text-matcha-ink" />
                            Copied ID
                          </>
                        ) : (
                          <>
                            <Copy className="h-3 w-3 text-lavender" />
                            Copy ID
                          </>
                        )}
                      </button>
                    </div>

                    <button
                      type="button"
                      disabled={togglingCollab}
                      onClick={handleCopyInviteLink}
                      className="mt-3 flex min-h-[42px] w-full items-center justify-center gap-1.5 rounded-full bg-iris-grad px-4 py-2.5 text-xs font-semibold text-white shadow-soft-sm transition hover:brightness-105 disabled:opacity-50"
                    >
                      {togglingCollab ? (
                        <Loader2 className="h-3.5 w-3.5 animate-spin" />
                      ) : copiedLink ? (
                        <Check className="h-3.5 w-3.5" />
                      ) : (
                        <Link2 className="h-3.5 w-3.5" />
                      )}
                      <span>
                        {copiedLink
                          ? "Invite Link Copied!"
                          : "Copy Collaborative Invite Link"}
                      </span>
                    </button>
                  </div>

                  {/* Active Collaborators */}
                  {collaborators.length > 0 && (
                    <div className="mt-3 flex flex-wrap items-center gap-1.5">
                      <span className="text-[10px] font-semibold text-plum-500">
                        On this journal:
                      </span>
                      {collaborators.map((c) => (
                        <span
                          key={c.userId}
                          className="inline-flex items-center gap-1 rounded-full border border-lilac-200 bg-white px-2.5 py-0.5 text-[10px] font-semibold text-plum"
                        >
                          <span>{c.displayName}</span>
                          <span className="text-plum-400">· {c.role}</span>
                        </span>
                      ))}
                      <span className="inline-flex items-center gap-1 rounded-full bg-pearl-mist px-2.5 py-0.5 text-[10px] font-semibold text-plum">
                        <Sparkles className="h-2.5 w-2.5 text-lavender" />
                        perla assistant
                      </span>
                    </div>
                  )}
                </div>
              )}

              {/* 2. Join a Friend's Shared Trip by Code */}
              <form
                onSubmit={handleJoinByCode}
                className="rounded-2xl border border-lilac-200 bg-white p-4 shadow-soft-sm"
              >
                <div className="mb-1.5 flex items-center gap-1.5 text-xs font-bold text-plum">
                  <KeyRound className="h-3.5 w-3.5 text-rose-accent" />
                  Join a Shared Trip
                </div>
                <p className="text-xs leading-relaxed text-plum-600">
                  Enter a friend&apos;s unique Trip ID to open and co-edit their
                  travel journal together.
                </p>

                <div className="mt-3 flex flex-col gap-2 sm:flex-row">
                  <input
                    type="text"
                    value={joinCode}
                    onChange={(e) => {
                      setJoinCode(e.target.value.toUpperCase());
                      setJoinError(null);
                    }}
                    placeholder="PERLA-XXXX-XXXX"
                    className="min-w-0 flex-1 rounded-xl border border-lilac-200 bg-lilac-50/60 px-3 py-2.5 font-mono text-xs font-semibold uppercase tracking-wider text-plum placeholder:font-normal placeholder:tracking-normal placeholder:text-plum-400 focus:border-lavender focus:bg-white focus:outline-none sm:py-2"
                  />
                  <button
                    type="submit"
                    disabled={!joinCode.trim() || joining}
                    className="inline-flex min-h-[42px] shrink-0 items-center justify-center gap-1.5 rounded-xl bg-plum px-4 py-2 text-xs font-semibold text-white transition hover:bg-lavender disabled:opacity-45 sm:min-h-0"
                  >
                    {joining ? (
                      <Loader2 className="h-3.5 w-3.5 animate-spin" />
                    ) : (
                      <UserPlus className="h-3.5 w-3.5" />
                    )}
                    <span>Join Trip</span>
                  </button>
                </div>

                {joinError && (
                  <p className="mt-2 rounded-xl bg-rose-soft/80 px-3 py-1.5 text-xs font-medium text-rose-ink">
                    {joinError}
                  </p>
                )}
              </form>

              {/* 3. Import or Backup (.perla.json) */}
              {onImportProjects && (
                <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-lilac-200 bg-white p-4 shadow-soft-sm">
                  <div>
                    <p className="text-xs font-bold text-plum">
                      Import or Backup Trip File
                    </p>
                    <p className="mt-0.5 text-[11px] text-plum-600">
                      Import a <code className="font-mono">.perla.json</code>{" "}
                      file or save a portable JSON backup of this trip.
                    </p>
                  </div>
                  <div className="flex flex-wrap items-center gap-2">
                    <button
                      type="button"
                      onClick={() => fileInputRef.current?.click()}
                      className="inline-flex items-center gap-1.5 rounded-full bg-lilac-100 px-3.5 py-2 text-[11px] font-semibold text-plum transition hover:bg-lilac-200 sm:py-1.5"
                    >
                      <Upload className="h-3.5 w-3.5 text-rose-accent" />
                      Import .perla.json
                    </button>
                    {project && (
                      <button
                        type="button"
                        onClick={handleDownloadBackup}
                        className="inline-flex items-center gap-1.5 rounded-full border border-lilac-200 bg-white px-3.5 py-2 text-[11px] font-semibold text-plum transition hover:border-lavender hover:bg-lilac-50 sm:py-1.5"
                      >
                        <Download className="h-3.5 w-3.5 text-lavender" />
                        Backup JSON
                      </button>
                    )}
                    <input
                      ref={fileInputRef}
                      type="file"
                      accept=".json,.perla.json,application/json"
                      onChange={handleFileImport}
                      className="hidden"
                    />
                  </div>
                  {importError && (
                    <p className="w-full text-[11px] font-medium text-rose-ink">
                      {importError}
                    </p>
                  )}
                </div>
              )}

              {statusMessage && (
                <p className="rounded-2xl bg-matcha-soft/80 px-3.5 py-2 text-xs font-semibold text-matcha-ink">
                  {statusMessage}
                </p>
              )}
            </>
          ) : (
            <>
              {/* 1. Permanent Custom Google Map (.kml + Google My Maps) */}
              <div className="rounded-2xl border border-lilac-200 bg-white p-4 shadow-soft-sm">
                <div className="mb-1 flex items-center gap-1.5 text-xs font-bold text-plum">
                  <Map className="h-4 w-4 shrink-0 text-lavender" />
                  Permanent Google Map (.kml with All Pins &amp; Descriptions)
                </div>
                <p className="text-xs leading-relaxed text-plum-600">
                  Create a permanent saved Google Map containing your{" "}
                  <strong className="text-plum">Hotel Base</strong>, all{" "}
                  <strong className="text-plum">
                    {project.pearls.length} Pearls
                  </strong>
                  , and <strong className="text-plum">Timely Events</strong>{" "}
                  with full descriptions — accessible right inside the Google
                  Maps mobile app (<em>You → Maps</em>).
                </p>

                <ol className="mt-3 space-y-2 rounded-2xl border border-lilac-100 bg-paper-cream p-3 text-xs text-plum-700">
                  <li className="flex items-start gap-2">
                    <span className="mt-0.5 flex h-4 w-4 shrink-0 items-center justify-center rounded-full bg-lavender font-mono text-[10px] font-bold text-white">
                      1
                    </span>
                    <span>
                      Download your{" "}
                      <code className="rounded bg-white px-1 font-mono text-[11px]">
                        .kml
                      </code>{" "}
                      file below.
                    </span>
                  </li>
                  <li className="flex items-start gap-2">
                    <span className="mt-0.5 flex h-4 w-4 shrink-0 items-center justify-center rounded-full bg-lavender font-mono text-[10px] font-bold text-white">
                      2
                    </span>
                    <span>
                      Open <strong className="text-plum">Google My Maps</strong>
                      , tap{" "}
                      <strong className="text-plum">+ Create a New Map</strong>,
                      then tap <strong className="text-plum">Import</strong>{" "}
                      and choose your{" "}
                      <code className="rounded bg-white px-1 font-mono text-[11px]">
                        .kml
                      </code>{" "}
                      file.
                    </span>
                  </li>
                </ol>

                <div className="mt-3 flex flex-wrap gap-2">
                  <button
                    type="button"
                    onClick={handleDownloadKml}
                    className="inline-flex min-h-[40px] items-center gap-1.5 rounded-full bg-iris-grad px-4 py-2 text-xs font-semibold text-white shadow-soft-sm transition hover:brightness-105 sm:min-h-0"
                  >
                    {kmlDownloaded ? (
                      <>
                        <Check className="h-3.5 w-3.5" />
                        Downloaded .kml!
                      </>
                    ) : (
                      <>
                        <Download className="h-3.5 w-3.5" />
                        1. Download .kml (All Pins)
                      </>
                    )}
                  </button>

                  <a
                    href="https://www.google.com/maps/d/"
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex min-h-[40px] items-center gap-1.5 rounded-full border border-lilac-300 bg-white px-4 py-2 text-xs font-semibold text-plum transition hover:border-lavender hover:bg-lilac-50 sm:min-h-0"
                  >
                    <ExternalLink className="h-3.5 w-3.5 text-lavender" />
                    2. Open Google My Maps
                  </a>
                </div>

                {/* Attach Your Own Google Map Link to this Trip */}
                {onSaveGoogleMapUrl && (
                  <form
                    onSubmit={handleSaveCustomMapLink}
                    className="mt-3.5 border-t border-lilac-100 pt-3"
                  >
                    <label
                      htmlFor="saved-gmap-url"
                      className="mb-1 flex items-center gap-1.5 text-[11px] font-semibold text-plum-700"
                    >
                      <Link2 className="h-3 w-3 shrink-0 text-lavender" />
                      Attach your Google My Map or Saved List link to this trip
                    </label>
                    <div className="flex flex-col gap-2 sm:flex-row">
                      <input
                        id="saved-gmap-url"
                        type="url"
                        value={savedMapDraft}
                        onChange={(e) => setSavedMapDraft(e.target.value)}
                        placeholder="https://www.google.com/maps/d/edit?mid=... or maps.app.goo.gl/..."
                        className="min-w-0 flex-1 rounded-xl border border-lilac-200 bg-lilac-50/60 px-3 py-2 text-xs text-plum placeholder:text-plum-400 focus:border-lavender focus:bg-white focus:outline-none sm:py-1.5"
                      />
                      <button
                        type="submit"
                        className="min-h-[40px] shrink-0 rounded-xl bg-plum px-4 py-2 text-xs font-semibold text-white transition hover:bg-lavender sm:min-h-0 sm:px-3 sm:py-1.5"
                      >
                        {savedMapToast ? "Saved!" : "Save Link"}
                      </button>
                    </div>
                    {project.googleMapUrl && (
                      <a
                        href={project.googleMapUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="mt-2 inline-flex items-center gap-1 text-[11px] font-semibold text-lavender hover:underline"
                      >
                        <ExternalLink className="h-3 w-3" />
                        Open your saved Google Map
                      </a>
                    )}
                  </form>
                )}
              </div>

              {/* 2. Rich Markdown Export */}
              <div className="rounded-2xl border border-lilac-200 bg-white p-4 shadow-soft-sm">
                <div className="mb-1 flex items-center gap-1.5 text-xs font-bold text-plum">
                  <FileText className="h-4 w-4 text-rose-accent" />
                  Markdown (.md)
                </div>
                <p className="text-xs leading-relaxed text-plum-600">
                  A complete, richly formatted Markdown version of your trip —
                  including full day-by-day itinerary details, spot descriptions,
                  transit notes, hotel base, clickable Google Maps links, and
                  Canvas notes.
                </p>

                <div className="mt-3 flex flex-wrap gap-2">
                  <button
                    type="button"
                    onClick={handleCopyMarkdown}
                    className="inline-flex items-center gap-1.5 rounded-full bg-plum px-4 py-2 text-xs font-bold text-white shadow-soft-sm transition hover:bg-lavender"
                  >
                    {copiedMd ? (
                      <>
                        <Check className="h-3.5 w-3.5" />
                        Copied Markdown!
                      </>
                    ) : (
                      <>
                        <Copy className="h-3.5 w-3.5" />
                        Copy a Markdown version
                      </>
                    )}
                  </button>

                  <button
                    type="button"
                    onClick={handleDownloadMarkdown}
                    className="inline-flex items-center gap-1.5 rounded-full border border-lilac-200 bg-white px-3.5 py-2 text-xs font-bold text-plum transition hover:border-lavender hover:bg-lilac-50"
                  >
                    <Download className="h-3.5 w-3.5 text-lavender" />
                    Download .md
                  </button>
                </div>
              </div>

              {/* 3. Printable PDF Journal */}
              <div className="rounded-2xl border border-lilac-200 bg-white p-4 shadow-soft-sm">
                <div className="mb-1 flex items-center gap-1.5 text-xs font-bold text-plum">
                  <Printer className="h-4 w-4 text-lavender" />
                  Printable PDF Booklet
                </div>
                <p className="text-xs leading-relaxed text-plum-600">
                  Opens your browser print sheet styled as a clean trip booklet
                  — pick <strong>Save as PDF</strong> for offline reading or
                  sharing.
                </p>

                <div className="mt-3">
                  <button
                    type="button"
                    onClick={handleExportPdf}
                    className="inline-flex items-center gap-1.5 rounded-full border border-lilac-300 bg-pearl-mist px-4 py-2 text-xs font-bold text-plum shadow-soft-sm transition hover:border-lavender hover:brightness-98"
                  >
                    <Printer className="h-3.5 w-3.5 text-lavender" />
                    Print / Save as PDF
                  </button>
                </div>

                {pdfNotice && (
                  <p className="mt-2 text-xs font-medium text-plum-700">
                    {pdfNotice}
                  </p>
                )}
              </div>
            </>
          )}
        </div>
      </div>
    </div>
  );
}
