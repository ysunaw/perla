import { NextResponse } from "next/server";
import { z } from "zod";
import {
  DirectionsRouteResult,
  estimateLegTravel,
  findNearestStation,
} from "@/lib/transitGuide";

const PointSchema = z.object({
  lat: z.number().min(-90).max(90),
  lng: z.number().min(-180).max(180),
  name: z.string().optional(),
});

const DirectionsRequestSchema = z.object({
  origin: PointSchema,
  destination: PointSchema,
  mode: z.enum(["walk", "subway", "drive"]),
  city: z.string().optional(),
});

function decodeGooglePolyline(encoded: string): [number, number][] {
  const points: [number, number][] = [];
  let index = 0;
  let lat = 0;
  let lng = 0;

  while (index < encoded.length) {
    let shift = 0;
    let result = 0;
    let b: number;
    do {
      b = encoded.charCodeAt(index++) - 63;
      result |= (b & 0x1f) << shift;
      shift += 5;
    } while (b >= 0x20);
    const dlat = result & 1 ? ~(result >> 1) : result >> 1;
    lat += dlat;

    shift = 0;
    result = 0;
    do {
      b = encoded.charCodeAt(index++) - 63;
      result |= (b & 0x1f) << shift;
      shift += 5;
    } while (b >= 0x20);
    const dlng = result & 1 ? ~(result >> 1) : result >> 1;
    lng += dlng;

    points.push([lat / 1e5, lng / 1e5]);
  }
  return points;
}

async function fetchGoogleDirections(
  origin: { lat: number; lng: number },
  destination: { lat: number; lng: number },
  mode: "walk" | "subway" | "drive",
  apiKey: string
): Promise<DirectionsRouteResult | null> {
  const gMode =
    mode === "walk" ? "walking" : mode === "drive" ? "driving" : "transit";
  const url = `https://maps.googleapis.com/maps/api/directions/json?origin=${origin.lat},${origin.lng}&destination=${destination.lat},${destination.lng}&mode=${gMode}&key=${encodeURIComponent(
    apiKey
  )}`;

  const res = await fetch(url, { signal: AbortSignal.timeout(4500) });
  if (!res.ok) return null;
  const data = await res.json();
  if (data.status !== "OK" || !Array.isArray(data.routes) || !data.routes[0]) {
    return null;
  }

  const route = data.routes[0];
  const leg = route.legs?.[0];
  if (!leg) return null;

  const polyline = route.overview_polyline?.points
    ? decodeGooglePolyline(route.overview_polyline.points)
    : ([
        [origin.lat, origin.lng],
        [destination.lat, destination.lng],
      ] as [number, number][]);

  const durationMins = Math.max(1, Math.round((leg.duration?.value || 300) / 60));
  const distanceKm = Number(((leg.distance?.value || 500) / 1000).toFixed(1));

  let transitLine: string | undefined;
  let transitLineColor: string | undefined;
  if (mode === "subway" && Array.isArray(leg.steps)) {
    const transitStep = leg.steps.find(
      (s: { travel_mode?: string }) => s.travel_mode === "TRANSIT"
    );
    const line = transitStep?.transit_details?.line;
    if (line) {
      transitLine = line.short_name || line.name;
      transitLineColor = line.color || "#7251FF";
    }
  }

  const summary =
    mode === "subway" && transitLine
      ? `${durationMins} min via ${transitLine} · ${distanceKm} km`
      : `${durationMins} min ${mode} · ${distanceKm} km`;

  return {
    mode,
    durationMins,
    distanceKm,
    summary,
    polyline,
    provider: "google",
    transitLine,
    transitLineColor,
  };
}

async function fetchOsrmRoute(
  origin: { lat: number; lng: number },
  destination: { lat: number; lng: number },
  mode: "walk" | "drive"
): Promise<DirectionsRouteResult | null> {
  const profile = mode === "walk" ? "foot" : "driving";
  const url = `https://router.project-osrm.org/route/v1/${profile}/${origin.lng},${origin.lat};${destination.lng},${destination.lat}?overview=full&geometries=geojson`;
  const res = await fetch(url, { signal: AbortSignal.timeout(4000) });
  if (!res.ok) return null;
  const data = await res.json();
  const route = data?.routes?.[0];
  if (!route || !Array.isArray(route.geometry?.coordinates)) return null;

  const polyline: [number, number][] = route.geometry.coordinates.map(
    ([lng, lat]: [number, number]) => [lat, lng]
  );
  const meters = Number(route.distance) || 0;
  const distanceKm = Number(Math.max(0.1, meters / 1000).toFixed(1));

  // Public OSRM demo serves car speeds on /foot/, so compute realistic walking pace (~4.7 km/h)
  // from OSRM's true street distance, and realistic urban driving time with traffic buffer.
  const durationMins =
    mode === "walk"
      ? Math.max(2, Math.round(meters / 78))
      : Math.max(4, Math.round(((Number(route.duration) || 300) / 60) * 1.25));

  return {
    mode,
    durationMins,
    distanceKm,
    summary:
      mode === "walk"
        ? `${durationMins} min walk · ${distanceKm} km`
        : `${durationMins} min drive · ${distanceKm} km`,
    polyline,
    provider: "osrm",
  };
}

export async function POST(request: Request) {
  try {
    const body = await request.json().catch(() => null);
    const parsed = DirectionsRequestSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: "Invalid directions request." },
        { status: 400 }
      );
    }

    const { origin, destination, mode, city } = parsed.data;

    // 1. Prefer official Google Directions API when key is configured on the server
    const googleKey =
      process.env.GOOGLE_MAPS_API_KEY?.trim() ||
      process.env.NEXT_PUBLIC_GOOGLE_MAPS_API_KEY?.trim();

    if (googleKey) {
      try {
        const gResult = await fetchGoogleDirections(
          origin,
          destination,
          mode,
          googleKey
        );
        if (gResult) {
          return NextResponse.json({ route: gResult });
        }
      } catch {
        // Fall through to OSRM / transit corridor engine
      }
    }

    // 2. For Walk / Drive, query real street-following geometry from OSRM
    if (mode === "walk" || mode === "drive") {
      try {
        const osrm = await fetchOsrmRoute(origin, destination, mode);
        if (osrm) {
          return NextResponse.json({ route: osrm });
        }
      } catch {
        // Fall through to realistic street-detour estimate
      }
    }

    // 3. For Subway / Transit (or when OSRM is unavailable), build station-anchored corridor route
    const est = estimateLegTravel(origin, destination, mode, city || "");
    if (mode === "subway") {
      const origSt = findNearestStation(origin.lat, origin.lng, city || "");
      const destSt = findNearestStation(
        destination.lat,
        destination.lng,
        city || ""
      );

      if (origSt && destSt && origSt.station.name !== destSt.station.name) {
        return NextResponse.json({
          route: {
            mode: "subway",
            durationMins: est.durationMins,
            distanceKm: est.distanceKm,
            summary: est.summary,
            polyline: [
              [origin.lat, origin.lng],
              [origSt.station.lat, origSt.station.lng],
              [destSt.station.lat, destSt.station.lng],
              [destination.lat, destination.lng],
            ],
            provider: "transit-corridor",
            originStation: origSt.station,
            destinationStation: destSt.station,
            transitLine: origSt.station.line,
            transitLineColor: origSt.station.lineColor,
            walkToStationMins: origSt.walkMins,
            walkFromStationMins: destSt.walkMins,
          } satisfies DirectionsRouteResult,
        });
      }
    }

    return NextResponse.json({
      route: {
        mode,
        durationMins: est.durationMins,
        distanceKm: est.distanceKm,
        summary: est.summary,
        polyline: [
          [origin.lat, origin.lng],
          [destination.lat, destination.lng],
        ],
        provider: "estimate",
      } satisfies DirectionsRouteResult,
    });
  } catch (err) {
    return NextResponse.json(
      {
        error:
          err instanceof Error ? err.message : "Could not calculate route.",
      },
      { status: 500 }
    );
  }
}
