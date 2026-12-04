"use client";

import React, { useState } from "react";
import {
  Check,
  Copy,
  Download,
  ExternalLink,
  FileText,
  Map,
  Printer,
  X,
} from "lucide-react";
import { TravelProject } from "@/types/perla";
import {
  buildGoogleMapsTripUrl,
  buildGoogleMyMapsKml,
  buildNotionMarkdown,
  openPrintablePdfJournal,
} from "@/lib/exportTrip";
import { CityStampIcon } from "./CityStampIcon";

interface ExportTripModalProps {
  open: boolean;
  project: TravelProject | null;
  onClose: () => void;
}

export function ExportTripModal({
  open,
  project,
  onClose,
}: ExportTripModalProps) {
  const [copiedMap, setCopiedMap] = useState(false);
  const [copiedMd, setCopiedMd] = useState(false);
  const [pdfNotice, setPdfNotice] = useState<string | null>(null);

  if (!open || !project) return null;

  const googleMapsUrl = buildGoogleMapsTripUrl(project);
  const slug = project.name
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "") || "perla-trip";

  const handleCopyMapUrl = async () => {
    try {
      await navigator.clipboard.writeText(googleMapsUrl);
      setCopiedMap(true);
      window.setTimeout(() => setCopiedMap(false), 2400);
    } catch {
      window.prompt("Copy Google Maps link:", googleMapsUrl);
    }
  };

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
  };

  const handleCopyMarkdown = async () => {
    const md = buildNotionMarkdown(project);
    try {
      await navigator.clipboard.writeText(md);
      setCopiedMd(true);
      window.setTimeout(() => setCopiedMd(false), 2400);
    } catch {
      handleDownloadMarkdown();
    }
  };

  const handleDownloadMarkdown = () => {
    const md = buildNotionMarkdown(project);
    const blob = new Blob([md], { type: "text/markdown;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `${slug}-notion-itinerary.md`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const handleExportPdf = () => {
    const ok = openPrintablePdfJournal(project);
    if (!ok) {
      setPdfNotice("Please allow pop-ups to open the print-to-PDF view.");
    } else {
      setPdfNotice(null);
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
                Export Travel Plan
              </span>
              <h2 className="font-display text-xl font-semibold text-plum">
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
          {/* 1. Google Maps Export (Live Link + KML with all pin descriptions) */}
          <div className="rounded-2xl border border-lilac-200 bg-white p-4 shadow-soft-sm">
            <div className="mb-1 flex items-center gap-1.5 text-xs font-bold text-plum">
              <Map className="h-4 w-4 text-lavender" />
              Google Maps (All Pins + Descriptions)
            </div>
            <p className="font-hand text-[15px] leading-snug text-plum-700">
              Open a live multi-pin route directly in Google Maps, or download a{" "}
              <span className="font-sans text-xs font-bold text-plum">.kml</span>{" "}
              file to import into Google My Maps with every Pearl’s full description &amp; hotel base saved!
            </p>

            <div className="mt-3 flex flex-wrap gap-2">
              <a
                href={googleMapsUrl}
                target="_blank"
                rel="noreferrer"
                className="inline-flex items-center gap-1.5 rounded-full bg-iris-grad px-4 py-2 text-xs font-bold text-white shadow-soft-sm transition hover:brightness-105"
              >
                <ExternalLink className="h-3.5 w-3.5" />
                Open in Google Maps
              </a>

              <button
                type="button"
                onClick={handleCopyMapUrl}
                className="inline-flex items-center gap-1.5 rounded-full border border-lilac-200 bg-lilac-50 px-3.5 py-2 text-xs font-bold text-plum transition hover:border-lavender hover:bg-lilac-100"
              >
                {copiedMap ? (
                  <>
                    <Check className="h-3.5 w-3.5 text-matcha-ink" />
                    Copied Link
                  </>
                ) : (
                  <>
                    <Copy className="h-3.5 w-3.5 text-lavender" />
                    Copy Map Link
                  </>
                )}
              </button>

              <button
                type="button"
                onClick={handleDownloadKml}
                className="inline-flex items-center gap-1.5 rounded-full border border-lilac-300 bg-white px-3.5 py-2 text-xs font-bold text-plum transition hover:border-lavender hover:bg-lilac-50"
              >
                <Download className="h-3.5 w-3.5 text-rose-accent" />
                Download .kml (Descriptions)
              </button>
            </div>

            {project.itinerary && project.itinerary.days.length > 0 && (
              <div className="mt-3 flex flex-wrap items-center gap-1.5 border-t border-lilac-100 pt-2.5">
                <span className="text-[11px] font-semibold text-plum-600">
                  Per-day Google Maps:
                </span>
                {project.itinerary.days.map((day) => (
                  <a
                    key={day.dayNumber}
                    href={buildGoogleMapsTripUrl(project, day)}
                    target="_blank"
                    rel="noreferrer"
                    className="inline-flex items-center gap-1 rounded-full border border-lilac-200 bg-lilac-50 px-2.5 py-0.5 font-mono text-[10px] font-medium text-plum hover:border-lavender hover:bg-lilac-100"
                  >
                    Day {day.dayNumber}
                    <ExternalLink className="h-2.5 w-2.5 text-lavender" />
                  </a>
                ))}
              </div>
            )}

            <p className="mt-2 text-[11px] text-plum-600">
              Want a permanent custom Google Map with every description? Import
              the <code className="rounded bg-lilac-50 px-1 font-mono">.kml</code>{" "}
              at{" "}
              <a
                href="https://www.google.com/maps/d/"
                target="_blank"
                rel="noreferrer"
                className="font-semibold text-lavender underline"
              >
                mymaps.google.com
              </a>
              .
            </p>
          </div>

          {/* 2. Notion Markdown Export */}
          <div className="rounded-2xl border border-lilac-200 bg-white p-4 shadow-soft-sm">
            <div className="mb-1 flex items-center gap-1.5 text-xs font-bold text-plum">
              <FileText className="h-4 w-4 text-rose-accent" />
              Notion Markdown (.md)
            </div>
            <p className="text-xs leading-relaxed text-plum-600">
              Clean Notion-formatted Markdown with your trip brief, hotel base,
              day-by-day checklist timeline, clickable Google Map links, timely
              exhibitions, and a full Pearls table.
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
                    Copied for Notion!
                  </>
                ) : (
                  <>
                    <Copy className="h-3.5 w-3.5" />
                    Copy Markdown for Notion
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
              Printable PDF Travel Journal
            </div>
            <p className="text-xs leading-relaxed text-plum-600">
              Opens a clean, print-styled itinerary booklet ready to save as a
              PDF for offline flight reading or sharing.
            </p>

            <div className="mt-3">
              <button
                type="button"
                onClick={handleExportPdf}
                className="inline-flex items-center gap-1.5 rounded-full border border-lilac-300 bg-pearl-mist px-4 py-2 text-xs font-bold text-plum shadow-soft-sm transition hover:border-lavender hover:brightness-98"
              >
                <Printer className="h-3.5 w-3.5 text-lavender" />
                Export Printable PDF
              </button>
            </div>

            {pdfNotice && (
              <p className="mt-2 text-xs font-semibold text-rose-ink">
                {pdfNotice}
              </p>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
