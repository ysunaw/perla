"use client";

import React, { useEffect, useMemo, useRef } from "react";
import {
  MapContainer,
  Marker,
  Polyline,
  Popup,
  TileLayer,
  useMap,
} from "react-leaflet";
import L from "leaflet";
import {
  Check,
  Clock,
  Code2,
  Compass,
  ExternalLink,
  Link2,
  MapPin,
  Plus,
  Sparkles,
  Ticket,
} from "lucide-react";
import {
  ActiveTab,
  getDayColor,
  HiddenPearl,
  HotelStay,
  ItineraryPlan,
  Pearl,
  TimelyEvent,
} from "@/types/perla";
import { formatStopHighlight } from "@/lib/itineraryEditor";
import {
  buildPearlEmbedHtml,
  buildSinglePinGoogleMapsUrl,
  extractFirstUrl,
  getSourceLinkLabel,
} from "@/lib/exportTrip";

export interface MapFocusTarget {
  id: string;
  lat: number;
  lng: number;
  kind: "pearl" | "stop" | "hidden" | "event" | "hotel";
  nonce: number;
}

export interface LeafletMapProps {
  projectId: string;
  destination: string;
  accentHex?: string;
  activeTab: ActiveTab;
  hotel?: HotelStay | null;
  pearls: Pearl[];
  itinerary: ItineraryPlan | null;
  timelyEvents: TimelyEvent[];
  hiddenPearls: HiddenPearl[];
  selectedDay: number | "all";
  onSelectDay: (day: number | "all") => void;
  focusTarget: MapFocusTarget | null;
  onSelectPearl: (pearl: Pearl) => void;
  onSaveHiddenPearl: (hidden: HiddenPearl) => void;
  onSaveTimelyEvent: (ev: TimelyEvent) => void;
}

function getDestinationFallbackCenter(destination: string): [number, number] {
  const d = destination.toLowerCase();
  if (d.includes("seoul") || d.includes("korea")) return [37.5519, 127.019];
  if (d.includes("lisbon") || d.includes("portugal")) return [38.7139, -9.146];
  if (d.includes("paris") || d.includes("france")) return [48.8566, 2.3522];
  if (d.includes("mexico") || d.includes("cdmx")) return [19.4194, -99.162];
  if (d.includes("new york") || d.includes("nyc")) return [40.7216, -73.995];
  if (d.includes("london")) return [51.515, -0.09];
  if (d.includes("kyoto")) return [35.0116, 135.7681];
  return [35.6762, 139.73];
}

/**
 * Minimalist hand-drawn ink & watercolor Pearl pin for saved spots.
 * Features a subtle offset watercolor fill, fine plum-ink outline,
 * cream pearl center, and a sketched circle mark when selected.
 */
function createPearlIcon(
  isSelected: boolean,
  accentHex = "#7251FF"
): L.DivIcon {
  const width = isSelected ? 38 : 30;
  const height = isSelected ? 46 : 38;

  const html = `
    <div style="
      position:relative;
      width:${width}px;
      height:${height}px;
      display:flex;
      align-items:center;
      justify-content:center;
      transition:transform 160ms ease;
      transform:${isSelected ? "translateY(-3px)" : "none"};
    ">
      <svg width="${width}" height="${height}" viewBox="0 0 36 44" fill="none" xmlns="http://www.w3.org/2000/svg" style="overflow:visible;">
        <!-- Soft paper shadow under pin tip -->
        <ellipse cx="18" cy="40.4" rx="${isSelected ? "6.6" : "5.4"}" ry="2.1" fill="#26163E" fill-opacity="${isSelected ? "0.24" : "0.18"}"/>
        ${
          isSelected
            ? `<ellipse cx="18" cy="40.4" rx="11.4" ry="4.1" fill="${accentHex}" fill-opacity="0.14" stroke="${accentHex}" stroke-width="1.4" stroke-dasharray="3 2.5"/>`
            : ""
        }
        <!-- Warm cream paper halo so the fine ink pin reads cleanly over dense streets -->
        <path d="M18 4.4 C11.1 4.6 6.0 9.9 6.3 16.5 C6.6 22.8 13.0 28.9 17.6 37.6 C17.9 38.2 18.4 38.2 18.7 37.6 C23.2 29.0 29.6 22.6 29.3 16.2 C29.0 9.7 24.0 4.2 18 4.4 Z" fill="#FFFDF9" stroke="#FFFDF9" stroke-width="4.2" stroke-linejoin="round"/>
        <!-- Subtle offset watercolor wash for handmade journaling character -->
        <path d="M18.9 5.3 C12.4 5.5 7.4 10.5 7.7 16.8 C8.0 22.7 14.0 28.4 18.3 36.6 C18.6 37.1 19.1 37.1 19.4 36.6 C23.6 28.5 29.7 22.5 29.4 16.5 C29.1 10.3 24.4 5.1 18.9 5.3 Z" fill="${accentHex}" fill-opacity="${isSelected ? "0.95" : "0.86"}"/>
        <!-- Minimalist fine-liner hand-drawn ink outline -->
        <path d="M18 4.4 C11.1 4.6 6.0 9.9 6.3 16.5 C6.6 22.8 13.0 28.9 17.6 37.6 C17.9 38.2 18.4 38.2 18.7 37.6 C23.2 29.0 29.6 22.6 29.3 16.2 C29.0 9.7 24.0 4.2 18 4.4 Z" fill="none" stroke="#26163E" stroke-width="${isSelected ? "2.1" : "1.85"}" stroke-linecap="round" stroke-linejoin="round"/>
        <!-- Cradled cream pearl dot -->
        <circle cx="17.9" cy="16.1" r="4.9" fill="#FFFDF9" stroke="#26163E" stroke-width="1.65"/>
        <!-- Tiny watercolor glint -->
        <circle cx="16.3" cy="14.5" r="1.2" fill="${accentHex}" fill-opacity="0.5"/>
      </svg>
    </div>
  `;

  return L.divIcon({
    html,
    className: "perla-marker-wrap",
    iconSize: [width, height],
    iconAnchor: [width / 2, height - 3],
    popupAnchor: [0, -(height - 2)],
  });
}

function createDayStopIcon(
  dayNumber: number,
  stopOrder: number,
  isSelected: boolean
): L.DivIcon {
  const color = getDayColor(dayNumber);
  const size = isSelected ? 36 : 30;

  const html = `
    <div style="
      width:${size}px;
      height:${size}px;
      border-radius:9999px;
      background:${color};
      color:#FFFFFF;
      border:2.5px solid #FFFFFF;
      box-shadow:0 6px 16px -3px rgba(53,35,75,0.28)${isSelected ? `, 0 0 0 4px ${color}45` : ""};
      display:flex;
      align-items:center;
      justify-content:center;
      font-weight:700;
      font-size:${isSelected ? "13px" : "12px"};
      font-family:'DM Mono',monospace;
    ">
      ${stopOrder}
    </div>
  `;

  return L.divIcon({
    html,
    className: "perla-marker-wrap",
    iconSize: [size, size],
    iconAnchor: [size / 2, size / 2],
    popupAnchor: [0, -(size / 2 + 4)],
  });
}

function createTimelyEventIcon(isSelected: boolean): L.DivIcon {
  const size = isSelected ? 38 : 33;
  const html = `
    <div style="
      width:${size}px;
      height:${size}px;
      border-radius:12px;
      background:linear-gradient(135deg,#F97E58,#E45A9D);
      border:2px solid #FFFFFF;
      box-shadow:${
        isSelected
          ? "0 0 0 4px rgba(228,90,157,0.34), 0 8px 18px -4px rgba(36,17,59,0.32)"
          : "0 6px 14px -4px rgba(36,17,59,0.28)"
      };
      display:flex;
      align-items:center;
      justify-content:center;
    ">
      <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="#FFFFFF" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round">
        <path d="M2 9a3 3 0 0 1 0 6v2a2 2 0 0 0 2 2h16a2 2 0 0 0 2-2v-2a3 3 0 0 1 0-6V7a2 2 0 0 0-2-2H4a2 2 0 0 0-2 2Z"/>
        <path d="M13 5v2"/><path d="M13 17v2"/><path d="M13 11v2"/>
      </svg>
    </div>
  `;

  return L.divIcon({
    html,
    className: "perla-marker-wrap",
    iconSize: [size, size],
    iconAnchor: [size / 2, size / 2],
    popupAnchor: [0, -(size / 2 + 4)],
  });
}

function createHotelIcon(isSelected: boolean): L.DivIcon {
  const size = isSelected ? 44 : 38;
  const html = `
    <div style="
      width:${size}px;
      height:${size}px;
      border-radius:14px;
      background:linear-gradient(135deg,#FFE07D,#FFB969);
      border:2.5px solid #26163E;
      box-shadow:${
        isSelected
          ? "0 0 0 5px rgba(255,185,105,0.42), 0 10px 20px -4px rgba(38,22,62,0.34)"
          : "0 6px 16px -4px rgba(38,22,62,0.30)"
      };
      display:flex;
      align-items:center;
      justify-content:center;
    ">
      <svg width="19" height="19" viewBox="0 0 24 24" fill="none" stroke="#26163E" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round">
        <path d="M2 20v-8a2 2 0 0 1 2-2h16a2 2 0 0 1 2 2v8"/>
        <path d="M4 10V6a2 2 0 0 1 2-2h12a2 2 0 0 1 2 2v4"/>
        <path d="M12 4v6"/>
        <path d="M2 18h20"/>
      </svg>
    </div>
  `;

  return L.divIcon({
    html,
    className: "perla-marker-wrap",
    iconSize: [size, size],
    iconAnchor: [size / 2, size / 2],
    popupAnchor: [0, -(size / 2 + 4)],
  });
}

function createHiddenPearlIcon(isSelected: boolean): L.DivIcon {
  const width = isSelected ? 36 : 30;
  const height = isSelected ? 44 : 38;
  const html = `
    <div style="
      position:relative;
      width:${width}px;
      height:${height}px;
      display:flex;
      align-items:center;
      justify-content:center;
      transform:${isSelected ? "translateY(-3px)" : "none"};
    ">
      <svg width="${width}" height="${height}" viewBox="0 0 36 44" fill="none" xmlns="http://www.w3.org/2000/svg" style="overflow:visible;">
        <ellipse cx="18" cy="40.4" rx="5.2" ry="2" fill="#26163E" fill-opacity="0.16"/>
        <path d="M18 4.6 C11.2 4.8 6.2 10.0 6.5 16.5 C6.8 22.7 13.1 28.8 17.6 37.4 C17.9 38.0 18.4 38.0 18.7 37.4 C23.1 28.9 29.4 22.5 29.1 16.2 C28.8 9.8 23.9 4.4 18 4.6 Z" fill="#FFFDF9" stroke="#FFFDF9" stroke-width="3.6" stroke-linejoin="round"/>
        <path d="M18 4.6 C11.2 4.8 6.2 10.0 6.5 16.5 C6.8 22.7 13.1 28.8 17.6 37.4 C17.9 38.0 18.4 38.0 18.7 37.4 C23.1 28.9 29.4 22.5 29.1 16.2 C28.8 9.8 23.9 4.4 18 4.6 Z" fill="#F8EEFF" fill-opacity="0.95" stroke="#694AB8" stroke-width="1.7" stroke-dasharray="3.2 2.2" stroke-linecap="round" stroke-linejoin="round"/>
        <path d="M18 10.8L19.4 14.8L23.4 16.2L19.4 17.6L18 21.6L16.6 17.6L12.6 16.2L16.6 14.8L18 10.8Z" fill="#694AB8"/>
      </svg>
    </div>
  `;

  return L.divIcon({
    html,
    className: "perla-marker-wrap",
    iconSize: [width, height],
    iconAnchor: [width / 2, height - 3],
    popupAnchor: [0, -(height - 2)],
  });
}

function MapController({
  focusTarget,
  boundsPoints,
  fallbackCenter,
  fitTrigger,
  markerRefs,
}: {
  focusTarget: MapFocusTarget | null;
  boundsPoints: [number, number][];
  fallbackCenter: [number, number];
  fitTrigger: string;
  markerRefs: React.MutableRefObject<Record<string, L.Marker | null>>;
}) {
  const map = useMap();
  const prevFitRef = useRef<string>("");

  useEffect(() => {
    if (!focusTarget) return;
    map.closePopup();
    map.flyTo([focusTarget.lat, focusTarget.lng], 15, {
      duration: 0.85,
      easeLinearity: 0.25,
    });

    const timer = window.setTimeout(() => {
      const marker = markerRefs.current[`${focusTarget.kind}:${focusTarget.id}`];
      if (marker) {
        marker.openPopup();
      }
    }, 350);

    return () => window.clearTimeout(timer);
  }, [focusTarget, map, markerRefs]);

  useEffect(() => {
    if (prevFitRef.current === fitTrigger) return;
    prevFitRef.current = fitTrigger;
    if (boundsPoints.length === 0) {
      map.flyTo(fallbackCenter, 12, { duration: 0.7 });
      return;
    }

    if (boundsPoints.length === 1) {
      map.flyTo(boundsPoints[0], 14, { duration: 0.7 });
      return;
    }

    const bounds = L.latLngBounds(boundsPoints);
    map.fitBounds(bounds, {
      padding: [68, 68],
      maxZoom: 14,
      animate: true,
    });
  }, [boundsPoints, fallbackCenter, fitTrigger, map]);

  return null;
}

function FitAllButton({
  points,
  fallbackCenter,
}: {
  points: [number, number][];
  fallbackCenter: [number, number];
}) {
  const map = useMap();

  const handleFit = () => {
    if (points.length === 0) {
      map.flyTo(fallbackCenter, 12, { duration: 0.65 });
      return;
    }
    if (points.length === 1) {
      map.flyTo(points[0], 14, { duration: 0.65 });
      return;
    }
    map.fitBounds(L.latLngBounds(points), {
      padding: [68, 68],
      maxZoom: 14,
      animate: true,
    });
  };

  return (
    <button
      type="button"
      onClick={handleFit}
      title="Fit all pearls in view"
      className="pointer-events-auto inline-flex items-center gap-1.5 rounded-full border border-lilac-200 bg-white/92 px-3.5 py-1.5 text-xs font-semibold text-plum shadow-soft backdrop-blur-md transition hover:border-lavender hover:bg-lilac-50 hover:text-lavender-700"
    >
      <Compass className="h-3.5 w-3.5 text-lavender" />
      <span>Fit Map</span>
    </button>
  );
}

export default function LeafletMap({
  projectId,
  destination,
  accentHex = "#7251FF",
  activeTab,
  hotel,
  pearls,
  itinerary,
  timelyEvents,
  hiddenPearls,
  selectedDay,
  onSelectDay,
  focusTarget,
  onSelectPearl,
  onSaveHiddenPearl,
  onSaveTimelyEvent,
}: LeafletMapProps) {
  const markerRefs = useRef<Record<string, L.Marker | null>>({});
  const [copiedPopupEmbedId, setCopiedPopupEmbedId] = React.useState<
    string | null
  >(null);

  const handleCopyPopupEmbed = async (pearl: Pearl) => {
    const pasted = pearl.sourceUrl || extractFirstUrl(pearl.sourceNote);
    const html = buildPearlEmbedHtml({
      name: pearl.name,
      lat: pearl.lat,
      lng: pearl.lng,
      neighborhood: pearl.neighborhood,
      sourceUrl: pasted,
    });
    try {
      await navigator.clipboard.writeText(html);
      setCopiedPopupEmbedId(pearl.id);
      window.setTimeout(() => {
        setCopiedPopupEmbedId((prev) => (prev === pearl.id ? null : prev));
      }, 2200);
    } catch {
      window.prompt("Copy HTML embed code:", html);
    }
  };

  const showItineraryOverlay = activeTab === "itinerary" && Boolean(itinerary);
  const showEventsOverlay = activeTab === "itinerary" && timelyEvents.length > 0;
  const showHiddenOverlay =
    hiddenPearls.length > 0 &&
    (activeTab === "hidden" || !showItineraryOverlay);

  const visibleDays = useMemo(() => {
    if (!itinerary) return [];
    if (selectedDay === "all") return itinerary.days;
    return itinerary.days.filter((d) => d.dayNumber === selectedDay);
  }, [itinerary, selectedDay]);

  const fallbackCenter = useMemo(
    () => getDestinationFallbackCenter(destination),
    [destination]
  );

  const initialCenter = useMemo<[number, number]>(() => {
    if (pearls.length === 0) return fallbackCenter;
    const lat = pearls.reduce((acc, p) => acc + p.lat, 0) / pearls.length;
    const lng = pearls.reduce((acc, p) => acc + p.lng, 0) / pearls.length;
    return [lat, lng];
  }, [fallbackCenter, pearls]);

  const activeBoundsPoints = useMemo<[number, number][]>(() => {
    if (showItineraryOverlay) {
      const pts: [number, number][] = [];
      visibleDays.forEach((d) =>
        d.stops.forEach((s) => pts.push([s.lat, s.lng]))
      );
      if (pts.length > 0) return pts;
    }
    if (activeTab === "hidden" && hiddenPearls.length > 0) {
      return [
        ...pearls.map((p) => [p.lat, p.lng] as [number, number]),
        ...hiddenPearls.map((h) => [h.lat, h.lng] as [number, number]),
      ];
    }
    return pearls.map((p) => [p.lat, p.lng] as [number, number]);
  }, [activeTab, hiddenPearls, pearls, showItineraryOverlay, visibleDays]);

  const fitTrigger = useMemo(() => {
    if (showItineraryOverlay) {
      return `${projectId}-itin-${itinerary?.generatedAt}-${selectedDay}`;
    }
    if (activeTab === "hidden" && hiddenPearls.length > 0) {
      return `${projectId}-hidden-${hiddenPearls.length}`;
    }
    return `${projectId}-pearls-${pearls.length > 0 ? "ready" : "empty"}`;
  }, [
    activeTab,
    hiddenPearls.length,
    itinerary?.generatedAt,
    pearls.length,
    projectId,
    selectedDay,
    showItineraryOverlay,
  ]);

  return (
    <div className="relative h-full w-full">
      <MapContainer
        center={initialCenter}
        zoom={12}
        scrollWheelZoom={true}
        zoomControl={true}
        className="h-full w-full z-0"
      >
        <TileLayer
          attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors'
          url={
            process.env.NEXT_PUBLIC_CARTO_API_KEY
              ? `https://{s}.basemaps.cartocdn.com/rastertiles/voyager/{z}/{x}/{y}{r}.png?api_key=${process.env.NEXT_PUBLIC_CARTO_API_KEY}`
              : "https://tile.openstreetmap.org/{z}/{x}/{y}.png"
          }
          maxZoom={19}
        />

        <MapController
          focusTarget={focusTarget}
          boundsPoints={activeBoundsPoints}
          fallbackCenter={fallbackCenter}
          fitTrigger={fitTrigger}
          markerRefs={markerRefs}
        />

        {/* Hotel / Home Base Medallion (always visible across tabs) */}
        {hotel && (
          <Marker
            key="hotel-base-marker"
            position={[hotel.lat, hotel.lng]}
            icon={createHotelIcon(focusTarget?.kind === "hotel")}
            zIndexOffset={500}
            ref={(el) => {
              markerRefs.current["hotel:hotel-base"] = el;
            }}
          >
            <Popup>
              <div className="bg-butter-soft/55 p-4">
                <div className="mb-1 flex items-center gap-1.5 pr-6">
                  <span className="rounded-full bg-butter-soft px-2.5 py-0.5 text-[10px] font-bold uppercase text-butter-ink">
                    Hotel Home Base
                  </span>
                </div>
                <h3 className="font-display text-base font-semibold text-plum">
                  {hotel.name}
                </h3>
                {hotel.neighborhood && (
                  <p className="mt-0.5 text-[11px] font-semibold text-plum-700">
                    {hotel.neighborhood}
                  </p>
                )}
                {hotel.address && (
                  <p className="mt-1 text-[11px] text-plum-600">
                    {hotel.address}
                  </p>
                )}
                {hotel.notes && (
                  <p className="mt-1.5 font-hand text-[16px] text-plum-800">
                    {hotel.notes}
                  </p>
                )}
                <div className="mt-2.5 border-t border-lilac-200/70 pt-2">
                  <a
                    href={buildSinglePinGoogleMapsUrl(
                      hotel.name,
                      hotel.lat,
                      hotel.lng,
                      hotel.neighborhood || destination
                    )}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1 rounded-full bg-white px-2.5 py-1 text-[10px] font-bold text-plum shadow-soft-sm hover:bg-lilac-100"
                  >
                    <MapPin className="h-3 w-3 text-lavender" />
                    Open Hotel in Google Maps
                    <ExternalLink className="h-2.5 w-2.5 opacity-70" />
                  </a>
                </div>
              </div>
            </Popup>
          </Marker>
        )}

        {/* Mode A: Abstracted Oyster Shell Medallions */}
        {!showItineraryOverlay &&
          pearls.map((pearl) => {
            const isSelected =
              focusTarget?.kind === "pearl" && focusTarget.id === pearl.id;
            return (
              <Marker
                key={`${pearl.id}-${accentHex}`}
                position={[pearl.lat, pearl.lng]}
                icon={createPearlIcon(isSelected, accentHex)}
                ref={(el) => {
                  markerRefs.current[`pearl:${pearl.id}`] = el;
                }}
                eventHandlers={{
                  click: () => onSelectPearl(pearl),
                }}
              >
                <Popup>
                  <div className="p-4">
                    <div className="mb-1.5 flex items-center gap-1.5 pr-6">
                      <span className="inline-flex items-center rounded-full bg-lilac-100 px-2.5 py-0.5 text-[11px] font-semibold text-lavender-700">
                        {pearl.category}
                      </span>
                      <span className="text-[11px] font-medium text-plum-600">
                        {pearl.neighborhood}
                      </span>
                    </div>
                    <h3 className="font-pearl text-[22px] font-normal italic leading-tight text-plum">
                      {pearl.name}
                    </h3>
                    <p className="mt-1.5 text-xs leading-relaxed text-plum-700">
                      {pearl.summary}
                    </p>
                    <div className="mt-3 flex flex-wrap items-center gap-1.5">
                      <span className="inline-flex items-center gap-1 rounded-full bg-lilac-50 px-2.5 py-0.5 font-mono text-[10px] font-medium text-plum-700">
                        <Clock className="h-3 w-3 text-lavender" />
                        {pearl.estimatedDurationMins}m
                      </span>
                      {pearl.vibeTags.slice(0, 3).map((tag) => (
                        <span
                          key={tag}
                          className="rounded-full border border-lilac-200 bg-white px-2 py-0.5 text-[10px] font-medium text-plum-600"
                        >
                          {tag}
                        </span>
                      ))}
                    </div>

                    {(() => {
                      const mapsUrl = buildSinglePinGoogleMapsUrl(
                        pearl.name,
                        pearl.lat,
                        pearl.lng,
                        pearl.neighborhood || destination
                      );
                      const pastedUrl =
                        pearl.sourceUrl || extractFirstUrl(pearl.sourceNote);
                      const isCopied = copiedPopupEmbedId === pearl.id;

                      return (
                        <div className="mt-3 flex flex-wrap items-center gap-1.5 border-t border-lilac-100 pt-2.5">
                          <a
                            href={mapsUrl}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="inline-flex items-center gap-1 rounded-full bg-lilac-100 px-2.5 py-1 text-[10px] font-bold text-plum hover:bg-lilac-200"
                          >
                            <MapPin className="h-3 w-3 text-lavender" />
                            Google Maps
                            <ExternalLink className="h-2.5 w-2.5 opacity-70" />
                          </a>
                          {pastedUrl && (
                            <a
                              href={pastedUrl}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="inline-flex items-center gap-1 rounded-full bg-rose-soft/75 px-2.5 py-1 text-[10px] font-bold text-rose-ink hover:bg-rose-soft"
                            >
                              <Link2 className="h-3 w-3" />
                              {getSourceLinkLabel(pastedUrl)}
                              <ExternalLink className="h-2.5 w-2.5 opacity-70" />
                            </a>
                          )}
                          <button
                            type="button"
                            onClick={() => handleCopyPopupEmbed(pearl)}
                            className={`inline-flex items-center gap-1 rounded-full border px-2.5 py-1 text-[10px] font-bold transition ${
                              isCopied
                                ? "border-matcha-ink/30 bg-matcha-soft text-matcha-ink"
                                : "border-lilac-200 bg-white text-plum-600 hover:border-lavender hover:text-plum"
                            }`}
                          >
                            {isCopied ? (
                              <>
                                <Check className="h-3 w-3" />
                                Copied
                              </>
                            ) : (
                              <>
                                <Code2 className="h-3 w-3 text-lavender" />
                                Embed
                              </>
                            )}
                          </button>
                        </div>
                      );
                    })()}
                  </div>
                </Popup>
              </Marker>
            );
          })}

        {/* Mode B: Itinerary Route Polylines + Soft Numbered Day Markers */}
        {showItineraryOverlay &&
          visibleDays.map((day) => {
            const color = getDayColor(day.dayNumber);
            const positions = day.stops.map(
              (s) => [s.lat, s.lng] as [number, number]
            );
            return (
              <React.Fragment key={`day-layer-${day.dayNumber}`}>
                {positions.length >= 2 && (
                  <Polyline
                    positions={positions}
                    pathOptions={{
                      color,
                      weight: 3.5,
                      opacity: 0.85,
                      dashArray: "8 9",
                      lineCap: "round",
                    }}
                  />
                )}
                {day.stops.map((stop, idx) => {
                  const stopKey = `${day.dayNumber}-${stop.pearlId}-${idx}`;
                  const isSelected =
                    focusTarget?.kind === "stop" && focusTarget.id === stopKey;
                  return (
                    <Marker
                      key={stopKey}
                      position={[stop.lat, stop.lng]}
                      icon={createDayStopIcon(
                        day.dayNumber,
                        idx + 1,
                        isSelected
                      )}
                      ref={(el) => {
                        markerRefs.current[`stop:${stopKey}`] = el;
                      }}
                    >
                      <Popup>
                        <div className="p-4">
                          <div className="mb-1.5 flex items-center gap-2 pr-6">
                            <span
                              className="inline-flex items-center rounded-full px-2.5 py-0.5 font-mono text-[10px] font-medium text-white"
                              style={{ backgroundColor: color }}
                            >
                              Day {day.dayNumber} · #{idx + 1}
                            </span>
                            <span className="rounded-full bg-lilac-100 px-2 py-0.5 text-[10.5px] font-semibold text-lavender-700">
                              {formatStopHighlight(stop, idx, day.stops.length)}
                            </span>
                          </div>
                          <h3 className="font-display text-base font-medium leading-snug text-plum">
                            {stop.name}
                          </h3>
                          <p className="mt-1 text-[11px] font-medium text-plum-600">
                            {stop.neighborhood} · {stop.dwellMins} min
                          </p>
                          <p className="mt-2 rounded-2xl bg-lilac-50 px-3 py-2 text-xs leading-relaxed text-plum-700">
                            {stop.tip}
                          </p>
                          <p className="mt-2 text-[11px] text-plum-600">
                            <span className="font-semibold text-plum">
                              Transit:
                            </span>{" "}
                            {stop.transitNote}
                          </p>
                        </div>
                      </Popup>
                    </Marker>
                  );
                })}
              </React.Fragment>
            );
          })}

        {/* Mode B2: Timely Events & Special Exhibitions Markers */}
        {showEventsOverlay &&
          timelyEvents.map((ev) => {
            const isSelected =
              focusTarget?.kind === "event" && focusTarget.id === ev.id;
            return (
              <Marker
                key={ev.id}
                position={[ev.lat, ev.lng]}
                icon={createTimelyEventIcon(isSelected)}
                ref={(el) => {
                  markerRefs.current[`event:${ev.id}`] = el;
                }}
              >
                <Popup>
                  <div className="bg-pearl-blush p-4">
                    <div className="mb-1.5 flex items-center gap-1.5 pr-6">
                      <span className="inline-flex items-center gap-1 rounded-full bg-white/90 px-2.5 py-0.5 text-[10px] font-semibold text-rose-ink">
                        <Ticket className="h-3 w-3 text-rose-accent" />
                        {ev.category}
                      </span>
                    </div>
                    <h3 className="font-display text-base font-medium leading-snug text-plum">
                      {ev.title}
                    </h3>
                    <p className="mt-1 text-[11px] font-medium text-plum-700">
                      {ev.venue} · {ev.neighborhood}
                    </p>
                    <p className="mt-0.5 font-mono text-[10px] text-plum-600">
                      {ev.dateWindow}
                    </p>
                    <p className="mt-2 text-xs leading-relaxed text-plum-700">
                      {ev.summary}
                    </p>
                    <button
                      type="button"
                      onClick={() => onSaveTimelyEvent(ev)}
                      className="mt-3 flex w-full items-center justify-center gap-1.5 rounded-full bg-lavender px-3 py-2 text-xs font-semibold text-white shadow-soft-sm transition hover:bg-lavender-700"
                    >
                      <Plus className="h-3.5 w-3.5" />
                      Pin Event as Pearl
                    </button>
                  </div>
                </Popup>
              </Marker>
            );
          })}

        {/* Mode C: Soft Iridescent Along-the-Way Sparkle Markers */}
        {showHiddenOverlay &&
          hiddenPearls.map((hidden) => {
            const isSelected =
              focusTarget?.kind === "hidden" && focusTarget.id === hidden.id;
            return (
              <Marker
                key={hidden.id}
                position={[hidden.lat, hidden.lng]}
                icon={createHiddenPearlIcon(isSelected)}
                ref={(el) => {
                  markerRefs.current[`hidden:${hidden.id}`] = el;
                }}
              >
                <Popup>
                  <div className="bg-pearl-mist p-4">
                    <div className="mb-1.5 flex items-center gap-1.5 pr-6">
                      <span className="inline-flex items-center gap-1 rounded-full bg-white/85 px-2.5 py-0.5 text-[10px] font-semibold text-lavender-700">
                        <Sparkles className="h-3 w-3 text-lavender" />
                        Along the Way
                      </span>
                      <span className="text-[11px] font-medium text-plum-700">
                        {hidden.neighborhood}
                      </span>
                    </div>
                    <h3 className="font-display text-base font-medium leading-snug text-plum">
                      {hidden.name}
                    </h3>
                    {hidden.alongTheWayNote && (
                      <p className="mt-1 text-[11px] font-medium text-matcha-ink">
                        {hidden.alongTheWayNote}
                      </p>
                    )}
                    <p className="mt-1.5 text-xs leading-relaxed text-plum-700">
                      {hidden.summary}
                    </p>
                    <p className="mt-2 rounded-2xl bg-white/80 px-2.5 py-1.5 text-[11px] italic text-plum-700">
                      “{hidden.whyYouWillLoveIt}”
                    </p>
                    <button
                      type="button"
                      onClick={() => onSaveHiddenPearl(hidden)}
                      className="mt-3 flex w-full items-center justify-center gap-1.5 rounded-full bg-lavender px-3 py-2 text-xs font-semibold text-white shadow-soft-sm transition hover:bg-lavender-700"
                    >
                      <Plus className="h-3.5 w-3.5" />
                      Save as Pearl
                    </button>
                  </div>
                </Popup>
              </Marker>
            );
          })}

        {/* Bottom-right floating Fit Map button */}
        <div className="pointer-events-none absolute bottom-7 right-3 z-[400]">
          <FitAllButton
            points={activeBoundsPoints}
            fallbackCenter={fallbackCenter}
          />
        </div>
      </MapContainer>

      {/* Top-center Floating Day Filter Pills */}
      {showItineraryOverlay && itinerary && (
        <div className="pointer-events-none absolute inset-x-4 top-4 z-[450] flex justify-center">
          <div className="pointer-events-auto flex max-w-full items-center gap-1.5 overflow-x-auto rounded-full border border-lilac-200 bg-white/92 p-1.5 shadow-soft backdrop-blur-md">
            <button
              type="button"
              onClick={() => onSelectDay("all")}
              className={`shrink-0 rounded-full px-3.5 py-1.5 text-xs font-semibold transition ${
                selectedDay === "all"
                  ? "bg-plum text-white shadow-soft-sm"
                  : "text-plum-700 hover:bg-lilac-100"
              }`}
            >
              All Days
            </button>
            {itinerary.days.map((day) => {
              const color = getDayColor(day.dayNumber);
              const isActive = selectedDay === day.dayNumber;
              return (
                <button
                  key={day.dayNumber}
                  type="button"
                  onClick={() => onSelectDay(day.dayNumber)}
                  className={`inline-flex shrink-0 items-center gap-1.5 rounded-full px-3 py-1.5 text-xs font-semibold transition ${
                    isActive
                      ? "text-white shadow-soft-sm"
                      : "text-plum-700 hover:bg-lilac-100"
                  }`}
                  style={isActive ? { backgroundColor: color } : undefined}
                >
                  <span
                    className="h-2 w-2 rounded-full"
                    style={{
                      backgroundColor: isActive ? "#FFFFFF" : color,
                    }}
                  />
                  Day {day.dayNumber}
                </button>
              );
            })}
          </div>
        </div>
      )}

      {/* Subtle Floating Map Pin Counter (tucked neatly beside zoom controls so top-right hosts the Perla Bookmark) */}
      {!showItineraryOverlay && (
        <div className="pointer-events-none absolute left-14 top-3.5 z-[450] hidden items-center gap-2 rounded-full border border-lilac-200 bg-paper-cream/95 px-3.5 py-1.5 text-xs font-medium text-plum-700 shadow-soft backdrop-blur-md sm:flex">
          <MapPin className="h-3.5 w-3.5 text-lavender" />
          <span>
            <strong className="font-semibold text-plum">{pearls.length}</strong>{" "}
            {pearls.length === 1 ? "pearl" : "pearls"}
          </span>
          {hiddenPearls.length > 0 && (
            <>
              <span className="text-lilac-300">·</span>
              <span className="inline-flex items-center gap-1 text-lavender-700">
                <Sparkles className="h-3 w-3" />
                <strong>{hiddenPearls.length}</strong> along way
              </span>
            </>
          )}
        </div>
      )}

      {/* Gentle Empty Map Nudge for brand-new Travel Projects */}
      {pearls.length === 0 && (
        <div className="pointer-events-none absolute bottom-10 left-1/2 z-[450] -translate-x-1/2">
          <div className="rounded-2xl border border-lilac-200 bg-white/92 px-4 py-2.5 text-center shadow-soft backdrop-blur-md">
            <p className="font-display text-sm font-medium text-plum">
              Fresh Canvas · {destination}
            </p>
            <p className="text-[11px] text-plum-600">
              Shuck your first spot on the left to add Pearl #1
            </p>
          </div>
        </div>
      )}
    </div>
  );
}
