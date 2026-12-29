"use client";

import React, { useCallback, useEffect, useMemo, useRef, useState } from "react";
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
  ArrowUpDown,
  Car,
  Clock,
  Compass,
  ExternalLink,
  Footprints,
  Globe,
  Layers,
  Link2,
  Loader2,
  MapPin,
  Navigation,
  NotebookPen,
  Plus,
  Sparkles,
  Ticket,
  TrainFront,
  X,
} from "lucide-react";
import {
  ActiveTab,
  getDayColor,
  HiddenPearl,
  HotelStay,
  ItineraryPlan,
  Pearl,
  TimelyEvent,
  TravelMode,
} from "@/types/perla";
import { formatStopHighlight } from "@/lib/itineraryEditor";
import {
  buildSinglePinGoogleMapsUrl,
  extractFirstUrl,
  getSourceLinkLabel,
} from "@/lib/exportTrip";
import {
  buildGoogleMapsDirectionsUrl,
  DirectionsRouteResult,
  estimateLegTravel,
  findNearestStation,
  getDestinationTransitProfile,
  TransitStation,
} from "@/lib/transitGuide";
import { getDirectionsApi } from "@/lib/apiClient";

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
  onOpenPearlDetail?: (pearl: Pearl) => void;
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

function createStationIcon(station: TransitStation): L.DivIcon {
  const shortName = station.name.replace(/\s*Sta\.?$/i, "").replace(/\s*Metro$/i, "");
  const html = `
    <div style="
      display:inline-flex;
      align-items:center;
      gap:4px;
      padding:2px 7px 2px 4px;
      border-radius:9999px;
      background:rgba(255,253,249,0.94);
      border:1.5px solid ${station.lineColor};
      box-shadow:0 3px 10px -2px rgba(38,22,62,0.18);
      white-space:nowrap;
      font-family:'Plus Jakarta Sans',system-ui,sans-serif;
      font-size:10px;
      font-weight:700;
      color:#26163E;
      transform:translate(-50%,-50%);
    ">
      <span style="
        width:14px;
        height:14px;
        border-radius:9999px;
        background:${station.lineColor};
        color:#FFFFFF;
        display:inline-flex;
        align-items:center;
        justify-content:center;
        font-size:8.5px;
        font-weight:800;
        flex-shrink:0;
      ">M</span>
      <span>${shortName}</span>
    </div>
  `;

  return L.divIcon({
    html,
    className: "perla-marker-wrap",
    iconSize: [0, 0],
    iconAnchor: [0, 0],
    popupAnchor: [0, -14],
  });
}

function RouteBoundsFitter({
  polyline,
}: {
  polyline: [number, number][] | null;
}) {
  const map = useMap();
  useEffect(() => {
    if (!polyline || polyline.length < 2) return;
    if (!isMapContainerVisible(map)) return;
    try {
      map.fitBounds(L.latLngBounds(polyline), {
        padding: [80, 80],
        maxZoom: 15,
        animate: true,
      });
    } catch {
      // ignore invalid bounds
    }
  }, [polyline, map]);
  return null;
}

function isMapContainerVisible(map: L.Map): boolean {
  try {
    const el = map.getContainer();
    if (!el || el.offsetWidth === 0 || el.offsetHeight === 0) return false;
    map.invalidateSize(false);
    const size = map.getSize();
    return size.x > 0 && size.y > 0;
  } catch {
    return false;
  }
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
  const pendingFocusRef = useRef<MapFocusTarget | null>(null);
  const pendingFitRef = useRef<boolean>(false);

  const applyFocus = useCallback(
    (target: MapFocusTarget) => {
      if (!isMapContainerVisible(map)) {
        pendingFocusRef.current = target;
        return;
      }
      pendingFocusRef.current = null;
      try {
        map.closePopup();
        map.flyTo([target.lat, target.lng], 15, {
          duration: 0.85,
          easeLinearity: 0.25,
        });
      } catch {
        // Ignore transient Leaflet animation errors
      }
    },
    [map]
  );

  const applyBounds = useCallback(() => {
    if (!isMapContainerVisible(map)) {
      pendingFitRef.current = true;
      return;
    }
    pendingFitRef.current = false;
    try {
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
    } catch {
      // Ignore invalid or transient Leaflet bounds errors
    }
  }, [boundsPoints, fallbackCenter, map]);

  useEffect(() => {
    if (!focusTarget) return;
    applyFocus(focusTarget);

    const timer = window.setTimeout(() => {
      if (!isMapContainerVisible(map)) return;
      const marker = markerRefs.current[`${focusTarget.kind}:${focusTarget.id}`];
      if (marker) {
        try {
          marker.openPopup();
        } catch {
          // Ignore popup errors while hidden
        }
      }
    }, 350);

    return () => window.clearTimeout(timer);
  }, [focusTarget, applyFocus, map, markerRefs]);

  useEffect(() => {
    if (prevFitRef.current === fitTrigger) return;
    prevFitRef.current = fitTrigger;
    applyBounds();
  }, [fitTrigger, applyBounds]);

  // When switching from Plan to Map on mobile, invalidate size and apply any pending focus/bounds
  useEffect(() => {
    const onResize = () => {
      if (!isMapContainerVisible(map)) return;
      if (pendingFocusRef.current) {
        const target = pendingFocusRef.current;
        applyFocus(target);
        window.setTimeout(() => {
          const marker = markerRefs.current[`${target.kind}:${target.id}`];
          if (marker) {
            try {
              marker.openPopup();
            } catch {
              // ignore
            }
          }
        }, 380);
      } else if (pendingFitRef.current) {
        applyBounds();
      }
    };
    window.addEventListener("resize", onResize);
    return () => window.removeEventListener("resize", onResize);
  }, [map, applyFocus, applyBounds, markerRefs]);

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
    if (!isMapContainerVisible(map)) return;
    try {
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
    } catch {
      // Ignore transient bounds errors
    }
  };

  return (
    <button
      type="button"
      onClick={handleFit}
      title="Fit all pearls in view"
      className="pointer-events-auto inline-flex items-center gap-1.5 rounded-full border border-lilac-200 bg-white/95 px-3 py-1.5 text-xs font-semibold text-plum shadow-soft backdrop-blur-md transition hover:border-lavender hover:bg-lilac-50 hover:text-lavender-700 sm:px-3.5"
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
  onOpenPearlDetail,
  onSaveHiddenPearl,
  onSaveTimelyEvent,
}: LeafletMapProps) {
  const markerRefs = useRef<Record<string, L.Marker | null>>({});

  const transitProfile = useMemo(
    () => getDestinationTransitProfile(destination, pearls),
    [destination, pearls]
  );

  const [mapStyle, setMapStyle] = useState<"voyager" | "paper">("voyager");
  const [travelMode, setTravelMode] = useState<TravelMode>(
    transitProfile.recommendedMode
  );
  const [showStations, setShowStations] = useState<boolean>(
    transitProfile.recommendedMode === "subway" &&
      transitProfile.stations.length > 0
  );
  const [navOpen, setNavOpen] = useState(false);
  const [originId, setOriginId] = useState<string>("");
  const [destId, setDestId] = useState<string>("");
  const [activeRoute, setActiveRoute] = useState<DirectionsRouteResult | null>(
    null
  );
  const [loadingRoute, setLoadingRoute] = useState(false);

  // Reset travel mode & station visibility when switching trips
  useEffect(() => {
    setTravelMode(transitProfile.recommendedMode);
    setShowStations(
      transitProfile.recommendedMode === "subway" &&
        transitProfile.stations.length > 0
    );
    setNavOpen(false);
    setActiveRoute(null);
  }, [projectId, transitProfile.recommendedMode, transitProfile.stations.length]);

  const navPoints = useMemo(() => {
    const pts: {
      id: string;
      label: string;
      lat: number;
      lng: number;
      neighborhood?: string;
    }[] = [];
    if (hotel) {
      pts.push({
        id: "hotel",
        label: `Hotel · ${hotel.name}`,
        lat: hotel.lat,
        lng: hotel.lng,
        neighborhood: hotel.neighborhood,
      });
    }
    pearls.forEach((p) => {
      pts.push({
        id: p.id,
        label: p.name,
        lat: p.lat,
        lng: p.lng,
        neighborhood: p.neighborhood,
      });
    });
    return pts;
  }, [hotel, pearls]);

  useEffect(() => {
    if (navPoints.length === 0) return;
    if (!originId || !navPoints.some((p) => p.id === originId)) {
      setOriginId(navPoints[0].id);
    }
    if (
      !destId ||
      !navPoints.some((p) => p.id === destId) ||
      destId === originId
    ) {
      const nextDest = navPoints.find((p) => p.id !== (originId || navPoints[0].id));
      if (nextDest) setDestId(nextDest.id);
    }
  }, [navPoints, originId, destId]);

  // Fetch real route polyline & timing whenever navigator is open
  useEffect(() => {
    if (!navOpen || !originId || !destId || originId === destId) {
      setActiveRoute(null);
      return;
    }
    const orig = navPoints.find((p) => p.id === originId);
    const dest = navPoints.find((p) => p.id === destId);
    if (!orig || !dest) return;

    let cancelled = false;
    setLoadingRoute(true);
    getDirectionsApi({
      origin: { lat: orig.lat, lng: orig.lng, name: orig.label },
      destination: { lat: dest.lat, lng: dest.lng, name: dest.label },
      mode: travelMode,
      city: destination,
    })
      .then((res) => {
        if (!cancelled) setActiveRoute(res.route);
      })
      .catch(() => {
        if (!cancelled) setActiveRoute(null);
      })
      .finally(() => {
        if (!cancelled) setLoadingRoute(false);
      });

    return () => {
      cancelled = true;
    };
  }, [navOpen, originId, destId, travelMode, destination, navPoints]);

  const handleRouteToPearl = (pearl: Pearl) => {
    const fallbackOrigin =
      hotel
        ? "hotel"
        : navPoints.find((p) => p.id !== pearl.id)?.id || navPoints[0]?.id || "";
    if (fallbackOrigin && fallbackOrigin !== pearl.id) {
      setOriginId(fallbackOrigin);
      setDestId(pearl.id);
      setNavOpen(true);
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

  const itineraryModeSummary = useMemo(() => {
    if (!showItineraryOverlay || visibleDays.length === 0) return null;
    let totalMins = 0;
    let totalKm = 0;
    let legs = 0;
    visibleDays.forEach((day) => {
      for (let i = 1; i < day.stops.length; i++) {
        const leg = estimateLegTravel(
          day.stops[i - 1],
          day.stops[i],
          travelMode,
          destination
        );
        totalMins += leg.durationMins;
        totalKm += leg.distanceKm;
        legs += 1;
      }
    });
    if (legs === 0) return null;
    return {
      legs,
      totalMins,
      totalKm: Number(totalKm.toFixed(1)),
    };
  }, [showItineraryOverlay, visibleDays, travelMode, destination]);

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

  const hasCartoKey = Boolean(process.env.NEXT_PUBLIC_CARTO_API_KEY?.trim());
  const cartoKey = process.env.NEXT_PUBLIC_CARTO_API_KEY?.trim() || "";
  const editorialUrl = hasCartoKey
    ? `https://{s}.basemaps.cartocdn.com/rastertiles/voyager/{z}/{x}/{y}{r}.png?api_key=${cartoKey}`
    : "https://server.arcgisonline.com/ArcGIS/rest/services/World_Topo_Map/MapServer/tile/{z}/{y}/{x}";
  const paperBaseUrl = hasCartoKey
    ? `https://{s}.basemaps.cartocdn.com/light_all/{z}/{x}/{y}{r}.png?api_key=${cartoKey}`
    : "https://server.arcgisonline.com/ArcGIS/rest/services/Canvas/World_Light_Gray_Base/MapServer/tile/{z}/{y}/{x}";
  const paperRefUrl =
    "https://server.arcgisonline.com/ArcGIS/rest/services/Canvas/World_Light_Gray_Reference/MapServer/tile/{z}/{y}/{x}";

  const activeOriginPt = navPoints.find((p) => p.id === originId);
  const activeDestPt = navPoints.find((p) => p.id === destId);

  return (
    <div className="relative h-full w-full">
      <MapContainer
        center={initialCenter}
        zoom={12}
        scrollWheelZoom={true}
        zoomControl={true}
        className="h-full w-full z-0"
      >
        {mapStyle === "voyager" ? (
          <TileLayer
            key="editorial-tiles"
            attribution={
              hasCartoKey
                ? '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> &copy; <a href="https://carto.com/attributions">CARTO</a>'
                : "Tiles &copy; Esri — World Street &amp; Topo"
            }
            url={editorialUrl}
            {...(hasCartoKey ? { subdomains: "abcd" } : {})}
            maxZoom={19}
          />
        ) : (
          <>
            <TileLayer
              key="paper-base-tiles"
              attribution={
                hasCartoKey
                  ? '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> &copy; <a href="https://carto.com/attributions">CARTO</a>'
                  : "Tiles &copy; Esri — Light Gray Canvas"
              }
              url={paperBaseUrl}
              {...(hasCartoKey ? { subdomains: "abcd" } : {})}
              maxZoom={16}
            />
            {!hasCartoKey && (
              <TileLayer
                key="paper-ref-tiles"
                url={paperRefUrl}
                maxZoom={16}
                opacity={0.9}
              />
            )}
          </>
        )}

        <MapController
          focusTarget={focusTarget}
          boundsPoints={activeBoundsPoints}
          fallbackCenter={fallbackCenter}
          fitTrigger={fitTrigger}
          markerRefs={markerRefs}
        />

        <RouteBoundsFitter polyline={activeRoute?.polyline || null} />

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
                      const nearSt = findNearestStation(
                        pearl.lat,
                        pearl.lng,
                        destination
                      );
                      return nearSt ? (
                        <div className="mt-2 inline-flex items-center gap-1.5 rounded-full border border-lilac-200/80 bg-paper-cream px-2.5 py-0.5 text-[10px] font-semibold text-plum-700">
                          <span
                            className="h-2 w-2 rounded-full"
                            style={{ backgroundColor: nearSt.station.lineColor }}
                          />
                          <span>
                            {nearSt.station.name} · {nearSt.walkMins}m walk
                          </span>
                        </div>
                      ) : null;
                    })()}

                    {(() => {
                      const mapsUrl = buildSinglePinGoogleMapsUrl(
                        pearl.name,
                        pearl.lat,
                        pearl.lng,
                        pearl.neighborhood || destination
                      );
                      const websiteUrl = pearl.websiteUrl?.trim() || undefined;
                      const pastedUrl =
                        pearl.sourceUrl || extractFirstUrl(pearl.sourceNote);
                      const showPastedUrl =
                        pastedUrl && pastedUrl !== websiteUrl
                          ? pastedUrl
                          : undefined;

                      return (
                        <div className="mt-3 flex flex-wrap items-center gap-1.5 border-t border-lilac-100 pt-2.5">
                          {onOpenPearlDetail && (
                            <button
                              type="button"
                              onClick={() => onOpenPearlDetail(pearl)}
                              className="inline-flex items-center gap-1 rounded-full bg-lavender px-2.5 py-1 text-[10px] font-bold text-white shadow-soft-sm transition hover:bg-lavender-700"
                            >
                              <NotebookPen className="h-3 w-3" />
                              Card &amp; Notes
                            </button>
                          )}
                          {navPoints.length >= 2 && (
                            <button
                              type="button"
                              onClick={() => handleRouteToPearl(pearl)}
                              className="inline-flex items-center gap-1 rounded-full bg-matcha-soft px-2.5 py-1 text-[10px] font-bold text-matcha-ink transition hover:brightness-95"
                            >
                              <Navigation className="h-3 w-3" />
                              Route Here
                            </button>
                          )}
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
                          {websiteUrl && (
                            <a
                              href={websiteUrl}
                              target="_blank"
                              rel="noopener noreferrer"
                              title={websiteUrl}
                              className="inline-flex items-center gap-1 rounded-full border border-lilac-200 bg-white px-2.5 py-1 text-[10px] font-bold text-plum-700 hover:border-lavender hover:bg-lilac-50 hover:text-lavender-700"
                            >
                              <Globe className="h-3 w-3 text-lavender" />
                              Official Website
                              <ExternalLink className="h-2.5 w-2.5 opacity-70" />
                            </a>
                          )}
                          {showPastedUrl && (
                            <a
                              href={showPastedUrl}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="inline-flex items-center gap-1 rounded-full bg-rose-soft/75 px-2.5 py-1 text-[10px] font-bold text-rose-ink hover:bg-rose-soft"
                            >
                              <Link2 className="h-3 w-3" />
                              {getSourceLinkLabel(showPastedUrl)}
                              <ExternalLink className="h-2.5 w-2.5 opacity-70" />
                            </a>
                          )}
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

        {/* Subway / Metro Station Pills Overlay */}
        {showStations &&
          transitProfile.stations.map((station) => (
            <Marker
              key={`station-${station.name}`}
              position={[station.lat, station.lng]}
              icon={createStationIcon(station)}
              zIndexOffset={-120}
            >
              <Popup>
                <div className="p-3.5">
                  <div className="mb-1 flex items-center gap-1.5 pr-5">
                    <span
                      className="inline-flex h-4 w-4 items-center justify-center rounded-full text-[9px] font-bold text-white"
                      style={{ backgroundColor: station.lineColor }}
                    >
                      M
                    </span>
                    <span className="text-[10px] font-bold uppercase tracking-wider text-plum-600">
                      Transit Hub
                    </span>
                  </div>
                  <h4 className="font-display text-base font-medium text-plum">
                    {station.name}
                  </h4>
                  <p className="mt-0.5 text-[11px] font-semibold text-plum-600">
                    {station.line}
                  </p>
                </div>
              </Popup>
            </Marker>
          ))}

        {/* Live Point-to-Point Navigation Route Polyline */}
        {activeRoute && activeRoute.polyline.length >= 2 && (
          <>
            {/* Soft white halo underneath so route pops clearly over streets */}
            <Polyline
              positions={activeRoute.polyline}
              pathOptions={{
                color: "#FFFFFF",
                weight: 9,
                opacity: 0.9,
                lineCap: "round",
                lineJoin: "round",
              }}
            />
            <Polyline
              positions={activeRoute.polyline}
              pathOptions={{
                color:
                  activeRoute.mode === "subway"
                    ? activeRoute.transitLineColor || "#7251FF"
                    : activeRoute.mode === "drive"
                      ? "#F97E58"
                      : "#2B9E68",
                weight: 4.8,
                opacity: 0.95,
                dashArray:
                  activeRoute.mode === "walk"
                    ? "2 8"
                    : activeRoute.mode === "subway"
                      ? "10 6"
                      : undefined,
                lineCap: "round",
                lineJoin: "round",
              }}
            />
          </>
        )}

        {/* Floating Map Style + Fit Map buttons (top-right on mobile so they never collide with bottom nav dock) */}
        <div
          className={`pointer-events-none absolute right-3 z-[400] flex items-center gap-1.5 lg:bottom-7 lg:top-auto ${
            showItineraryOverlay && itinerary ? "top-16" : "top-3"
          }`}
        >
          <button
            type="button"
            onClick={() =>
              setMapStyle((prev) => (prev === "voyager" ? "paper" : "voyager"))
            }
            title={
              mapStyle === "voyager"
                ? "Switch to Minimal Paper map style"
                : "Switch to Pastel Editorial map style"
            }
            className="pointer-events-auto inline-flex items-center gap-1.5 rounded-full border border-lilac-200 bg-white/95 px-3 py-1.5 text-xs font-semibold text-plum shadow-soft backdrop-blur-md transition hover:border-lavender hover:bg-lilac-50 hover:text-lavender-700"
          >
            <Layers className="h-3.5 w-3.5 text-lavender" />
            <span>{mapStyle === "voyager" ? "Editorial" : "Paper"}</span>
          </button>
          <FitAllButton
            points={activeBoundsPoints}
            fallbackCenter={fallbackCenter}
          />
        </div>
      </MapContainer>

      {/* Top-center Floating Day Filter Pills */}
      {showItineraryOverlay && itinerary && (
        <div className="pointer-events-none absolute inset-x-3 top-3 z-[450] flex justify-center lg:inset-x-4 lg:top-4">
          <div className="no-scrollbar pointer-events-auto flex max-w-full items-center gap-1.5 overflow-x-auto rounded-full border border-lilac-200 bg-white/95 p-1.5 shadow-soft backdrop-blur-md">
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

      {/* Subtle Floating Map Pin Counter (tucked neatly beside zoom controls on desktop, top-left on mobile) */}
      {!showItineraryOverlay && (
        <div className="pointer-events-none absolute left-3 top-3 z-[450] flex items-center gap-1.5 rounded-full border border-lilac-200 bg-paper-cream/95 px-3 py-1.5 text-[11px] font-medium text-plum-700 shadow-soft backdrop-blur-md lg:left-14 lg:top-3.5 lg:gap-2 lg:px-3.5 lg:text-xs">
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
                <strong>{hiddenPearls.length}</strong>{" "}
                <span className="hidden sm:inline">along way</span>
              </span>
            </>
          )}
        </div>
      )}

      {/* Bottom Walk / Subway / Drive Navigation Dock */}
      {pearls.length > 0 && (
        <div className="pointer-events-none absolute bottom-3 left-3 right-3 z-[450] flex flex-col items-start gap-2 lg:bottom-5 lg:right-auto">
          {/* Expandable Point-to-Point Route Navigator Drawer */}
          {navOpen && navPoints.length >= 2 && (
            <div className="pointer-events-auto w-full rounded-2xl border border-lilac-200 bg-paper-cream/98 p-3 shadow-soft-hover backdrop-blur-md sm:w-[340px]">
              <div className="mb-2 flex items-center justify-between gap-2">
                <span className="inline-flex items-center gap-1.5 text-[11px] font-bold text-plum">
                  <Navigation className="h-3.5 w-3.5 text-lavender" />
                  Route Preview ({travelMode === "walk" ? "Walking" : travelMode === "subway" ? "Subway / Transit" : "Driving"})
                </span>
                <button
                  type="button"
                  onClick={() => {
                    setNavOpen(false);
                    setActiveRoute(null);
                  }}
                  aria-label="Close route navigator"
                  className="rounded-full p-1.5 text-plum-500 transition hover:bg-lilac-100 hover:text-plum"
                >
                  <X className="h-3.5 w-3.5" />
                </button>
              </div>

              <div className="flex items-center gap-1.5">
                <div className="min-w-0 flex-1 space-y-1.5">
                  <select
                    aria-label="Route origin"
                    value={originId}
                    onChange={(e) => setOriginId(e.target.value)}
                    className="perla-compact-control w-full rounded-xl border border-lilac-200 bg-white px-2.5 py-2 text-xs font-medium text-plum focus:border-lavender focus:outline-none"
                  >
                    {navPoints.map((pt) => (
                      <option key={pt.id} value={pt.id}>
                        From: {pt.label}
                      </option>
                    ))}
                  </select>
                  <select
                    aria-label="Route destination"
                    value={destId}
                    onChange={(e) => setDestId(e.target.value)}
                    className="perla-compact-control w-full rounded-xl border border-lilac-200 bg-white px-2.5 py-2 text-xs font-medium text-plum focus:border-lavender focus:outline-none"
                  >
                    {navPoints.map((pt) => (
                      <option key={pt.id} value={pt.id}>
                        To: {pt.label}
                      </option>
                    ))}
                  </select>
                </div>

                <button
                  type="button"
                  onClick={() => {
                    const prevOrig = originId;
                    setOriginId(destId);
                    setDestId(prevOrig);
                  }}
                  title="Swap origin and destination"
                  className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl border border-lilac-200 bg-white text-plum-600 transition hover:border-lavender hover:text-lavender"
                >
                  <ArrowUpDown className="h-3.5 w-3.5" />
                </button>
              </div>

              {/* Live Calculated Route Result */}
              <div className="mt-2.5 rounded-xl border border-lilac-200/80 bg-white px-3 py-2">
                {loadingRoute ? (
                  <div className="flex items-center gap-1.5 text-[11px] text-plum-600">
                    <Loader2 className="h-3.5 w-3.5 animate-spin text-lavender" />
                    Calculating {travelMode} route…
                  </div>
                ) : activeRoute ? (
                  <div className="space-y-1.5">
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-xs font-bold text-plum">
                        {activeRoute.summary}
                      </span>
                      <span className="shrink-0 rounded-full bg-lilac-100 px-2 py-0.5 font-mono text-[9.5px] font-semibold text-lavender-700">
                        {activeRoute.provider === "google"
                          ? "Google"
                          : activeRoute.provider === "osrm"
                            ? "Street Route"
                            : activeRoute.provider === "transit-corridor"
                              ? "Station Line"
                              : "Est."}
                      </span>
                    </div>
                    {activeRoute.originStation &&
                      activeRoute.destinationStation && (
                        <p className="text-[10.5px] leading-snug text-plum-600">
                          Walk {activeRoute.walkToStationMins}m →{" "}
                          <strong className="text-plum">
                            {activeRoute.originStation.name}
                          </strong>{" "}
                          →{" "}
                          <strong className="text-plum">
                            {activeRoute.destinationStation.name}
                          </strong>{" "}
                          → {activeRoute.walkFromStationMins}m walk
                        </p>
                      )}
                    {activeOriginPt && activeDestPt && (
                      <div className="flex flex-wrap items-center justify-between gap-1.5 border-t border-lilac-100 pt-1.5">
                        <span className="text-[10px] text-plum-500">
                          {activeRoute.distanceKm} km actual path
                        </span>
                        <a
                          href={buildGoogleMapsDirectionsUrl(
                            activeOriginPt,
                            activeDestPt,
                            travelMode
                          )}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="inline-flex items-center gap-1 rounded-full bg-lavender px-2.5 py-1 text-[10px] font-bold text-white transition hover:bg-lavender-700"
                        >
                          Google Maps Turn-by-Turn
                          <ExternalLink className="h-2.5 w-2.5" />
                        </a>
                      </div>
                    )}
                  </div>
                ) : (
                  <p className="text-[11px] text-plum-500">
                    Choose two different spots to preview the route.
                  </p>
                )}
              </div>
            </div>
          )}

          {/* Itinerary Active Mode Travel Summary Pill */}
          {itineraryModeSummary && !navOpen && (
            <div className="pointer-events-auto inline-flex max-w-full items-center gap-1.5 truncate rounded-full border border-lilac-200 bg-paper-cream/95 px-3 py-1 text-[10.5px] font-semibold text-plum shadow-soft-sm backdrop-blur-md">
              <span className="shrink-0 text-lavender-700">
                {selectedDay === "all" ? "Full trip" : `Day ${selectedDay}`}
              </span>
              <span className="text-lilac-300">·</span>
              <span className="truncate">
                ~{itineraryModeSummary.totalMins} min ({itineraryModeSummary.totalKm} km) by{" "}
                {travelMode}
              </span>
            </div>
          )}

          {/* Main Floating Walk / Subway / Drive Bar */}
          <div className="pointer-events-auto flex max-w-full flex-wrap items-center justify-center gap-0.5 rounded-2xl border border-lilac-200 bg-paper-cream/96 p-1 shadow-soft backdrop-blur-md sm:flex-nowrap sm:gap-1 sm:rounded-full">
            {(
              [
                { id: "walk", label: "Walk", Icon: Footprints },
                { id: "subway", label: "Subway", Icon: TrainFront },
                { id: "drive", label: "Drive", Icon: Car },
              ] as const
            ).map(({ id, label, Icon }) => {
              const active = travelMode === id;
              const isBest = transitProfile.recommendedMode === id;
              return (
                <button
                  key={id}
                  type="button"
                  onClick={() => {
                    setTravelMode(id);
                    if (id === "subway" && transitProfile.stations.length > 0) {
                      setShowStations(true);
                    }
                  }}
                  title={
                    isBest
                      ? `${label} (Recommended for ${destination})`
                      : `Navigate by ${label}`
                  }
                  className={`relative inline-flex shrink-0 items-center gap-1 rounded-full px-2 py-1.5 text-[10.5px] font-semibold transition sm:px-2.5 sm:py-1 sm:text-[11px] ${
                    active
                      ? "bg-plum text-white shadow-soft-sm"
                      : "text-plum-700 hover:bg-lilac-100"
                  }`}
                >
                  <Icon className="h-3 w-3" />
                  <span>{label}</span>
                  {isBest && (
                    <span
                      aria-label="Recommended mode"
                      className={`h-1.5 w-1.5 rounded-full ${
                        active ? "bg-matcha-accent" : "bg-lavender"
                      }`}
                    />
                  )}
                </button>
              );
            })}

            {transitProfile.stations.length > 0 && (
              <button
                type="button"
                onClick={() => setShowStations((v) => !v)}
                title="Toggle nearby subway & rail station pins"
                className={`inline-flex shrink-0 items-center gap-1 rounded-full px-2 py-1.5 text-[10.5px] font-semibold transition sm:px-2.5 sm:py-1 ${
                  showStations
                    ? "bg-lilac-200/90 text-plum"
                    : "text-plum-600 hover:bg-lilac-100"
                }`}
              >
                <span className="inline-flex h-3.5 w-3.5 items-center justify-center rounded-full bg-lavender text-[8px] font-bold text-white">
                  M
                </span>
                <span className="sm:hidden">Metro</span>
                <span className="hidden sm:inline">Stations</span>
              </button>
            )}

            {navPoints.length >= 2 && (
              <button
                type="button"
                onClick={() => setNavOpen((v) => !v)}
                className={`inline-flex shrink-0 items-center gap-1 rounded-full px-2 py-1.5 text-[10.5px] font-semibold transition sm:px-2.5 sm:py-1 sm:text-[11px] ${
                  navOpen
                    ? "bg-lavender text-white shadow-soft-sm"
                    : "border border-lilac-200 bg-white text-plum hover:border-lavender hover:text-lavender-700"
                }`}
              >
                <Navigation className="h-3 w-3" />
                <span>Navigate</span>
              </button>
            )}
          </div>
        </div>
      )}

      {/* Gentle Empty Map Nudge for brand-new Travel Projects */}
      {pearls.length === 0 && (
        <div className="pointer-events-none absolute inset-x-4 bottom-6 z-[450] flex justify-center lg:inset-x-auto lg:bottom-10 lg:left-1/2 lg:-translate-x-1/2">
          <div className="rounded-2xl border border-lilac-200 bg-white/95 px-4 py-2.5 text-center shadow-soft backdrop-blur-md">
            <p className="font-display text-sm font-medium text-plum">
              Fresh Canvas · {destination}
            </p>
            <p className="text-[11px] text-plum-600">
              Add your first spot in the Pearls tab to drop Pearl #1
            </p>
          </div>
        </div>
      )}
    </div>
  );
}
