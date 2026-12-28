/**
 * Server-side helper to resolve shortened Google Maps URLs (maps.app.goo.gl, goo.gl/maps),
 * scrape page <title>/og:title + coordinates, and geocode hotel/place names via Nominatim
 * so Maps links and Hotel lookups work reliably across all cities.
 */

export interface ResolvedPlaceHint {
  url?: string;
  finalUrl?: string;
  name?: string;
  lat?: number;
  lng?: number;
  neighborhood?: string;
  address?: string;
}

const URL_REGEX = /https?:\/\/[^\s"'<>()]+/i;

export function extractUrlFromText(text: string): string | null {
  const m = text.match(URL_REGEX);
  if (!m?.[0]) return null;
  return m[0].replace(/[.,;!?\]]+$/, "");
}

export function parseCoordsFromUrlOrHtml(
  input: string
): { lat: number; lng: number } | null {
  // 1. Google Maps !3dLAT!4dLNG (exact pin coordinates!)
  const bangMatch = input.match(/!3d(-?\d+\.\d+)!4d(-?\d+\.\d+)/);
  if (bangMatch) {
    const lat = Number(bangMatch[1]);
    const lng = Number(bangMatch[2]);
    if (isValidCoord(lat, lng)) return { lat, lng };
  }

  // 2. Google Maps /@LAT,LNG
  const atMatch = input.match(/@(-?\d+\.\d+),\s*(-?\d+\.\d+)/);
  if (atMatch) {
    const lat = Number(atMatch[1]);
    const lng = Number(atMatch[2]);
    if (isValidCoord(lat, lng)) return { lat, lng };
  }

  // 3. Query param ?q=LAT,LNG or ?ll=LAT,LNG
  const qMatch = input.match(/[?&](?:q|ll)=(-?\d+\.\d+)(?:%2C|,)\s*(-?\d+\.\d+)/i);
  if (qMatch) {
    const lat = Number(qMatch[1]);
    const lng = Number(qMatch[2]);
    if (isValidCoord(lat, lng)) return { lat, lng };
  }

  return null;
}

function isValidCoord(lat: number, lng: number): boolean {
  return (
    Number.isFinite(lat) &&
    Number.isFinite(lng) &&
    lat >= -90 &&
    lat <= 90 &&
    lng >= -180 &&
    lng <= 180 &&
    !(lat === 0 && lng === 0)
  );
}

export function parsePlaceNameFromGoogleUrl(url: string): string | undefined {
  const placeMatch = url.match(/\/maps\/place\/([^/@?]+)/i);
  if (placeMatch?.[1]) {
    try {
      return decodeURIComponent(placeMatch[1].replace(/\+/g, " ")).trim();
    } catch {
      return placeMatch[1].replace(/\+/g, " ").trim();
    }
  }
  const queryMatch = url.match(/[?&](?:q|query)=([^&]+)/i);
  if (queryMatch?.[1]) {
    try {
      const decoded = decodeURIComponent(queryMatch[1].replace(/\+/g, " ")).trim();
      if (!/^-?\d+\.\d+,\s*-?\d+\.\d+$/.test(decoded)) {
        return decoded;
      }
    } catch {
      // ignore
    }
  }
  return undefined;
}

function extractTitleFromHtml(html: string): string | undefined {
  const ogTitle =
    html.match(/<meta[^>]+property=["']og:title["'][^>]+content=["']([^"']+)["']/i) ||
    html.match(/<meta[^>]+content=["']([^"']+)["'][^>]+property=["']og:title["']/i);
  if (ogTitle?.[1]) {
    return cleanMetaTitle(ogTitle[1]);
  }
  const titleTag = html.match(/<title[^>]*>([^<]+)<\/title>/i);
  if (titleTag?.[1]) {
    return cleanMetaTitle(titleTag[1]);
  }
  return undefined;
}

function cleanMetaTitle(raw: string): string {
  return raw
    .replace(/\s*[-–|·]\s*Google Maps.*$/i, "")
    .replace(/\s*\|\s*Instagram.*$/i, "")
    .replace(/&amp;/g, "&")
    .replace(/&#39;/g, "'")
    .replace(/&quot;/g, '"')
    .trim();
}

/**
 * Blocks loopback, link-local, RFC1918 private networks, and internal hostnames
 * to prevent SSRF when resolving user-pasted links server-side.
 */
export function isSafePublicUrl(rawUrl: string): boolean {
  try {
    const parsed = new URL(rawUrl);
    if (parsed.protocol !== "http:" && parsed.protocol !== "https:") {
      return false;
    }
    const host = parsed.hostname.toLowerCase().replace(/^\[|\]$/g, "");
    if (
      !host ||
      host === "localhost" ||
      host.endsWith(".localhost") ||
      host.endsWith(".local") ||
      host.endsWith(".internal") ||
      host === "0.0.0.0" ||
      host === "::1" ||
      host === "::"
    ) {
      return false;
    }

    // Reject raw IPv4 private / loopback / link-local / cloud metadata addresses
    const ipv4 = host.match(/^(\d{1,3})\.(\d{1,3})\.(\d{1,3})\.(\d{1,3})$/);
    if (ipv4) {
      const [a, b] = [Number(ipv4[1]), Number(ipv4[2])];
      if (a === 10 || a === 127 || a === 0) return false;
      if (a === 169 && b === 254) return false;
      if (a === 192 && b === 168) return false;
      if (a === 172 && b >= 16 && b <= 31) return false;
      if (a === 100 && b >= 64 && b <= 127) return false;
    }

    // Reject IPv6 private / link-local / unique-local prefixes
    if (host.includes(":")) {
      if (
        host.startsWith("fc") ||
        host.startsWith("fd") ||
        host.startsWith("fe80") ||
        host.startsWith("::ffff:127.") ||
        host.startsWith("::ffff:10.") ||
        host.startsWith("::ffff:192.168.") ||
        host.startsWith("::ffff:169.254.")
      ) {
        return false;
      }
    }

    return true;
  } catch {
    return false;
  }
}

const GEO_CACHE_TTL_MS = 5 * 60 * 1000;
const GEO_CACHE_MAX = 200;
const searchCache = new Map<
  string,
  { expiresAt: number; data: ResolvedPlaceHint[] }
>();

function readSearchCache(key: string): ResolvedPlaceHint[] | null {
  const entry = searchCache.get(key);
  if (!entry) return null;
  if (Date.now() > entry.expiresAt) {
    searchCache.delete(key);
    return null;
  }
  return entry.data;
}

function writeSearchCache(key: string, data: ResolvedPlaceHint[]): void {
  if (searchCache.size >= GEO_CACHE_MAX) {
    const firstKey = searchCache.keys().next().value;
    if (firstKey !== undefined) searchCache.delete(firstKey);
  }
  searchCache.set(key, {
    expiresAt: Date.now() + GEO_CACHE_TTL_MS,
    data,
  });
}

/**
 * Follows redirects on a pasted URL (e.g. maps.app.goo.gl) to recover real
 * place name and coordinates. Fails softly with a short timeout so it never hangs.
 */
export async function resolvePastedUrl(
  rawUrl: string
): Promise<ResolvedPlaceHint> {
  const hint: ResolvedPlaceHint = {
    url: rawUrl,
    name: parsePlaceNameFromGoogleUrl(rawUrl),
  };

  const directCoords = parseCoordsFromUrlOrHtml(rawUrl);
  if (directCoords) {
    hint.lat = directCoords.lat;
    hint.lng = directCoords.lng;
  }

  // Only perform outbound HTTP resolution for verified safe public http(s) URLs
  if (!isSafePublicUrl(rawUrl)) return hint;

  try {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 4500);

    const res = await fetch(rawUrl, {
      method: "GET",
      redirect: "follow",
      signal: controller.signal,
      headers: {
        "User-Agent":
          "Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/124.0.0.0 Safari/537.36",
        "Accept-Language": "en-US,en;q=0.9",
      },
    });
    clearTimeout(timer);

    if (res.url && isSafePublicUrl(res.url)) {
      hint.finalUrl = res.url;
      const finalCoords = parseCoordsFromUrlOrHtml(res.url);
      if (finalCoords) {
        hint.lat = finalCoords.lat;
        hint.lng = finalCoords.lng;
      }
      const urlName = parsePlaceNameFromGoogleUrl(res.url);
      if (urlName && !hint.name) {
        hint.name = urlName;
      }
    }

    const contentType = res.headers.get("content-type") || "";
    if (contentType.includes("text/html")) {
      const html = (await res.text()).slice(0, 60000);
      const htmlCoords = parseCoordsFromUrlOrHtml(html);
      if (htmlCoords && (hint.lat === undefined || hint.lng === undefined)) {
        hint.lat = htmlCoords.lat;
        hint.lng = htmlCoords.lng;
      }
      const htmlTitle = extractTitleFromHtml(html);
      if (htmlTitle && htmlTitle.length > 2 && !/^google maps$/i.test(htmlTitle)) {
        hint.name = hint.name || htmlTitle;
      }
    }
  } catch {
    // Soft fallback if network is unavailable or blocked
  }

  return hint;
}

/**
 * Free OpenStreetMap Nominatim geocoder fallback for resolving any hotel or place name
 * into real coordinates & neighborhood when URL coords aren't present.
 */
export async function geocodePlaceName(
  query: string,
  cityContext?: string
): Promise<ResolvedPlaceHint | null> {
  const matches = await searchPlaces(query, cityContext, 1);
  return matches[0] || null;
}

/**
 * Live multi-result place / hotel search via OpenStreetMap Nominatim (works in browser & server).
 */
export async function searchPlaces(
  query: string,
  cityContext?: string,
  limit = 5
): Promise<ResolvedPlaceHint[]> {
  const cleanQuery = query.trim();
  if (cleanQuery.length < 2) return [];

  const fullQuery =
    cityContext &&
    !cleanQuery.toLowerCase().includes(cityContext.split(",")[0].toLowerCase())
      ? `${cleanQuery}, ${cityContext}`
      : cleanQuery;

  const cacheKey = `${fullQuery.toLowerCase()}|${limit}`;
  const cached = readSearchCache(cacheKey);
  if (cached) return cached;

  try {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 4000);
    const url = `https://nominatim.openstreetmap.org/search?format=jsonv2&addressdetails=1&limit=${limit}&q=${encodeURIComponent(
      fullQuery
    )}`;

    const headers: Record<string, string> = {
      "Accept-Language": "en",
    };
    if (typeof window === "undefined") {
      headers["User-Agent"] =
        "PERLA-Travel-Journal/1.0 (https://github.com/ysunaw/perla)";
    }

    const res = await fetch(url, { signal: controller.signal, headers });
    clearTimeout(timer);
    if (!res.ok) return [];

    const rows = (await res.json()) as Array<{
      lat: string;
      lon: string;
      name?: string;
      display_name?: string;
      address?: Record<string, string>;
    }>;

    const results = rows
      .map((row) => {
        const lat = Number(row.lat);
        const lng = Number(row.lon);
        if (!isValidCoord(lat, lng)) return null;
        const addr = row.address || {};
        const neighborhood =
          addr.neighbourhood ||
          addr.suburb ||
          addr.quarter ||
          addr.city_district ||
          addr.borough ||
          addr.city ||
          addr.town;
        return {
          name:
            row.name ||
            row.display_name?.split(",")[0]?.trim() ||
            cleanQuery,
          lat,
          lng,
          neighborhood,
          address: row.display_name,
        } as ResolvedPlaceHint;
      })
      .filter((item): item is ResolvedPlaceHint => item !== null);

    writeSearchCache(cacheKey, results);
    return results;
  } catch {
    return [];
  }
}

export function haversineDistanceKm(
  a: { lat: number; lng: number },
  b: { lat: number; lng: number }
): number {
  const toRad = (deg: number) => (deg * Math.PI) / 180;
  const R = 6371;
  const dLat = toRad(b.lat - a.lat);
  const dLng = toRad(b.lng - a.lng);
  const s =
    Math.sin(dLat / 2) ** 2 +
    Math.cos(toRad(a.lat)) * Math.cos(toRad(b.lat)) * Math.sin(dLng / 2) ** 2;
  return 2 * R * Math.asin(Math.sqrt(s));
}

export function formatDistanceFromHotel(
  hotel: { name: string; lat: number; lng: number },
  spot: { lat: number; lng: number }
): { km: number; label: string; isWalkable: boolean } {
  const km = haversineDistanceKm(hotel, spot);
  if (km < 1.35) {
    const mins = Math.max(2, Math.round(km * 13));
    return {
      km,
      label: `~${mins} min walk from hotel`,
      isWalkable: true,
    };
  }
  const transitMins = Math.max(8, Math.round(km * 4 + 6));
  return {
    km,
    label: `~${transitMins} min (${km.toFixed(1)} km) from hotel`,
    isWalkable: false,
  };
}
