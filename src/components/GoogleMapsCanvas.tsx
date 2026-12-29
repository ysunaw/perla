"use client";

import React, { useEffect, useMemo, useRef, useState } from "react";
import {
  Car,
  Compass,
  ExternalLink,
  Footprints,
  Navigation,
  TrainFront,
  X,
} from "lucide-react";
import type { LeafletMapProps } from "./LeafletMap";
import { getDayColor, TravelMode } from "@/types/perla";
import {
  buildGoogleMapsDirectionsUrl,
  getDestinationTransitProfile,
} from "@/lib/transitGuide";
import { JournalSelect } from "./JournalSelect";

declare global {
  interface Window {
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    google?: any;
  }
}

const PERLA_GOOGLE_MAP_STYLES = [
  { elementType: "geometry", stylers: [{ color: "#FAF7F2" }] },
  { elementType: "labels.text.fill", stylers: [{ color: "#4D376E" }] },
  { elementType: "labels.text.stroke", stylers: [{ color: "#FFFDF9" }] },
  {
    featureType: "administrative.neighborhood",
    elementType: "labels.text.fill",
    stylers: [{ color: "#7251FF" }],
  },
  {
    featureType: "poi.park",
    elementType: "geometry",
    stylers: [{ color: "#E4F2DA" }],
  },
  {
    featureType: "poi.business",
    stylers: [{ visibility: "simplified" }],
  },
  {
    featureType: "road",
    elementType: "geometry",
    stylers: [{ color: "#FFFFFF" }],
  },
  {
    featureType: "road.arterial",
    elementType: "geometry",
    stylers: [{ color: "#F6EFFC" }],
  },
  {
    featureType: "road.highway",
    elementType: "geometry",
    stylers: [{ color: "#EFE4FA" }],
  },
  {
    featureType: "transit.line",
    elementType: "geometry",
    stylers: [{ color: "#D6C4F7" }],
  },
  {
    featureType: "water",
    elementType: "geometry",
    stylers: [{ color: "#D6ECFC" }],
  },
];

let googleMapsScriptPromise: Promise<void> | null = null;

function loadGoogleMapsScript(apiKey: string): Promise<void> {
  if (typeof window === "undefined") return Promise.resolve();
  if (window.google?.maps) return Promise.resolve();
  if (googleMapsScriptPromise) return googleMapsScriptPromise;

  googleMapsScriptPromise = new Promise<void>((resolve, reject) => {
    const script = document.createElement("script");
    script.src = `https://maps.googleapis.com/maps/api/js?key=${encodeURIComponent(
      apiKey
    )}&v=weekly`;
    script.async = true;
    script.defer = true;
    script.onload = () => resolve();
    script.onerror = () => reject(new Error("Failed to load Google Maps JS API"));
    document.head.appendChild(script);
  });

  return googleMapsScriptPromise;
}

export default function GoogleMapsCanvas({
  destination,
  accentHex = "#7251FF",
  activeTab,
  hotel,
  pearls,
  itinerary,
  selectedDay,
  onSelectDay,
  focusTarget,
  onSelectPearl,
  onOpenPearlDetail,
}: LeafletMapProps) {
  const apiKey = process.env.NEXT_PUBLIC_GOOGLE_MAPS_API_KEY?.trim() || "";
  const mapDivRef = useRef<HTMLDivElement | null>(null);
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const mapRef = useRef<any>(null);
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const markersRef = useRef<any[]>([]);
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const transitLayerRef = useRef<any>(null);
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const directionsRendererRef = useRef<any>(null);

  const transitProfile = useMemo(
    () => getDestinationTransitProfile(destination, pearls),
    [destination, pearls]
  );

  const [ready, setReady] = useState(false);
  const [travelMode, setTravelMode] = useState<TravelMode>(
    transitProfile.recommendedMode
  );
  const [navOpen, setNavOpen] = useState(false);
  const [originId, setOriginId] = useState<string>("");
  const [destId, setDestId] = useState<string>("");
  const [routeSummary, setRouteSummary] = useState<string | null>(null);

  const showItineraryOverlay = activeTab === "itinerary" && Boolean(itinerary);

  useEffect(() => {
    setTravelMode(transitProfile.recommendedMode);
  }, [transitProfile.recommendedMode]);

  const navPoints = useMemo(() => {
    const pts: { id: string; label: string; lat: number; lng: number }[] = [];
    if (hotel) {
      pts.push({
        id: "hotel",
        label: `Hotel: ${hotel.name}`,
        lat: hotel.lat,
        lng: hotel.lng,
      });
    }
    pearls.forEach((p) => {
      pts.push({ id: p.id, label: p.name, lat: p.lat, lng: p.lng });
    });
    return pts;
  }, [hotel, pearls]);

  useEffect(() => {
    if (!originId && navPoints.length > 0) setOriginId(navPoints[0].id);
    if (!destId && navPoints.length > 1) setDestId(navPoints[1].id);
  }, [navPoints, originId, destId]);

  useEffect(() => {
    if (!apiKey) return;
    let active = true;
    loadGoogleMapsScript(apiKey)
      .then(() => {
        if (!active || !mapDivRef.current || !window.google?.maps) return;
        const center =
          pearls.length > 0
            ? {
                lat: pearls.reduce((s, p) => s + p.lat, 0) / pearls.length,
                lng: pearls.reduce((s, p) => s + p.lng, 0) / pearls.length,
              }
            : { lat: 35.6762, lng: 139.73 };

        const map = new window.google.maps.Map(mapDivRef.current, {
          center,
          zoom: 13,
          styles: PERLA_GOOGLE_MAP_STYLES,
          disableDefaultUI: false,
          mapTypeControl: false,
          streetViewControl: false,
          fullscreenControl: false,
        });
        mapRef.current = map;
        transitLayerRef.current = new window.google.maps.TransitLayer();
        directionsRendererRef.current =
          new window.google.maps.DirectionsRenderer({
            map,
            suppressMarkers: false,
            polylineOptions: {
              strokeColor: accentHex,
              strokeWeight: 5,
              strokeOpacity: 0.88,
            },
          });
        setReady(true);
      })
      .catch(() => {
        // handled silently
      });
    return () => {
      active = false;
    };
  }, [apiKey, accentHex, pearls]);

  // Toggle Google TransitLayer in Subway mode
  useEffect(() => {
    if (!ready || !transitLayerRef.current || !mapRef.current) return;
    transitLayerRef.current.setMap(
      travelMode === "subway" ? mapRef.current : null
    );
  }, [ready, travelMode]);

  // Render markers
  useEffect(() => {
    if (!ready || !mapRef.current || !window.google?.maps) return;
    const g = window.google.maps;
    markersRef.current.forEach((m) => m.setMap(null));
    markersRef.current = [];

    const bounds = new g.LatLngBounds();

    if (hotel) {
      const m = new g.Marker({
        position: { lat: hotel.lat, lng: hotel.lng },
        map: mapRef.current,
        title: `Hotel: ${hotel.name}`,
        label: { text: "H", color: "#26163E", fontWeight: "700" },
      });
      markersRef.current.push(m);
      bounds.extend({ lat: hotel.lat, lng: hotel.lng });
    }

    if (showItineraryOverlay && itinerary) {
      const days =
        selectedDay === "all"
          ? itinerary.days
          : itinerary.days.filter((d) => d.dayNumber === selectedDay);

      days.forEach((day) => {
        const color = getDayColor(day.dayNumber);
        day.stops.forEach((stop, idx) => {
          const m = new g.Marker({
            position: { lat: stop.lat, lng: stop.lng },
            map: mapRef.current,
            title: `Day ${day.dayNumber} #${idx + 1}: ${stop.name}`,
            label: { text: String(idx + 1), color: "#FFFFFF", fontWeight: "700" },
            icon: {
              path: g.SymbolPath.CIRCLE,
              fillColor: color,
              fillOpacity: 1,
              strokeColor: "#FFFFFF",
              strokeWeight: 2,
              scale: 13,
            },
          });
          markersRef.current.push(m);
          bounds.extend({ lat: stop.lat, lng: stop.lng });
        });
      });
    } else {
      pearls.forEach((pearl) => {
        const m = new g.Marker({
          position: { lat: pearl.lat, lng: pearl.lng },
          map: mapRef.current,
          title: pearl.name,
          icon: {
            path: g.SymbolPath.CIRCLE,
            fillColor: accentHex,
            fillOpacity: 0.92,
            strokeColor: "#26163E",
            strokeWeight: 2,
            scale: 10,
          },
        });
        m.addListener("click", () => {
          onSelectPearl(pearl);
          onOpenPearlDetail?.(pearl);
        });
        markersRef.current.push(m);
        bounds.extend({ lat: pearl.lat, lng: pearl.lng });
      });
    }

    if (!bounds.isEmpty()) {
      mapRef.current.fitBounds(bounds, 72);
    }
  }, [
    ready,
    hotel,
    pearls,
    itinerary,
    selectedDay,
    showItineraryOverlay,
    accentHex,
    onSelectPearl,
    onOpenPearlDetail,
  ]);

  // Focus selected target
  useEffect(() => {
    if (!ready || !focusTarget || !mapRef.current) return;
    mapRef.current.panTo({ lat: focusTarget.lat, lng: focusTarget.lng });
    mapRef.current.setZoom(15);
  }, [ready, focusTarget]);

  // Live Google Directions routing when navigator is open
  useEffect(() => {
    if (!ready || !window.google?.maps || !directionsRendererRef.current) return;
    if (!navOpen || !originId || !destId || originId === destId) {
      directionsRendererRef.current.setDirections({ routes: [] });
      setRouteSummary(null);
      return;
    }

    const orig = navPoints.find((p) => p.id === originId);
    const dest = navPoints.find((p) => p.id === destId);
    if (!orig || !dest) return;

    const g = window.google.maps;
    const svc = new g.DirectionsService();
    const gMode =
      travelMode === "walk"
        ? g.TravelMode.WALKING
        : travelMode === "drive"
          ? g.TravelMode.DRIVING
          : g.TravelMode.TRANSIT;

    svc.route(
      {
        origin: { lat: orig.lat, lng: orig.lng },
        destination: { lat: dest.lat, lng: dest.lng },
        travelMode: gMode,
      },
      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      (result: any, status: string) => {
        if (status === "OK" && result) {
          directionsRendererRef.current.setDirections(result);
          const leg = result.routes?.[0]?.legs?.[0];
          if (leg) {
            setRouteSummary(
              `${leg.duration?.text || ""} · ${leg.distance?.text || ""}`
            );
          }
        } else {
          setRouteSummary("No live route for this mode — open in Google Maps");
        }
      }
    );
  }, [ready, navOpen, originId, destId, travelMode, navPoints]);

  const activeOrig = navPoints.find((p) => p.id === originId);
  const activeDest = navPoints.find((p) => p.id === destId);

  return (
    <div className="relative h-full w-full">
      <div ref={mapDivRef} className="h-full w-full" />

      {/* Top Day Pills in Itinerary mode */}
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
                  Day {day.dayNumber}
                </button>
              );
            })}
          </div>
        </div>
      )}

      {/* Bottom Travel Mode & Directions Dock */}
      <div className="pointer-events-none absolute bottom-3 left-3 right-3 z-[450] flex flex-col items-start gap-2 sm:bottom-5 sm:right-auto sm:max-w-[340px]">
        {navOpen && navPoints.length >= 2 && (
          <div className="pointer-events-auto w-full rounded-2xl border border-lilac-200 bg-paper-cream/98 p-3 shadow-soft-hover backdrop-blur-md">
            <div className="mb-2 flex items-center justify-between">
              <span className="inline-flex items-center gap-1.5 text-[11px] font-bold text-plum">
                <Navigation className="h-3.5 w-3.5 text-lavender" />
                Google Maps Directions
              </span>
              <button
                type="button"
                onClick={() => setNavOpen(false)}
                className="rounded-full p-1.5 text-plum-500 hover:bg-lilac-100 hover:text-plum"
              >
                <X className="h-3.5 w-3.5" />
              </button>
            </div>
            <div className="space-y-1.5">
              <JournalSelect
                ariaLabel="Route origin"
                variant="compact"
                prefixLabel="From"
                value={originId}
                onChange={setOriginId}
                options={navPoints.map((pt) => ({
                  value: pt.id,
                  label: pt.label,
                  swatchColor: pt.id === "hotel" ? "#D99B1C" : "#7251FF",
                }))}
              />
              <JournalSelect
                ariaLabel="Route destination"
                variant="compact"
                prefixLabel="To"
                value={destId}
                onChange={setDestId}
                options={navPoints.map((pt) => ({
                  value: pt.id,
                  label: pt.label,
                  swatchColor: pt.id === "hotel" ? "#D99B1C" : "#E24E8F",
                }))}
              />
            </div>
            {routeSummary && (
              <div className="mt-2 flex items-center justify-between gap-2 rounded-xl bg-lilac-100/80 px-2.5 py-1.5 text-[11px] font-semibold text-plum">
                <span>{routeSummary}</span>
                {activeOrig && activeDest && (
                  <a
                    href={buildGoogleMapsDirectionsUrl(
                      activeOrig,
                      activeDest,
                      travelMode
                    )}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1 text-lavender-700 hover:underline"
                  >
                    Open
                    <ExternalLink className="h-3 w-3" />
                  </a>
                )}
              </div>
            )}
          </div>
        )}

        <div className="no-scrollbar pointer-events-auto flex max-w-full flex-nowrap items-center gap-1.5 overflow-x-auto whitespace-nowrap rounded-full border border-lilac-200 bg-paper-cream/95 p-1 shadow-soft backdrop-blur-md">
          {(
            [
              { id: "walk", label: "Walk", Icon: Footprints },
              { id: "subway", label: "Subway", Icon: TrainFront },
              { id: "drive", label: "Drive", Icon: Car },
            ] as const
          ).map(({ id, label, Icon }) => {
            const active = travelMode === id;
            return (
              <button
                key={id}
                type="button"
                onClick={() => setTravelMode(id)}
                className={`inline-flex shrink-0 items-center gap-1 rounded-full px-2.5 py-1.5 text-[11px] font-semibold transition sm:py-1 ${
                  active
                    ? "bg-plum text-white shadow-soft-sm"
                    : "text-plum-700 hover:bg-lilac-100"
                }`}
              >
                <Icon className="h-3 w-3" />
                <span>{label}</span>
              </button>
            );
          })}

          {navPoints.length >= 2 && (
            <button
              type="button"
              onClick={() => setNavOpen((v) => !v)}
              className={`inline-flex shrink-0 items-center gap-1 rounded-full px-2.5 py-1.5 text-[11px] font-semibold transition sm:py-1 ${
                navOpen
                  ? "bg-lavender text-white shadow-soft-sm"
                  : "border border-lilac-200 bg-white text-plum hover:border-lavender"
              }`}
            >
              <Compass className="h-3 w-3" />
              <span>Navigate</span>
            </button>
          )}
        </div>
      </div>
    </div>
  );
}
