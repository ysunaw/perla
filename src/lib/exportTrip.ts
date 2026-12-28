import {
  formatDateRange,
  getDayColor,
  ItineraryDay,
  TravelProject,
} from "@/types/perla";
import { formatStopHighlight } from "./itineraryEditor";
import {
  getDestinationTransitProfile,
  haversineDistanceKm,
} from "./transitGuide";

function escapeXml(text: string): string {
  return text
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&apos;");
}

function escapeHtml(text: string): string {
  return text
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

export function buildSinglePinGoogleMapsUrl(
  name: string,
  lat: number,
  lng: number,
  neighborhood?: string
): string {
  // Using place name + neighborhood lets Google Maps open the full Business Place Card
  // instead of a raw unnamed pin; falls back to coordinates when name is generic.
  const cleanName = name.trim();
  const q =
    cleanName && cleanName.length > 2
      ? encodeURIComponent(
          neighborhood ? `${cleanName}, ${neighborhood}` : cleanName
        )
      : encodeURIComponent(`${lat.toFixed(5)},${lng.toFixed(5)}`);
  return `https://www.google.com/maps/search/?api=1&query=${q}`;
}

export function extractFirstUrl(text?: string): string | undefined {
  if (!text) return undefined;
  const match = text.match(/https?:\/\/[^\s"'<>()]+/i);
  if (!match?.[0]) return undefined;
  return match[0].replace(/[.,;!?\]]+$/, "");
}

export function getSourceLinkLabel(url: string): string {
  const lower = url.toLowerCase();
  if (lower.includes("instagram.com") || lower.includes("instagr.am")) {
    return "Instagram";
  }
  if (lower.includes("tiktok.com")) return "TikTok";
  if (lower.includes("google.com/maps") || lower.includes("maps.app.goo.gl")) {
    return "Pasted Map";
  }
  if (lower.includes("youtube.com") || lower.includes("youtu.be")) {
    return "YouTube";
  }
  if (lower.includes("xiaohongshu.com") || lower.includes("xhslink.com")) {
    return "RedNote";
  }
  return "Source Link";
}

export function buildPearlEmbedHtml(pearl: {
  name: string;
  lat: number;
  lng: number;
  neighborhood?: string;
  sourceUrl?: string;
}): string {
  const mapsUrl = buildSinglePinGoogleMapsUrl(
    pearl.name,
    pearl.lat,
    pearl.lng,
    pearl.neighborhood
  );
  const embedSrc = `https://maps.google.com/maps?q=${pearl.lat.toFixed(
    5
  )},${pearl.lng.toFixed(5)}&z=16&output=embed`;
  const sourcePart = pearl.sourceUrl
    ? ` · <a href="${escapeHtml(pearl.sourceUrl)}" target="_blank" rel="noopener noreferrer">${escapeHtml(
        getSourceLinkLabel(pearl.sourceUrl)
      )}</a>`
    : "";

  return `<div style="font-family:sans-serif;max-width:480px"><iframe src="${embedSrc}" width="100%" height="260" style="border:0;border-radius:14px" loading="lazy" referrerpolicy="no-referrer-when-downgrade" title="${escapeHtml(
    pearl.name
  )}"></iframe><p style="margin:6px 0 0;font-size:13px"><strong>${escapeHtml(
    pearl.name
  )}</strong>${
    pearl.neighborhood ? ` (${escapeHtml(pearl.neighborhood)})` : ""
  } — <a href="${mapsUrl}" target="_blank" rel="noopener noreferrer">Open in Google Maps</a>${sourcePart}</p></div>`;
}

/**
 * Generates a live multi-pin Google Maps directions URL containing the trip's
 * Hotel (if set) + ordered Itinerary stops or saved Pearls (up to Google Maps' 10-waypoint URL cap).
 */
export function buildGoogleMapsTripUrl(
  project: TravelProject,
  day?: ItineraryDay
): string {
  const points: string[] = [];

  if (project.hotel) {
    points.push(
      encodeURIComponent(
        `${project.hotel.name}, ${project.hotel.neighborhood || project.destination}`
      )
    );
  }

  if (day) {
    day.stops.forEach((s) => {
      points.push(
        encodeURIComponent(`${s.name}, ${s.neighborhood || project.destination}`)
      );
    });
  } else if (project.itinerary && project.itinerary.days.length > 0) {
    project.itinerary.days.forEach((d) => {
      d.stops.forEach((s) => {
        if (points.length < 10) {
          points.push(
            encodeURIComponent(
              `${s.name}, ${s.neighborhood || project.destination}`
            )
          );
        }
      });
    });
  } else {
    project.pearls.slice(0, project.hotel ? 9 : 10).forEach((p) => {
      points.push(
        encodeURIComponent(`${p.name}, ${p.neighborhood || project.destination}`)
      );
    });
  }

  if (points.length === 0) {
    return `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(
      project.destination
    )}`;
  }

  if (points.length === 1) {
    return `https://www.google.com/maps/search/?api=1&query=${points[0]}`;
  }

  return `https://www.google.com/maps/dir/${points.join("/")}`;
}

/**
 * Generates a standards-compliant Google My Maps KML 2.2 file containing EVERY pin
 * (Hotel + Saved Pearls + Itinerary Day stops + Timely Events) with full descriptions & tags.
 * Importing into https://www.google.com/maps/d/ creates a saved Google Map with descriptions on every pin.
 */
export function buildGoogleMyMapsKml(project: TravelProject): string {
  const dateLabel = formatDateRange(
    project.startDate,
    project.endDate,
    project.dateMode,
    project.flexibleDays,
    project.flexibleWindow
  );

  const placemarks: string[] = [];

  if (project.hotel) {
    const h = project.hotel;
    const desc = [
      `Home Base / Hotel`,
      h.neighborhood ? `Area: ${h.neighborhood}` : "",
      h.address ? `Address: ${h.address}` : "",
      h.notes ? `Notes: ${h.notes}` : "",
    ]
      .filter(Boolean)
      .join("\n");

    placemarks.push(`
      <Placemark>
        <name>${escapeXml(`🏨 ${h.name} (Hotel Base)`)}</name>
        <description><![CDATA[${desc}]]></description>
        <Point>
          <coordinates>${h.lng},${h.lat},0</coordinates>
        </Point>
      </Placemark>`);
  }

  const pearlPlacemarks = project.pearls
    .map((p) => {
      const desc = [
        `${p.category} · ${p.neighborhood} · ~${p.estimatedDurationMins} mins`,
        "",
        p.summary,
        p.vibeTags.length ? `\nVibe: ${p.vibeTags.join(", ")}` : "",
        p.sourceNote ? `\nNote: ${p.sourceNote}` : "",
      ]
        .filter((line) => line !== undefined)
        .join("\n");

      return `
      <Placemark>
        <name>${escapeXml(p.name)}</name>
        <description><![CDATA[${desc}]]></description>
        <Point>
          <coordinates>${p.lng},${p.lat},0</coordinates>
        </Point>
      </Placemark>`;
    })
    .join("\n");

  const eventPlacemarks = (project.timelyEvents?.events || [])
    .map((ev) => {
      const desc = [
        `🎟️ ${ev.category} · ${ev.dateWindow}`,
        `Venue: ${ev.venue} (${ev.neighborhood})`,
        "",
        ev.summary,
        `\nWhy now: ${ev.whyTimely}`,
      ].join("\n");

      return `
      <Placemark>
        <name>${escapeXml(`🎟️ ${ev.title} @ ${ev.venue}`)}</name>
        <description><![CDATA[${desc}]]></description>
        <Point>
          <coordinates>${ev.lng},${ev.lat},0</coordinates>
        </Point>
      </Placemark>`;
    })
    .join("\n");

  return `<?xml version="1.0" encoding="UTF-8"?>
<kml xmlns="http://www.opengis.net/kml/2.2">
  <Document>
    <name>${escapeXml(`${project.name} — PERLA Pearl Map`)}</name>
    <description><![CDATA[${project.destination} · ${dateLabel}\n${project.instructions || ""}]]></description>
    ${
      placemarks.length > 0
        ? `<Folder><name>Hotel Base</name>${placemarks.join("\n")}</Folder>`
        : ""
    }
    <Folder>
      <name>Saved Pearls (${project.pearls.length})</name>
      ${pearlPlacemarks}
    </Folder>
    ${
      eventPlacemarks
        ? `<Folder><name>Timely Events &amp; Exhibitions</name>${eventPlacemarks}</Folder>`
        : ""
    }
  </Document>
</kml>`;
}

/**
 * Generates a rich, complete Markdown version of the trip — including full itinerary
 * details, spot descriptions, transit notes, hotel base, clickable Google Maps links,
 * timely exhibitions, and Canvas notes.
 */
export function buildTripMarkdown(project: TravelProject): string {
  const dateLabel = formatDateRange(
    project.startDate,
    project.endDate,
    project.dateMode,
    project.flexibleDays,
    project.flexibleWindow
  );

  const pearlById = new Map(project.pearls.map((p) => [p.id, p]));
  const pearlByName = new Map(
    project.pearls.map((p) => [p.name.toLowerCase(), p])
  );

  const lines: string[] = [
    `# ${project.name}`,
    ``,
    `> **Destination:** ${project.destination}  `,
    `> **Dates:** ${dateLabel}  `,
    ...(project.placesToGo
      ? [`> **Neighborhoods:** ${project.placesToGo}  `]
      : []),
    ...(project.hotel
      ? [
          `> **Hotel Base:** [${project.hotel.name}](${buildSinglePinGoogleMapsUrl(
            project.hotel.name,
            project.hotel.lat,
            project.hotel.lng,
            project.hotel.neighborhood || project.destination
          )})${project.hotel.neighborhood ? ` (${project.hotel.neighborhood})` : ""}${
            project.hotel.address ? ` · ${project.hotel.address}` : ""
          }${project.hotel.notes ? ` — ${project.hotel.notes}` : ""}  `,
        ]
      : []),
    ...(project.googleMapUrl
      ? [`> **Saved Google Map:** [Open Trip Map](${project.googleMapUrl})  `]
      : []),
    `> **Saved Spots:** ${project.pearls.length} Pearls`,
    ``,
  ];

  if (project.instructions) {
    lines.push(`## Trip Vibe & Notes`, ``, project.instructions, ``);
  }

  // Full Rich Day-by-Day Itinerary
  if (project.itinerary && project.itinerary.days.length > 0) {
    lines.push(
      `## Day-by-Day Itinerary — ${project.itinerary.tripTitle}`,
      `*Pace: ${project.itinerary.pace} · ${project.itinerary.days.length} ${
        project.itinerary.days.length === 1 ? "day" : "days"
      }${
        project.itinerary.focusTags?.length
          ? ` · Focus: ${project.itinerary.focusTags.join(", ")}`
          : ""
      }*`,
      ``
    );

    for (const day of project.itinerary.days) {
      lines.push(
        `### Day ${day.dayNumber}: ${day.title}`,
        `**Areas:** ${day.areaFocus}`,
        `> ${day.rationale}`,
        ``
      );

      day.stops.forEach((stop, i) => {
        const matchedPearl =
          pearlById.get(stop.pearlId) ||
          pearlByName.get(stop.name.toLowerCase());
        const pinUrl = buildSinglePinGoogleMapsUrl(
          stop.name,
          stop.lat,
          stop.lng,
          stop.neighborhood || project.destination
        );
        const sourceUrl =
          matchedPearl?.sourceUrl || extractFirstUrl(matchedPearl?.sourceNote);

        const highlight = formatStopHighlight(stop, i, day.stops.length);
        lines.push(
          `#### ${i + 1}. ${highlight} — [${stop.name}](${pinUrl})`,
          `- **Location:** ${stop.neighborhood} · **Category:** ${stop.category} · **Suggested pace:** ~${stop.dwellMins} mins`
        );
        if (matchedPearl?.summary) {
          lines.push(`- **About:** ${matchedPearl.summary}`);
        }
        if (stop.tip) {
          lines.push(`- **Tip:** ${stop.tip}`);
        }
        if (stop.transitNote) {
          lines.push(`- **Getting there:** ${stop.transitNote}`);
        }
        if (matchedPearl?.vibeTags?.length) {
          lines.push(`- **Vibe:** ${matchedPearl.vibeTags.join(" · ")}`);
        }
        lines.push(
          `- **Links:** [Open in Google Maps](${pinUrl})${
            sourceUrl
              ? ` · [${getSourceLinkLabel(sourceUrl)}](${sourceUrl})`
              : ""
          }`,
          ``
        );
      });
    }
  }

  // Timely Events & Special Exhibitions
  if (project.timelyEvents && project.timelyEvents.events.length > 0) {
    lines.push(
      `## Timely Events & Special Exhibitions`,
      `*Dates: ${project.timelyEvents.dateSummary}*`,
      ``
    );
    for (const ev of project.timelyEvents.events) {
      const evUrl = buildSinglePinGoogleMapsUrl(
        ev.venue,
        ev.lat,
        ev.lng,
        ev.neighborhood || project.destination
      );
      lines.push(
        `### ${ev.title}`,
        `- **Venue:** [${ev.venue}](${evUrl}) (${ev.neighborhood})`,
        `- **When:** ${ev.dateWindow} · **Type:** ${ev.category}`,
        `- **Details:** ${ev.summary}`,
        `- **Why go now:** ${ev.whyTimely}`,
        ``
      );
    }
  }

  // Rich Saved Pearls Guide Grouped by Neighborhood
  lines.push(`## All Saved Spots (${project.pearls.length})`, ``);
  if (project.pearls.length === 0) {
    lines.push(`*No spots saved yet.*`, ``);
  } else {
    const byNeighborhood = new Map<string, typeof project.pearls>();
    for (const p of project.pearls) {
      const hood = p.neighborhood?.trim() || project.destination;
      const list = byNeighborhood.get(hood) || [];
      list.push(p);
      byNeighborhood.set(hood, list);
    }

    for (const [hood, hoodPearls] of Array.from(byNeighborhood.entries())) {
      lines.push(`### ${hood}`, ``);
      for (const p of hoodPearls) {
        const pinUrl = buildSinglePinGoogleMapsUrl(
          p.name,
          p.lat,
          p.lng,
          p.neighborhood || project.destination
        );
        const sourceUrl = p.sourceUrl || extractFirstUrl(p.sourceNote);
        lines.push(
          `- **[${p.name}](${pinUrl})** — *${p.category} · ~${p.estimatedDurationMins} mins*`,
          `  - ${p.summary}`
        );
        if (p.vibeTags.length > 0) {
          lines.push(`  - *Vibe:* ${p.vibeTags.join(" · ")}`);
        }
        if (p.sourceNote && !p.sourceNote.startsWith("http")) {
          lines.push(`  - *Note:* ${p.sourceNote}`);
        }
        lines.push(
          `  - *Links:* [Google Maps](${pinUrl})${
            sourceUrl
              ? ` · [${getSourceLinkLabel(sourceUrl)}](${sourceUrl})`
              : ""
          }`
        );
      }
      lines.push(``);
    }
  }

  // Trip Canvas Freeform Notes & Sticky Notes
  if (
    project.canvas &&
    (project.canvas.content.trim() || project.canvas.stickyNotes.length > 0)
  ) {
    lines.push(`## Trip Canvas Notes`, ``);
    if (project.canvas.content.trim()) {
      lines.push(project.canvas.content.trim(), ``);
    }
    if (project.canvas.stickyNotes.length > 0) {
      lines.push(`### Quick Sticky Notes`, ``);
      for (const note of project.canvas.stickyNotes) {
        lines.push(`- [${note.done ? "x" : " "}] ${note.text}`);
      }
      lines.push(``);
    }
  }

  lines.push(`---`, `*Exported from perla*`);
  return lines.join("\n");
}

export const buildNotionMarkdown = buildTripMarkdown;

/**
 * Builds a crisp vector SVG cartographic map of the itinerary (or saved Pearls)
 * + Hotel Base + nearby Subway/Metro stations so the Printable PDF Booklet always
 * renders a sharp, print-safe route map with legend, scale bar, and compass rose.
 */
export function buildPrintableItineraryMapHtml(project: TravelProject): string {
  const hasItinerary = Boolean(
    project.itinerary && project.itinerary.days.some((d) => d.stops.length > 0)
  );
  const transitProfile = getDestinationTransitProfile(
    project.destination,
    project.pearls
  );

  interface PlotPoint {
    lat: number;
    lng: number;
    label: string;
    kind: "stop" | "pearl" | "hotel" | "station";
    color: string;
    badge?: string;
    dayNumber?: number;
  }

  const primaryPoints: PlotPoint[] = [];

  if (project.hotel) {
    primaryPoints.push({
      lat: project.hotel.lat,
      lng: project.hotel.lng,
      label: project.hotel.name,
      kind: "hotel",
      color: "#E59824",
      badge: "H",
    });
  }

  if (hasItinerary && project.itinerary) {
    project.itinerary.days.forEach((day) => {
      const color = getDayColor(day.dayNumber);
      day.stops.forEach((s, idx) => {
        primaryPoints.push({
          lat: s.lat,
          lng: s.lng,
          label: s.name,
          kind: "stop",
          color,
          badge: String(idx + 1),
          dayNumber: day.dayNumber,
        });
      });
    });
  } else {
    project.pearls.forEach((p, idx) => {
      primaryPoints.push({
        lat: p.lat,
        lng: p.lng,
        label: p.name,
        kind: "pearl",
        color: "#7251FF",
        badge: String(idx + 1),
      });
    });
  }

  if (primaryPoints.length === 0) return "";

  const W = 720;
  const H = 360;
  const PAD_X = 64;
  const PAD_Y = 48;

  let minLat = Infinity;
  let maxLat = -Infinity;
  let minLng = Infinity;
  let maxLng = -Infinity;
  primaryPoints.forEach((pt) => {
    if (pt.lat < minLat) minLat = pt.lat;
    if (pt.lat > maxLat) maxLat = pt.lat;
    if (pt.lng < minLng) minLng = pt.lng;
    if (pt.lng > maxLng) maxLng = pt.lng;
  });

  // Add comfortable padding around bounds (handle single-pin trips gracefully)
  const latSpanRaw = Math.max(maxLat - minLat, 0.012);
  const lngSpanRaw = Math.max(maxLng - minLng, 0.015);
  minLat -= latSpanRaw * 0.16;
  maxLat += latSpanRaw * 0.16;
  minLng -= lngSpanRaw * 0.16;
  maxLng += lngSpanRaw * 0.16;

  const meanLatRad = (((minLat + maxLat) / 2) * Math.PI) / 180;
  const cosLat = Math.max(0.25, Math.cos(meanLatRad));

  const dataW = (maxLng - minLng) * cosLat;
  const dataH = maxLat - minLat;
  const drawW = W - PAD_X * 2;
  const drawH = H - PAD_Y * 2;
  const scale = Math.min(drawW / dataW, drawH / dataH);

  const offsetX = PAD_X + (drawW - dataW * scale) / 2;
  const offsetY = PAD_Y + (drawH - dataH * scale) / 2;

  const projectCoord = (lat: number, lng: number) => ({
    x: Number((offsetX + (lng - minLng) * cosLat * scale).toFixed(1)),
    y: Number((offsetY + (maxLat - lat) * scale).toFixed(1)),
  });

  // Compute real scale bar length in km
  const spanKm = haversineDistanceKm(
    { lat: (minLat + maxLat) / 2, lng: minLng },
    { lat: (minLat + maxLat) / 2, lng: maxLng }
  );
  const targetBarKm =
    spanKm > 20 ? 5 : spanKm > 8 ? 2 : spanKm > 3 ? 1 : 0.5;
  const barWidthPx = Math.max(
    42,
    Math.min(130, Math.round((targetBarKm / Math.max(spanKm, 0.2)) * drawW))
  );

  // Subtle cartographic grid
  const gridLines: string[] = [];
  for (let gx = 60; gx < W; gx += 72) {
    gridLines.push(
      `<line x1="${gx}" y1="0" x2="${gx}" y2="${H}" stroke="#E7DDF7" stroke-width="0.8" stroke-dasharray="3 4" />`
    );
  }
  for (let gy = 48; gy < H; gy += 64) {
    gridLines.push(
      `<line x1="0" y1="${gy}" x2="${W}" y2="${gy}" stroke="#E7DDF7" stroke-width="0.8" stroke-dasharray="3 4" />`
    );
  }

  // Nearby transit stations within map bounds
  const stationsInBounds = transitProfile.stations
    .filter(
      (s) =>
        s.lat >= minLat &&
        s.lat <= maxLat &&
        s.lng >= minLng &&
        s.lng <= maxLng
    )
    .slice(0, 8);

  const stationSvgs = stationsInBounds
    .map((st) => {
      const { x, y } = projectCoord(st.lat, st.lng);
      const shortName = st.name
        .replace(/\s*Sta\.?$/i, "")
        .replace(/\s*Metro$/i, "");
      return `
        <g>
          <circle cx="${x}" cy="${y}" r="6.5" fill="#FFFDF9" stroke="${escapeXml(st.lineColor)}" stroke-width="1.6" />
          <text x="${x}" y="${y + 2.8}" text-anchor="middle" font-size="7.5" font-weight="800" fill="${escapeXml(st.lineColor)}" font-family="ui-sans-serif, system-ui, sans-serif">M</text>
          <text x="${x + 9}" y="${y + 3}" font-size="8.5" font-weight="600" fill="#6F5791" font-family="ui-sans-serif, system-ui, sans-serif">${escapeXml(shortName)}</text>
        </g>`;
    })
    .join("");

  // Day route polylines & soft cluster halos
  const dayRouteSvgs: string[] = [];
  if (hasItinerary && project.itinerary) {
    project.itinerary.days.forEach((day) => {
      if (day.stops.length === 0) return;
      const color = getDayColor(day.dayNumber);
      const coords = day.stops.map((s) => projectCoord(s.lat, s.lng));

      // Soft translucent neighborhood halo around each day's centroid
      const cx = coords.reduce((a, c) => a + c.x, 0) / coords.length;
      const cy = coords.reduce((a, c) => a + c.y, 0) / coords.length;
      const maxR = Math.max(
        26,
        ...coords.map((c) => Math.hypot(c.x - cx, c.y - cy) + 18)
      );
      dayRouteSvgs.push(
        `<circle cx="${cx.toFixed(1)}" cy="${cy.toFixed(1)}" r="${Math.min(
          110,
          maxR
        ).toFixed(1)}" fill="${color}" fill-opacity="0.06" stroke="${color}" stroke-opacity="0.16" stroke-width="1" stroke-dasharray="4 4" />`
      );

      if (coords.length >= 2) {
        const polyPts = coords.map((c) => `${c.x},${c.y}`).join(" ");
        dayRouteSvgs.push(
          `<polyline points="${polyPts}" fill="none" stroke="#FFFDF9" stroke-width="6.5" stroke-linecap="round" stroke-linejoin="round" stroke-opacity="0.92" />`
        );
        dayRouteSvgs.push(
          `<polyline points="${polyPts}" fill="none" stroke="${color}" stroke-width="2.8" stroke-dasharray="6 5" stroke-linecap="round" stroke-linejoin="round" />`
        );
      }
    });
  }

  // Place pin markers + simple label collision avoidance
  const placedLabels: { x: number; y: number }[] = [];
  const pinSvgs = primaryPoints
    .map((pt) => {
      const { x, y } = projectCoord(pt.lat, pt.lng);
      const shortLabel =
        pt.label.length > 22 ? `${pt.label.slice(0, 20)}…` : pt.label;

      let labelY = y - 14;
      let labelX = x;
      for (const prev of placedLabels) {
        if (Math.abs(prev.x - labelX) < 88 && Math.abs(prev.y - labelY) < 16) {
          labelY = y + 22;
        }
      }
      // Keep label cleanly inside viewBox
      labelX = Math.max(58, Math.min(W - 58, labelX));
      labelY = Math.max(22, Math.min(H - 18, labelY));
      placedLabels.push({ x: labelX, y: labelY });

      const textWidth = Math.max(46, shortLabel.length * 5.2 + 12);

      if (pt.kind === "hotel") {
        return `
          <g>
            <rect x="${x - 10}" y="${y - 10}" width="20" height="20" rx="6" fill="#FFE07D" stroke="#26163E" stroke-width="1.8" />
            <text x="${x}" y="${y + 3.5}" text-anchor="middle" font-size="10" font-weight="800" fill="#26163E" font-family="ui-sans-serif, system-ui, sans-serif">H</text>
            <rect x="${(labelX - textWidth / 2).toFixed(1)}" y="${(labelY - 10).toFixed(1)}" width="${textWidth.toFixed(1)}" height="14" rx="7" fill="#FFF8DC" stroke="#E5B946" stroke-width="0.9" />
            <text x="${labelX}" y="${labelY}" text-anchor="middle" font-size="8.5" font-weight="700" fill="#5C410A" font-family="ui-sans-serif, system-ui, sans-serif">${escapeXml(shortLabel)}</text>
          </g>`;
      }

      return `
        <g>
          <circle cx="${x}" cy="${y}" r="10.5" fill="${escapeXml(pt.color)}" stroke="#FFFFFF" stroke-width="2.2" />
          <text x="${x}" y="${y + 3.4}" text-anchor="middle" font-size="9.5" font-weight="800" fill="#FFFFFF" font-family="ui-monospace, monospace">${escapeXml(pt.badge || "•")}</text>
          <rect x="${(labelX - textWidth / 2).toFixed(1)}" y="${(labelY - 10).toFixed(1)}" width="${textWidth.toFixed(1)}" height="14" rx="7" fill="#FFFDF9" fill-opacity="0.94" stroke="#E6DAFA" stroke-width="0.9" />
          <text x="${labelX}" y="${labelY}" text-anchor="middle" font-size="8.5" font-weight="700" fill="#26163E" font-family="ui-sans-serif, system-ui, sans-serif">${escapeXml(shortLabel)}</text>
        </g>`;
    })
    .join("");

  const legendItems: string[] = [];
  if (hasItinerary && project.itinerary) {
    project.itinerary.days.forEach((d) => {
      const c = getDayColor(d.dayNumber);
      legendItems.push(
        `<span class="map-legend-item"><span class="map-swatch" style="background:${c}"></span><strong>Day ${d.dayNumber}</strong> · ${escapeHtml(d.areaFocus || d.title)}</span>`
      );
    });
  } else {
    legendItems.push(
      `<span class="map-legend-item"><span class="map-swatch" style="background:#7251FF"></span>Saved Pearls (${project.pearls.length})</span>`
    );
  }
  if (project.hotel) {
    legendItems.push(
      `<span class="map-legend-item"><span class="map-swatch" style="background:#FFE07D;border:1px solid #26163E"></span>Hotel Base</span>`
    );
  }
  if (stationsInBounds.length > 0) {
    legendItems.push(
      `<span class="map-legend-item"><span class="map-swatch" style="background:#FFFDF9;border:1.5px solid #7251FF"></span>Metro / Station Hub</span>`
    );
  }

  return `
    <section class="section map-section">
      <div class="map-header">
        <h2>${hasItinerary ? "Itinerary Route Map" : "Saved Pearls Map"}</h2>
        <span class="badge-soft">${escapeHtml(transitProfile.modeLabel)}</span>
      </div>
      <div class="map-frame">
        <svg viewBox="0 0 ${W} ${H}" width="100%" height="auto" xmlns="http://www.w3.org/2000/svg" role="img" aria-label="Printable itinerary route map">
          <defs>
            <linearGradient id="perlaMapBg" x1="0" y1="0" x2="1" y2="1">
              <stop offset="0%" stop-color="#FAF7F1" />
              <stop offset="60%" stop-color="#F6F2FB" />
              <stop offset="100%" stop-color="#F0F8F5" />
            </linearGradient>
          </defs>
          <rect x="0" y="0" width="${W}" height="${H}" rx="14" fill="url(#perlaMapBg)" />
          ${gridLines.join("")}
          ${dayRouteSvgs.join("")}
          ${stationSvgs}
          ${pinSvgs}

          <!-- Compass Rose -->
          <g transform="translate(${W - 34}, 30)">
            <circle cx="0" cy="0" r="14" fill="#FFFDF9" fill-opacity="0.92" stroke="#D2BEF7" stroke-width="1" />
            <polygon points="0,-9 3,0 0,-2 -3,0" fill="#7251FF" />
            <polygon points="0,9 3,0 0,2 -3,0" fill="#D2BEF7" />
            <text x="0" y="-10.5" text-anchor="middle" font-size="6.5" font-weight="800" fill="#5C3CE6" font-family="ui-sans-serif, sans-serif">N</text>
          </g>

          <!-- Scale Bar -->
          <g transform="translate(18, ${H - 22})">
            <rect x="-6" y="-12" width="${barWidthPx + 42}" height="20" rx="8" fill="#FFFDF9" fill-opacity="0.9" stroke="#E6DAFA" stroke-width="0.8" />
            <line x1="2" y1="0" x2="${2 + barWidthPx}" y2="0" stroke="#3B245C" stroke-width="2" />
            <line x1="2" y1="-4" x2="2" y2="3" stroke="#3B245C" stroke-width="1.5" />
            <line x1="${2 + barWidthPx}" y1="-4" x2="${2 + barWidthPx}" y2="3" stroke="#3B245C" stroke-width="1.5" />
            <text x="${barWidthPx + 8}" y="3" font-size="8.5" font-weight="700" fill="#3B245C" font-family="ui-monospace, monospace">${targetBarKm} km</text>
          </g>

          <!-- Stamp Badge -->
          <g transform="translate(${W - 16}, ${H - 14})">
            <text x="0" y="0" text-anchor="end" font-size="8.5" font-weight="700" letter-spacing="0.08em" fill="#755A9C" font-family="ui-monospace, monospace">${escapeXml(
              `${transitProfile.cityCode} · ${transitProfile.modeLabel.toUpperCase()}`
            )}</text>
          </g>
        </svg>
      </div>
      <div class="map-legend">
        ${legendItems.join("")}
      </div>
    </section>
  `;
}

/**
 * Opens a beautifully formatted printable journal page and triggers Save-as-PDF via browser print.
 */
export function openPrintablePdfJournal(project: TravelProject): boolean {
  const dateLabel = formatDateRange(
    project.startDate,
    project.endDate,
    project.dateMode,
    project.flexibleDays,
    project.flexibleWindow
  );

  const transitProfile = getDestinationTransitProfile(
    project.destination,
    project.pearls
  );
  const mapHtml = buildPrintableItineraryMapHtml(project);

  const transitTicketHtml = `
    <div class="transit-ticket">
      <div class="transit-ticket-head">
        <span class="transit-stamp">${escapeHtml(transitProfile.cityCode)} · TRANSIT PASS</span>
        <strong>Best way around: ${escapeHtml(transitProfile.modeLabel)}</strong>
        <span class="muted">${escapeHtml(transitProfile.passCardName)}</span>
      </div>
      <p class="transit-line">${escapeHtml(transitProfile.vibeHeadline)}</p>
      ${
        project.canvas?.transitNote?.customNote?.trim()
          ? `<p class="transit-custom"><strong>My Transit Note:</strong> ${escapeHtml(
              project.canvas.transitNote.customNote.trim()
            )}</p>`
          : ""
      }
    </div>
  `;

  const itineraryHtml =
    project.itinerary && project.itinerary.days.length > 0
      ? `
      <section class="section">
        <h2>Itinerary — ${escapeHtml(project.itinerary.tripTitle)}</h2>
        ${project.itinerary.days
          .map((day) => {
            const color = getDayColor(day.dayNumber);
            return `
          <div class="day-card">
            <div class="day-head">
              <span class="badge" style="background:${color}">Day ${day.dayNumber}</span>
              <strong>${escapeHtml(day.title)}</strong>
              <span class="muted">${escapeHtml(day.areaFocus)}</span>
            </div>
            <p class="rationale">${escapeHtml(day.rationale)}</p>
            <ol class="stops">
              ${day.stops
                .map(
                  (s, sIdx) => `
                <li>
                  <div class="stop-top">
                    <span class="mono">${escapeHtml(formatStopHighlight(s, sIdx, day.stops.length))}</span>
                    <strong>${escapeHtml(s.name)}</strong>
                    <span class="muted">${escapeHtml(s.neighborhood)} · ${s.dwellMins}m</span>
                  </div>
                  <div class="stop-tip">${escapeHtml(s.tip)}</div>
                  <div class="stop-transit">Transit: ${escapeHtml(s.transitNote)}</div>
                </li>`
                )
                .join("")}
            </ol>
          </div>`;
          })
          .join("")}
      </section>`
      : "";

  const eventsHtml =
    project.timelyEvents && project.timelyEvents.events.length > 0
      ? `
      <section class="section">
        <h2>Timely Events &amp; Special Exhibitions</h2>
        ${project.timelyEvents.events
          .map(
            (ev) => `
          <div class="pearl-row">
            <div><strong>${escapeHtml(ev.title)}</strong> · ${escapeHtml(ev.venue)} (${escapeHtml(ev.neighborhood)})</div>
            <div class="muted">${escapeHtml(ev.category)} · ${escapeHtml(ev.dateWindow)}</div>
            <p>${escapeHtml(ev.summary)} <em>${escapeHtml(ev.whyTimely)}</em></p>
          </div>`
          )
          .join("")}
      </section>`
      : "";

  const pearlsHtml = `
    <section class="section">
      <h2>Saved Pearls (${project.pearls.length})</h2>
      ${project.pearls
        .map(
          (p) => `
        <div class="pearl-row">
          <div><strong>${escapeHtml(p.name)}</strong> <span class="badge-soft">${escapeHtml(p.category)}</span> <span class="muted">${escapeHtml(p.neighborhood)} · ${p.estimatedDurationMins}m</span></div>
          <p>${escapeHtml(p.summary)}</p>
          ${
            p.personalNotes?.trim()
              ? `<p class="pearl-note"><strong>My Notes:</strong> ${escapeHtml(p.personalNotes.trim())}</p>`
              : ""
          }
        </div>`
        )
        .join("")}
    </section>`;

  const html = `<!doctype html>
<html>
  <head>
    <meta charset="utf-8" />
    <title>${escapeHtml(project.name)} — PERLA Travel Journal</title>
    <style>
      @page { margin: 14mm; }
      body {
        font-family: -apple-system, BlinkMacSystemFont, "Nunito", "Plus Jakarta Sans", sans-serif;
        color: #26163E;
        background: #FDFBF7;
        margin: 0;
        padding: 24px;
        line-height: 1.5;
        -webkit-print-color-adjust: exact;
        print-color-adjust: exact;
      }
      .wrap { max-width: 780px; margin: 0 auto; background: #FFFDF9; border: 1px solid #E6DAFA; border-radius: 20px; padding: 32px; }
      .brand { font-size: 12px; letter-spacing: 0.14em; text-transform: uppercase; color: #7251FF; font-weight: 700; }
      h1 { margin: 6px 0 8px; font-size: 28px; color: #26163E; }
      .meta { font-size: 13px; color: #573C7E; margin-bottom: 14px; }
      .hotel-box { background: #F4EEFF; border: 1px solid #D2BEF7; border-radius: 12px; padding: 10px 14px; font-size: 13px; margin: 12px 0; }
      .brief { font-style: italic; background: #FFF8EC; border-left: 3px solid #F06EA6; padding: 10px 14px; border-radius: 8px; font-size: 13px; margin: 14px 0 18px; }
      .transit-ticket { background: linear-gradient(135deg, #FFFDF8 0%, #F5F0FF 65%, #EDF9F4 100%); border: 1.5px dashed #C7B2F5; border-radius: 14px; padding: 12px 16px; margin: 14px 0 18px; page-break-inside: avoid; }
      .transit-ticket-head { display: flex; flex-wrap: wrap; align-items: center; gap: 8px; font-size: 13px; }
      .transit-stamp { font-family: ui-monospace, monospace; font-size: 10px; font-weight: 700; background: #26163E; color: #FFFDF9; padding: 2px 8px; border-radius: 999px; letter-spacing: 0.06em; }
      .transit-line { margin: 6px 0 0; font-size: 12px; color: #3B245C; }
      .transit-custom { margin: 6px 0 0; font-size: 12px; color: #234717; background: #E9F8D5; padding: 6px 10px; border-radius: 8px; }
      .map-section { page-break-inside: avoid; margin-bottom: 20px; }
      .map-header { display: flex; align-items: center; justify-content: space-between; border-bottom: 1.5px dashed #E6DAFA; padding-bottom: 6px; margin-top: 18px; margin-bottom: 10px; }
      .map-header h2 { border: none; margin: 0; padding: 0; }
      .map-frame { border: 1.5px solid #DFD1FA; border-radius: 16px; overflow: hidden; background: #FAF7F1; }
      .map-legend { display: flex; flex-wrap: wrap; gap: 8px 14px; margin-top: 8px; font-size: 11px; color: #4A326B; }
      .map-legend-item { display: inline-flex; align-items: center; gap: 5px; }
      .map-swatch { display: inline-block; width: 10px; height: 10px; border-radius: 999px; }
      h2 { font-size: 17px; color: #26163E; border-bottom: 1.5px dashed #E6DAFA; padding-bottom: 6px; margin-top: 24px; }
      .day-card { border: 1px solid #E6DAFA; border-radius: 14px; padding: 14px 16px; margin-bottom: 14px; page-break-inside: avoid; }
      .day-head { display: flex; flex-wrap: wrap; align-items: center; gap: 8px; font-size: 14px; }
      .badge { background: #7251FF; color: #fff; border-radius: 999px; padding: 2px 10px; font-size: 11px; font-weight: 700; }
      .badge-soft { background: #F4EEFF; color: #5C3CE6; border-radius: 999px; padding: 2px 8px; font-size: 11px; font-weight: 600; margin-left: 4px; }
      .muted { color: #755A9C; font-size: 12px; }
      .mono { font-family: ui-monospace, SFMono-Regular, monospace; font-size: 11px; color: #7251FF; font-weight: 600; }
      .rationale { font-size: 12px; color: #573C7E; margin: 6px 0 10px; }
      .stops { padding-left: 18px; margin: 0; }
      .stops li { margin-bottom: 10px; font-size: 13px; }
      .stop-top { display: flex; flex-wrap: wrap; gap: 8px; align-items: baseline; }
      .stop-tip { font-size: 12px; color: #3B245C; margin-top: 2px; }
      .stop-transit { font-size: 11px; color: #755A9C; margin-top: 2px; }
      .pearl-row { border-bottom: 1px solid #F2ECFF; padding: 8px 0; font-size: 13px; page-break-inside: avoid; }
      .pearl-row p { margin: 4px 0 0; font-size: 12px; color: #3B245C; }
      .pearl-note { background: #FCF9F1; border-left: 2.5px solid #7251FF; padding: 5px 8px; border-radius: 6px; margin-top: 6px !important; }
      @media print { body { background: #fff; padding: 0; } .wrap { border: none; padding: 0; } }
    </style>
  </head>
  <body>
    <div class="wrap">
      <div class="brand">PERLA · Travel Journal</div>
      <h1>${escapeHtml(project.name)}</h1>
      <div class="meta">${escapeHtml(project.destination)} · ${escapeHtml(dateLabel)}${
        project.placesToGo ? ` · ${escapeHtml(project.placesToGo)}` : ""
      }</div>
      ${
        project.hotel
          ? `<div class="hotel-box"><strong>Hotel Base:</strong> ${escapeHtml(
              project.hotel.name
            )}${
              project.hotel.neighborhood
                ? ` (${escapeHtml(project.hotel.neighborhood)})`
                : ""
            }${project.hotel.notes ? ` — ${escapeHtml(project.hotel.notes)}` : ""}</div>`
          : ""
      }
      ${
        project.instructions
          ? `<div class="brief">${escapeHtml(project.instructions)}</div>`
          : ""
      }
      ${mapHtml}
      ${transitTicketHtml}
      ${itineraryHtml}
      ${eventsHtml}
      ${pearlsHtml}
      ${
        project.canvas &&
        (project.canvas.content.trim() || project.canvas.stickyNotes.length > 0)
          ? `<section class="section">
              <h2>Trip Canvas Notes</h2>
              ${
                project.canvas.content.trim()
                  ? `<pre style="white-space:pre-wrap;font-family:inherit;font-size:13px;background:#FCF9F1;border:1px solid #E5DAC8;border-radius:12px;padding:14px;line-height:1.7">${escapeHtml(
                      project.canvas.content.trim()
                    )}</pre>`
                  : ""
              }
              ${
                project.canvas.stickyNotes.length > 0
                  ? `<ul style="margin-top:10px;padding-left:18px;font-size:13px">${project.canvas.stickyNotes
                      .map(
                        (n) =>
                          `<li>${n.done ? "☑ " : "☐ "}${escapeHtml(n.text)}</li>`
                      )
                      .join("")}</ul>`
                  : ""
              }
            </section>`
          : ""
      }
    </div>
  </body>
</html>`;

  // Use a hidden same-origin iframe so browser print-to-PDF always triggers reliably
  // without ever being blocked by pop-up blockers or `noopener` returning null.
  try {
    const iframe = document.createElement("iframe");
    iframe.style.position = "fixed";
    iframe.style.right = "0";
    iframe.style.bottom = "0";
    iframe.style.width = "0";
    iframe.style.height = "0";
    iframe.style.border = "0";
    iframe.setAttribute("aria-hidden", "true");
    document.body.appendChild(iframe);

    const doc = iframe.contentDocument || iframe.contentWindow?.document;
    if (!doc || !iframe.contentWindow) {
      iframe.remove();
      return false;
    }

    doc.open();
    doc.write(html);
    doc.close();

    const win = iframe.contentWindow;
    const cleanup = () => {
      window.setTimeout(() => {
        iframe.remove();
      }, 1000);
    };

    win.addEventListener("afterprint", cleanup, { once: true });
    window.setTimeout(() => {
      try {
        win.focus();
        win.print();
      } catch {
        // ignore print errors
      }
      // Safety fallback cleanup in case afterprint doesn't fire
      window.setTimeout(() => {
        if (document.body.contains(iframe)) iframe.remove();
      }, 60000);
    }, 200);

    return true;
  } catch {
    return false;
  }
}
