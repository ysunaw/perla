"use client";

import dynamic from "next/dynamic";
import type { LeafletMapProps } from "./LeafletMap";
import { PerlaLogo } from "./PerlaLogo";

const LeafletMapInner = dynamic(() => import("./LeafletMap"), {
  ssr: false,
  loading: () => (
    <div className="flex h-full w-full flex-col items-center justify-center bg-lilac-100 bg-soft-mesh text-plum">
      <div className="mb-3 animate-pulse">
        <PerlaLogo size={48} />
      </div>
      <p className="font-display text-lg font-medium text-plum">
        Opening your Pearl Map…
      </p>
      <p className="mt-1 text-xs text-plum-600">
        Loading streets and saved pearls
      </p>
    </div>
  ),
});

export function MapCanvas(props: LeafletMapProps) {
  return <LeafletMapInner {...props} />;
}
