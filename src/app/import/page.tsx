"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { ArrowLeft, Calendar, Check, MapPin, Sparkles } from "lucide-react";
import { PerlaLogo } from "@/components/PerlaLogo";
import { CityStampIcon } from "@/components/CityStampIcon";
import { decodeSharedProject } from "@/lib/workspaceShare";
import { useTravelProjects } from "@/hooks/useTravelProjects";
import { formatDateRange, TravelProject } from "@/types/perla";

export default function ImportSharedTripPage() {
  const router = useRouter();
  const { importProjects } = useTravelProjects();
  const [sharedTrip, setSharedTrip] = useState<TravelProject | null>(null);
  const [invalid, setInvalid] = useState(false);

  useEffect(() => {
    const hash = window.location.hash || "";
    const match = hash.match(/trip=([^&]+)/);
    if (!match?.[1]) {
      setInvalid(true);
      return;
    }
    const decoded = decodeSharedProject(match[1]);
    if (!decoded) {
      setInvalid(true);
      return;
    }
    setSharedTrip(decoded);
  }, []);

  const handleSaveAndOpen = () => {
    if (!sharedTrip) return;
    importProjects([sharedTrip]);
    router.push(`/travel?id=${sharedTrip.id}`);
  };

  return (
    <div className="flex min-h-[100dvh] items-center justify-center bg-paper perla-dotgrid bg-soft-mesh px-4 py-6 pb-[max(1.5rem,env(safe-area-inset-bottom))] pt-[max(1.5rem,env(safe-area-inset-top))] sm:p-6">
      <div className="w-full max-w-lg rounded-3xl border border-lilac-200 bg-white p-5 shadow-soft-hover sm:p-7">
        <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2.5">
            <PerlaLogo size={36} />
            <span className="font-display text-xl font-semibold text-plum">
              perla
            </span>
          </div>
          <Link
            href="/"
            className="inline-flex min-h-[36px] items-center gap-1 rounded-full border border-lilac-200 bg-lilac-50 px-3.5 py-1.5 text-xs font-semibold text-plum-700 hover:border-lavender"
          >
            <ArrowLeft className="h-3.5 w-3.5" />
            Travel Folder
          </Link>
        </div>

        {invalid ? (
          <div className="py-6 text-center">
            <h1 className="font-display text-2xl font-semibold text-plum">
              Invalid Share Link
            </h1>
            <p className="mt-2 text-xs text-plum-600">
              This shared travel journal link looks incomplete or expired.
            </p>
            <Link
              href="/"
              className="mt-5 inline-flex min-h-[44px] items-center gap-1.5 rounded-full bg-iris-grad px-5 py-2.5 text-xs font-bold text-white shadow-soft-sm"
            >
              Back to My Travel Folder
            </Link>
          </div>
        ) : !sharedTrip ? (
          <div className="py-8 text-center text-xs text-plum-600">
            Opening shared travel journal…
          </div>
        ) : (
          <div>
            <div className="mb-4 flex items-center gap-3 rounded-2xl border border-lilac-200 bg-pearl-mist/70 p-3.5 sm:p-4">
              <span className="perla-stamp flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl sm:h-14 sm:w-14">
                <CityStampIcon
                  stamp={sharedTrip.emoji}
                  destination={sharedTrip.destination}
                  name={sharedTrip.name}
                  size={34}
                />
              </span>
              <div className="min-w-0">
                <span className="font-mono text-[10px] font-medium uppercase text-plum-600">
                  Shared Travel Plan
                </span>
                <h1 className="truncate font-display text-xl font-semibold text-plum sm:text-2xl">
                  {sharedTrip.name}
                </h1>
                <p className="mt-0.5 flex items-center gap-1.5 font-mono text-[11px] text-plum-700">
                  <Calendar className="h-3 w-3 shrink-0 text-lavender" />
                  <span className="truncate">
                    {formatDateRange(
                      sharedTrip.startDate,
                      sharedTrip.endDate,
                      sharedTrip.dateMode,
                      sharedTrip.flexibleDays,
                      sharedTrip.flexibleWindow
                    )}
                  </span>
                </p>
              </div>
            </div>

            {sharedTrip.instructions && (
              <p className="font-hand text-base leading-snug text-plum-700">
                “{sharedTrip.instructions}”
              </p>
            )}

            <div className="mt-4 flex items-center gap-2 text-xs text-plum-600">
              <MapPin className="h-3.5 w-3.5 shrink-0 text-lavender" />
              <span>
                Includes <strong className="text-plum">{sharedTrip.pearls.length}</strong>{" "}
                saved Pearls in <strong className="text-plum">{sharedTrip.destination}</strong>
              </span>
            </div>

            <button
              type="button"
              onClick={handleSaveAndOpen}
              className="mt-6 flex min-h-[48px] w-full items-center justify-center gap-2 rounded-full bg-iris-grad px-5 py-3 text-sm font-bold text-white shadow-soft-sm transition hover:brightness-105"
            >
              <Check className="h-4 w-4 shrink-0" />
              <span>Save to My Travel Folder &amp; Open Map</span>
              <Sparkles className="h-4 w-4 shrink-0" />
            </button>
          </div>
        )}
      </div>
    </div>
  );
}
