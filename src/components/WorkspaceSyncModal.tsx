"use client";

import React, { useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import {
  Check,
  Copy,
  Download,
  KeyRound,
  Link2,
  Loader2,
  Share2,
  Sparkles,
  Upload,
  UserPlus,
  Users,
  X,
} from "lucide-react";
import {
  generateShareId,
  PROJECT_ACCENTS,
  TravelProject,
} from "@/types/perla";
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
import { JournalSelect } from "./JournalSelect";

interface WorkspaceSyncModalProps {
  open: boolean;
  projects: TravelProject[];
  activeProject?: TravelProject | null;
  onClose: () => void;
  onImportProjects: (incoming: TravelProject[]) => void;
  onProjectUpdated?: (updated: TravelProject) => void;
}

export function WorkspaceSyncModal({
  open,
  projects,
  activeProject,
  onClose,
  onImportProjects,
  onProjectUpdated,
}: WorkspaceSyncModalProps) {
  const router = useRouter();
  const { user } = useAuth();
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  const [selectedProjectId, setSelectedProjectId] = useState<string>(
    activeProject?.id || projects[0]?.id || ""
  );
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
    setSelectedProjectId(activeProject?.id || projects[0]?.id || "");
    setJoinError(null);
    setStatusMessage(null);
    setImportError(null);
  }, [open, activeProject?.id, projects]);

  if (!open) return null;

  const shareTarget =
    projects.find((p) => p.id === selectedProjectId) ||
    activeProject ||
    projects[0] ||
    null;

  const effectiveShareId = shareTarget?.shareId || "";
  const isCollabEnabled = Boolean(shareTarget?.collaborationEnabled);
  const collaborators = shareTarget?.collaborators || [];

  const ensurePublished = async (enable: boolean) => {
    if (!shareTarget || togglingCollab) return null;
    setTogglingCollab(true);
    setStatusMessage(null);
    try {
      const withId: TravelProject = {
        ...shareTarget,
        shareId: shareTarget.shareId || generateShareId(),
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
    let target: TravelProject | null = shareTarget;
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
    let target: TravelProject | null = shareTarget;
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
    const payload = buildWorkspaceBackup(projects);
    const blob = new Blob([JSON.stringify(payload, null, 2)], {
      type: "application/json",
    });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `perla-trips-${new Date().toISOString().slice(0, 10)}.perla.json`;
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
        setImportError("That file doesn't look like a valid .perla.json backup.");
        return;
      }
      onImportProjects(parsed);
      setStatusMessage(
        `Imported ${parsed.length} travel folder${parsed.length === 1 ? "" : "s"}!`
      );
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
      aria-label="Share"
    >
      <div className="relative max-h-[90vh] w-full max-w-lg overflow-y-auto rounded-3xl border border-lilac-200 bg-paper-cream shadow-soft-hover">
        {/* Clean Consumer Share Header */}
        <div className="flex items-center justify-between border-b border-lilac-200 bg-pearl-mist px-6 py-4">
          <div className="flex items-center gap-3">
            <span className="flex h-10 w-10 items-center justify-center rounded-2xl bg-white/90 text-lavender shadow-soft-sm">
              <Share2 className="h-5 w-5" />
            </span>
            <div>
              <span className="text-[11px] font-semibold text-plum-600">
                Co-plan on one shared journal
              </span>
              <h2 className="font-display text-2xl font-normal leading-tight text-plum">
                Share
              </h2>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label="Close share modal"
            className="flex h-8 w-8 items-center justify-center rounded-full bg-white/85 text-plum transition hover:bg-white"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="space-y-4 p-6">
          {/* 1. Collaborate on a Trip Folder */}
          {shareTarget && (
            <div className="rounded-2xl border border-lilac-200 bg-white p-4 shadow-soft-sm">
              <div className="mb-2.5 flex items-center justify-between gap-2">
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

              {/* Select Folder */}
              <div className="flex items-center gap-2">
                <span className="perla-stamp-2d flex h-9 w-9 shrink-0 items-center justify-center rounded-xl p-1">
                  <CityStampIcon
                    stamp={shareTarget.emoji}
                    destination={shareTarget.destination}
                    name={shareTarget.name}
                    size={22}
                  />
                </span>
                <JournalSelect
                  ariaLabel="Choose trip to share"
                  className="min-w-0 flex-1"
                  value={shareTarget.id}
                  onChange={setSelectedProjectId}
                  options={projects.map((p) => {
                    const acc =
                      PROJECT_ACCENTS[p.accent] || PROJECT_ACCENTS.violet;
                    return {
                      value: p.id,
                      label: p.name,
                      subtitle: p.destination,
                      badge: `${p.pearls.length}p`,
                      swatchColor: acc.inkAccent,
                    };
                  })}
                />
              </div>

              {/* Allow Others to Collaborate Toggle */}
              <div className="mt-3 flex items-center justify-between gap-3 rounded-2xl border border-lilac-200 bg-paper-cream px-3.5 py-3">
                <div className="min-w-0">
                  <p className="text-xs font-semibold text-plum">
                    Allow others to collaborate
                  </p>
                  <p className="mt-0.5 text-[11px] leading-snug text-plum-600">
                    Anyone with this Trip ID can join, add spots, edit days, and
                    use Perla Assistant on this journal together.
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

              {/* Unique Trip ID & Invite Actions */}
              <div className="mt-3 rounded-2xl border border-lilac-200 bg-lilac-50/60 p-3">
                <div className="flex items-center justify-between gap-2">
                  <div>
                    <p className="text-[10px] font-semibold uppercase tracking-wider text-plum-500">
                      Unique Trip ID
                    </p>
                    <p className="mt-0.5 font-mono text-sm font-semibold tracking-wider text-plum">
                      {effectiveShareId || "Click below to generate Trip ID"}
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
                  className="mt-3 flex w-full items-center justify-center gap-1.5 rounded-full bg-iris-grad px-4 py-2.5 text-xs font-semibold text-white shadow-soft-sm transition hover:brightness-105 disabled:opacity-50"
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

              {/* Active Collaborators List */}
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
                    Perla Assistant
                  </span>
                </div>
              )}
            </div>
          )}

          {/* 2. Join Another User's Shared Folder by Unique Trip ID */}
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

            <div className="mt-3 flex gap-2">
              <input
                type="text"
                value={joinCode}
                onChange={(e) => {
                  setJoinCode(e.target.value.toUpperCase());
                  setJoinError(null);
                }}
                placeholder="PERLA-XXXX-XXXX"
                className="flex-1 rounded-xl border border-lilac-200 bg-lilac-50/60 px-3 py-2 font-mono text-xs font-semibold uppercase tracking-wider text-plum placeholder:font-normal placeholder:tracking-normal placeholder:text-plum-400 focus:border-lavender focus:bg-white focus:outline-none"
              />
              <button
                type="submit"
                disabled={!joinCode.trim() || joining}
                className="inline-flex shrink-0 items-center gap-1.5 rounded-xl bg-plum px-4 py-2 text-xs font-semibold text-white transition hover:bg-lavender disabled:opacity-45"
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

          {statusMessage && (
            <p className="rounded-2xl bg-matcha-soft/80 px-3.5 py-2 text-xs font-semibold text-matcha-ink">
              {statusMessage}
            </p>
          )}

          {/* 3. Subtle Backup Transfer Footer */}
          <div className="flex flex-wrap items-center justify-between gap-2 rounded-2xl border border-lilac-200/80 bg-white/70 px-4 py-3">
            <span className="text-[11px] font-medium text-plum-600">
              Backup or move your folders
            </span>
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={handleDownloadBackup}
                className="inline-flex items-center gap-1 rounded-full border border-lilac-200 bg-white px-3 py-1 text-[11px] font-semibold text-plum transition hover:border-lavender hover:bg-lilac-50"
              >
                <Download className="h-3 w-3 text-lavender" />
                Export JSON
              </button>
              <button
                type="button"
                onClick={() => fileInputRef.current?.click()}
                className="inline-flex items-center gap-1 rounded-full border border-lilac-200 bg-white px-3 py-1 text-[11px] font-semibold text-plum transition hover:border-lavender hover:bg-lilac-50"
              >
                <Upload className="h-3 w-3 text-rose-accent" />
                Import
              </button>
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
        </div>
      </div>
    </div>
  );
}
