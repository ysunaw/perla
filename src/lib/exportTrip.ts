import {
  formatDateRange,
  ItineraryDay,
  TravelProject,
} from "@/types/perla";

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
 * Generates a clean, Notion-ready Markdown travel journal & itinerary.
 */
export function buildNotionMarkdown(project: TravelProject): string {
  const dateLabel = formatDateRange(
    project.startDate,
    project.endDate,
    project.dateMode,
    project.flexibleDays,
    project.flexibleWindow
  );
  const fullMapUrl = buildGoogleMapsTripUrl(project);

  const lines: string[] = [
    `# ${project.name}`,
    ``,
    `> **Destination:** ${project.destination}  `,
    `> **Dates:** ${dateLabel}  `,
    ...(project.hotel
      ? [
          `> **Hotel Base:** [${project.hotel.name}](${buildSinglePinGoogleMapsUrl(
            project.hotel.name,
            project.hotel.lat,
            project.hotel.lng,
            project.hotel.neighborhood || project.destination
          )})${project.hotel.neighborhood ? ` (${project.hotel.neighborhood})` : ""}${
            project.hotel.notes ? ` — ${project.hotel.notes}` : ""
          }  `,
        ]
      : []),
    ...(project.placesToGo ? [`> **Neighborhoods:** ${project.placesToGo}  `] : []),
    `> **Google Map:** [Open Multi-Pin Route in Google Maps](${fullMapUrl})`,
    ``,
  ];

  if (project.instructions) {
    lines.push(`## Trip Brief & Vibe`, ``, project.instructions, ``);
  }

  if (project.itinerary && project.itinerary.days.length > 0) {
    lines.push(
      `## Itinerary — ${project.itinerary.tripTitle}`,
      `*Pace: ${project.itinerary.pace} · ${project.itinerary.days.length} days*`,
      ``
    );

    for (const day of project.itinerary.days) {
      const dayMapUrl = buildGoogleMapsTripUrl(project, day);
      lines.push(
        `### Day ${day.dayNumber}: ${day.title}`,
        `**Areas:** ${day.areaFocus} · [Open Day ${day.dayNumber} in Google Maps](${dayMapUrl})`,
        `> ${day.rationale}`,
        ``
      );
      day.stops.forEach((stop, i) => {
        const pinUrl = buildSinglePinGoogleMapsUrl(
          stop.name,
          stop.lat,
          stop.lng,
          stop.neighborhood || project.destination
        );
        lines.push(
          `- [ ] **${i + 1}. ${stop.timeBlock} — [${stop.name}](${pinUrl})** (${stop.neighborhood} · ${stop.category} · ${stop.dwellMins}m)`,
          `  - *Tip:* ${stop.tip}`,
          `  - *Transit:* ${stop.transitNote}`
        );
      });
      lines.push(``);
    }
  }

  if (project.timelyEvents && project.timelyEvents.events.length > 0) {
    lines.push(
      `## Timely Events & Special Exhibitions`,
      `*Window: ${project.timelyEvents.dateSummary}*`,
      ``
    );
    for (const ev of project.timelyEvents.events) {
      const evUrl = buildSinglePinGoogleMapsUrl(
        `${ev.venue} ${ev.neighborhood}`,
        ev.lat,
        ev.lng
      );
      lines.push(
        `- **${ev.title}** @ [${ev.venue}](${evUrl}) (${ev.neighborhood}) — *${ev.category} · ${ev.dateWindow}*`,
        `  - ${ev.summary}`,
        `  - *Why now:* ${ev.whyTimely}`
      );
    }
    lines.push(``);
  }

  lines.push(`## All Saved Pearls (${project.pearls.length})`, ``);
  if (project.pearls.length === 0) {
    lines.push(`*No pearls saved yet.*`, ``);
  } else {
    lines.push(
      `| Pearl | Category | Neighborhood | Dwell | Notes | Map |`,
      `| :--- | :--- | :--- | :--- | :--- | :--- |`
    );
    for (const p of project.pearls) {
      const url = buildSinglePinGoogleMapsUrl(
        p.name,
        p.lat,
        p.lng,
        p.neighborhood || project.destination
      );
      const safeSummary = p.summary.replace(/\|/g, "\\|").replace(/\n/g, " ");
      lines.push(
        `| **${p.name}** | ${p.category} | ${p.neighborhood} | ${p.estimatedDurationMins}m | ${safeSummary} | [Pin](${url}) |`
      );
    }
    lines.push(``);
  }

  if (
    project.canvas &&
    (project.canvas.content.trim() || project.canvas.stickyNotes.length > 0)
  ) {
    lines.push(`## Trip Canvas Notes`, ``);
    if (project.canvas.content.trim()) {
      lines.push(project.canvas.content.trim(), ``);
    }
    if (project.canvas.stickyNotes.length > 0) {
      lines.push(`### Sticky Notes`, ``);
      for (const note of project.canvas.stickyNotes) {
        lines.push(`- [${note.done ? "x" : " "}] ${note.text}`);
      }
      lines.push(``);
    }
  }

  lines.push(`---`, `*Exported from perla*`);
  return lines.join("\n");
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

  const itineraryHtml =
    project.itinerary && project.itinerary.days.length > 0
      ? `
      <section class="section">
        <h2>Itinerary — ${escapeHtml(project.itinerary.tripTitle)}</h2>
        ${project.itinerary.days
          .map(
            (day) => `
          <div class="day-card">
            <div class="day-head">
              <span class="badge">Day ${day.dayNumber}</span>
              <strong>${escapeHtml(day.title)}</strong>
              <span class="muted">${escapeHtml(day.areaFocus)}</span>
            </div>
            <p class="rationale">${escapeHtml(day.rationale)}</p>
            <ol class="stops">
              ${day.stops
                .map(
                  (s) => `
                <li>
                  <div class="stop-top">
                    <span class="mono">${escapeHtml(s.timeBlock)}</span>
                    <strong>${escapeHtml(s.name)}</strong>
                    <span class="muted">${escapeHtml(s.neighborhood)} · ${s.dwellMins}m</span>
                  </div>
                  <div class="stop-tip">${escapeHtml(s.tip)}</div>
                  <div class="stop-transit">Transit: ${escapeHtml(s.transitNote)}</div>
                </li>`
                )
                .join("")}
            </ol>
          </div>`
          )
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
      @page { margin: 16mm; }
      body {
        font-family: -apple-system, BlinkMacSystemFont, "Nunito", "Plus Jakarta Sans", sans-serif;
        color: #26163E;
        background: #FDFBF7;
        margin: 0;
        padding: 24px;
        line-height: 1.5;
      }
      .wrap { max-width: 780px; margin: 0 auto; background: #FFFDF9; border: 1px solid #E6DAFA; border-radius: 20px; padding: 32px; }
      .brand { font-size: 12px; letter-spacing: 0.14em; text-transform: uppercase; color: #7251FF; font-weight: 700; }
      h1 { margin: 6px 0 8px; font-size: 28px; color: #26163E; }
      .meta { font-size: 13px; color: #573C7E; margin-bottom: 14px; }
      .hotel-box { background: #F4EEFF; border: 1px solid #D2BEF7; border-radius: 12px; padding: 10px 14px; font-size: 13px; margin: 12px 0; }
      .brief { font-style: italic; background: #FFF8EC; border-left: 3px solid #F06EA6; padding: 10px 14px; border-radius: 8px; font-size: 13px; margin: 14px 0 22px; }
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
