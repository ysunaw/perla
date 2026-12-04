"use client";

import React, { useEffect, useState } from "react";
import {
  Check,
  Copy,
  Download,
  ExternalLink,
  FileText,
  Link2,
  Map,
  Printer,
  X,
} from "lucide-react";
import { TravelProject } from "@/types/perla";
import {
  buildGoogleMyMapsKml,
  buildTripMarkdown,
  openPrintablePdfJournal,
} from "@/lib/exportTrip";
import { CityStampIcon } from "./CityStampIcon";

interface ExportTripModalProps {
  open: boolean;
  project: TravelProject | null;
  onClose: () => void;
  onSaveGoogleMapUrl?: (url: string) => void;
}

export function ExportTripModal({
  open,
  project,
  onClose,
  onSaveGoogleMapUrl,
}: ExportTripModalProps) {
  const [copiedMd, setCopiedMd] = useState(false);
  const [kmlDownloaded, setKmlDownloaded] = useState(false);
  const [pdfNotice, setPdfNotice] = useState<string | null>(null);
  const [savedMapDraft, setSavedMapDraft] = useState("");
  const [savedMapToast, setSavedMapToast] = useState(false);

  useEffect(() => {
    if (open && project) {
      setSavedMapDraft(project.googleMapUrl || "");
      setPdfNotice(null);
      setKmlDownloaded(false);
      setSavedMapToast(false);
    }
  }, [open, project]);

  if (!open || !project) return null;

  const slug =
    project.name
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, "-")
      .replace(/^-+|-+$/g, "") || "perla-trip";

  const handleDownloadKml = () => {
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
    const ok = openPrintablePdfJournal(project);
    if (!ok) {
      setPdfNotice(
        "Could not open the print dialog in this browser. Try downloading Markdown or printing from a standard tab."
      );
    } else {
      setPdfNotice("Print dialog opened — choose “Save as PDF” as the destination.");
    }
  };

  return (
    <div
      className="fixed inset-0 z-[1000] flex items-center justify-center bg-plum/30 p-4 backdrop-blur-sm"
      role="dialog"
      aria-modal="true"
      aria-label={`Export ${project.name}`}
    >
      <div className="relative max-h-[90vh] w-full max-w-xl overflow-y-auto rounded-3xl border border-lilac-200 bg-paper-cream shadow-soft-hover">
        {/* Header */}
        <div className="flex items-center justify-between border-b border-lilac-200 bg-pearl-blush px-6 py-4">
          <div className="flex items-center gap-3">
            <span className="perla-stamp flex h-12 w-12 items-center justify-center rounded-2xl p-1">
              <CityStampIcon
                stamp={project.emoji}
                destination={project.destination}
                name={project.name}
                size={32}
              />
            </span>
            <div>
              <span className="font-mono text-[10px] font-medium uppercase tracking-wider text-plum-600">
                Export Trip
              </span>
              <h2 className="font-display text-2xl font-normal text-plum">
                {project.name}
              </h2>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label="Close export modal"
            className="flex h-8 w-8 items-center justify-center rounded-full bg-white/85 text-plum transition hover:bg-white"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="space-y-4 p-6">
          {/* 1. Permanent Custom Google Map (.kml + Google My Maps) */}
          <div className="rounded-2xl border border-lilac-200 bg-white p-4 shadow-soft-sm">
            <div className="mb-1 flex items-center gap-1.5 text-xs font-bold text-plum">
              <Map className="h-4 w-4 text-lavender" />
              Permanent Google Map (.kml with All Pins &amp; Descriptions)
            </div>
            <p className="text-xs leading-relaxed text-plum-600">
              Create a permanent saved Google Map containing your{" "}
              <strong className="text-plum">Hotel Base</strong>, all{" "}
              <strong className="text-plum">{project.pearls.length} Pearls</strong>,
              and <strong className="text-plum">Timely Events</strong> with full
              descriptions — accessible right inside the Google Maps mobile app (
              <em>You → Maps</em>).
            </p>

            <ol className="mt-3 space-y-2 rounded-2xl border border-lilac-100 bg-paper-cream p-3 text-xs text-plum-700">
              <li className="flex items-start gap-2">
                <span className="mt-0.5 flex h-4 w-4 shrink-0 items-center justify-center rounded-full bg-lavender font-mono text-[10px] font-bold text-white">
                  1
                </span>
                <span>
                  Download your <code className="rounded bg-white px-1 font-mono text-[11px]">.kml</code> file below.
                </span>
              </li>
              <li className="flex items-start gap-2">
                <span className="mt-0.5 flex h-4 w-4 shrink-0 items-center justify-center rounded-full bg-lavender font-mono text-[10px] font-bold text-white">
                  2
                </span>
                <span>
                  Open <strong className="text-plum">Google My Maps</strong>, click{" "}
                  <strong className="text-plum">Import</strong>, and drop the{" "}
                  <code className="rounded bg-white px-1 font-mono text-[11px]">.kml</code> file to create your permanent pin map.
                </span>
              </li>
            </ol>

            <div className="mt-3 flex flex-wrap gap-2">
              <button
                type="button"
                onClick={handleDownloadKml}
                className="inline-flex items-center gap-1.5 rounded-full bg-iris-grad px-4 py-2 text-xs font-semibold text-white shadow-soft-sm transition hover:brightness-105"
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
                href="https://www.google.com/maps/d/u/0/create"
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1.5 rounded-full border border-lilac-300 bg-white px-4 py-2 text-xs font-semibold text-plum transition hover:border-lavender hover:bg-lilac-50"
              >
                <ExternalLink className="h-3.5 w-3.5 text-lavender" />
                2. Create New Google My Map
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
                  <Link2 className="h-3 w-3 text-lavender" />
                  Attach your Google My Map or Saved List link to this trip
                </label>
                <div className="flex gap-2">
                  <input
                    id="saved-gmap-url"
                    type="url"
                    value={savedMapDraft}
                    onChange={(e) => setSavedMapDraft(e.target.value)}
                    placeholder="https://www.google.com/maps/d/edit?mid=... or maps.app.goo.gl/..."
                    className="flex-1 rounded-xl border border-lilac-200 bg-lilac-50/60 px-3 py-1.5 text-xs text-plum placeholder:text-plum-400 focus:border-lavender focus:bg-white focus:outline-none"
                  />
                  <button
                    type="submit"
                    className="shrink-0 rounded-xl bg-plum px-3 py-1.5 text-xs font-semibold text-white transition hover:bg-lavender"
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
              transit notes, hotel base, clickable Google Maps links, and Canvas
              notes.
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
              Opens your browser print sheet styled as a clean trip booklet —
              pick <strong>Save as PDF</strong> for offline reading or sharing.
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
        </div>
      </div>
    </div>
  );
}
