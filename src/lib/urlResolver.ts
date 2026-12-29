/**
 * Place & link resolution + factual enrichment helpers.
 *
 * Resolves shortened Google Maps / Apple Maps / Yelp / editorial / social links,
 * extracts real place names, coordinates, JSON-LD / OpenGraph / Google Maps meta tags,
 * enriches via OpenStreetMap Nominatim (forward & reverse with extratags) and
 * Wikipedia REST summaries so saved Pearls display the real place name, real
 * neighborhood, and true factual descriptions — never generic placeholders.
 */

export interface ResolvedPlaceHint {
  url?: string;
  finalUrl?: string;
  name?: string;
  lat?: number;
  lng?: number;
  exactPinCoords?: boolean;
  neighborhood?: string;
  city?: string;
  address?: string;
  description?: string;
  categoryHint?: string;
  cuisine?: string;
  websiteUrl?: string;
  wikipediaTitle?: string;
  osmClass?: string;
  osmType?: string;
  ratingText?: string;
  wikiSummary?: string;
}

export interface EnrichedPlaceResult {
  resolved: boolean;
  unresolvedReason?: string;
  hint: ResolvedPlaceHint;
  name: string;
  lat?: number;
  lng?: number;
  category: string;
  neighborhood?: string;
  address?: string;
  summary: string;
  vibeTags: string[];
  estimatedDurationMins: number;
  websiteUrl?: string;
}

const URL_REGEX = /https?:\/\/[^\s"'<>()]+/i;

const GENERIC_PLACE_NAMES = new Set([
  "google maps",
  "google",
  "maps",
  "apple maps",
  "before you continue",
  "before you continue to google maps",
  "consent",
  "sign in",
  "log in",
  "login",
  "instagram",
  "tiktok",
  "tiktok - make your day",
  "yelp",
  "tripadvisor",
  "just a moment...",
  "just a moment",
  "access denied",
  "attention required",
  "page not found",
  "not found",
  "404",
  "403 forbidden",
  "error",
  "curated discovery",
  "saved spot",
  "saved link",
  "untitled",
  "untitled pearl",
  "home",
  "search",
]);

const BOILERPLATE_DESCRIPTION_PATTERNS: RegExp[] = [
  /find local businesses, view maps and get driving directions in google maps/i,
  /create an account or log in to instagram/i,
  /see instagram photos and videos/i,
  /tiktok\s*[-–—|]?\s*trends start here/i,
  /make your day/i,
  /enable javascript/i,
  /before you continue to google/i,
  /we use cookies/i,
  /your browser is not supported/i,
  /access to this page has been denied/i,
  /please verify you are a human/i,
];

const AGGREGATOR_HOSTS = [
  "google.",
  "goo.gl",
  "maps.app.goo.gl",
  "share.google",
  "maps.apple.com",
  "maps.apple",
  "instagram.com",
  "tiktok.com",
  "vm.tiktok.com",
  "vt.tiktok.com",
  "yelp.com",
  "tripadvisor.",
  "foursquare.com",
  "wikipedia.org",
  "openstreetmap.org",
  "xiaohongshu.com",
  "xhslink.com",
  "youtube.com",
  "youtu.be",
  "reddit.com",
  "pinterest.",
  "facebook.com",
  "fb.com",
  "x.com",
  "twitter.com",
];

export function extractUrlFromText(text: string): string | null {
  const m = text.match(URL_REGEX);
  if (!m?.[0]) return null;
  return m[0].replace(/[.,;!?\]]+$/, "");
}

export function isGenericPlaceName(name?: string | null): boolean {
  if (!name) return true;
  const cleaned = name.trim().toLowerCase();
  if (cleaned.length < 2) return true;
  if (GENERIC_PLACE_NAMES.has(cleaned)) return true;
  if (/^https?:\/\//i.test(cleaned)) return true;
  if (/^-?\d+(\.\d+)?,\s*-?\d+(\.\d+)?$/.test(cleaned)) return true;
  if (/^(www\.)?[a-z0-9-]+\.[a-z]{2,}$/i.test(cleaned)) return true;
  return false;
}

function isBoilerplateDescription(desc?: string | null): boolean {
  if (!desc) return true;
  const trimmed = desc.trim();
  if (trimmed.length < 12) return true;
  return BOILERPLATE_DESCRIPTION_PATTERNS.some((re) => re.test(trimmed));
}

function isAggregatorHost(urlStr: string): boolean {
  try {
    const host = new URL(urlStr).hostname.toLowerCase();
    return AGGREGATOR_HOSTS.some((h) => host.includes(h));
  } catch {
    return true;
  }
}

function decodeHtmlEntities(raw: string): string {
  return raw
    .replace(/&amp;/g, "&")
    .replace(/&lt;/g, "<")
    .replace(/&gt;/g, ">")
    .replace(/&quot;/g, '"')
    .replace(/&#39;|&apos;|&#x27;/gi, "'")
    .replace(/&nbsp;/g, " ")
    .replace(/&middot;|&#183;|&#xb7;/gi, "·")
    .replace(/&mdash;|&#8212;/gi, "—")
    .replace(/&ndash;|&#8211;/gi, "–")
    .replace(/&#(\d+);/g, (_, dec) => {
      const code = Number(dec);
      return Number.isFinite(code) && code > 0 && code < 0x10ffff
        ? String.fromCodePoint(code)
        : "";
    })
    .replace(/&#x([0-9a-f]+);/gi, (_, hex) => {
      const code = parseInt(hex, 16);
      return Number.isFinite(code) && code > 0 && code < 0x10ffff
        ? String.fromCodePoint(code)
        : "";
    })
    .replace(/\s+/g, " ")
    .trim();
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

export function parseCoordsFromUrlOrHtml(
  input: string
): { lat: number; lng: number; exact?: boolean } | null {
  // 1. Google Maps !3dLAT!4dLNG (exact pin coordinates!)
  const bangMatch = input.match(/!3d(-?\d+\.\d+)!4d(-?\d+\.\d+)/);
  if (bangMatch) {
    const lat = Number(bangMatch[1]);
    const lng = Number(bangMatch[2]);
    if (isValidCoord(lat, lng)) return { lat, lng, exact: true };
  }

  // 2. Google Maps /@LAT,LNG (viewport center, close to pin)
  const atMatch = input.match(/@(-?\d+\.\d+),\s*(-?\d+\.\d+)/);
  if (atMatch) {
    const lat = Number(atMatch[1]);
    const lng = Number(atMatch[2]);
    if (isValidCoord(lat, lng)) return { lat, lng };
  }

  // 3. Query param ?q=LAT,LNG, ?ll=LAT,LNG, ?sll=LAT,LNG, ?center=LAT,LNG
  const qMatch = input.match(
    /[?&](?:q|ll|sll|center|daddr)=(-?\d+\.\d+)(?:%2C|,)\s*(-?\d+\.\d+)/i
  );
  if (qMatch) {
    const lat = Number(qMatch[1]);
    const lng = Number(qMatch[2]);
    if (isValidCoord(lat, lng)) return { lat, lng, exact: true };
  }

  // 4. OpenGraph place:location meta tags
  const ogLat = extractMetaContent(input, "property", "place:location:latitude");
  const ogLng = extractMetaContent(input, "property", "place:location:longitude");
  if (ogLat && ogLng) {
    const lat = Number(ogLat);
    const lng = Number(ogLng);
    if (isValidCoord(lat, lng)) return { lat, lng, exact: true };
  }

  return null;
}

function safeDecodeComponent(str: string): string {
  try {
    return decodeURIComponent(str.replace(/\+/g, " ")).trim();
  } catch {
    return str.replace(/\+/g, " ").trim();
  }
}

function humanizeSlug(slug: string): string {
  return slug
    .replace(/[-_]+/g, " ")
    .replace(/\s+/g, " ")
    .trim()
    .replace(/\b([a-z])/g, (m) => m.toUpperCase());
}

/**
 * Extracts a real place name directly from known map/review/wiki URL patterns.
 * Returns undefined for opaque shorteners (maps.app.goo.gl, share.google, ig/reel, etc.).
 */
export function parsePlaceNameFromGoogleUrl(url: string): string | undefined {
  // Google Maps /maps/place/<Place+Name>
  const placeMatch = url.match(/\/maps\/place\/([^/@?#]+)/i);
  if (placeMatch?.[1]) {
    const decoded = safeDecodeComponent(placeMatch[1]);
    if (!isGenericPlaceName(decoded)) return decoded;
  }

  // Google Maps /maps/search/<Place+Name>
  const searchMatch = url.match(/\/maps\/search\/([^/@?#]+)/i);
  if (searchMatch?.[1]) {
    const decoded = safeDecodeComponent(searchMatch[1]);
    if (!isGenericPlaceName(decoded)) return decoded;
  }

  // Google Maps / Apple Maps query params (?q=, ?query=, ?name=)
  try {
    const parsed = new URL(url);
    const host = parsed.hostname.toLowerCase();

    // Unwrap consent.google.com?continue=...
    if (host.includes("consent.google.")) {
      const cont = parsed.searchParams.get("continue");
      if (cont && /^https?:\/\//i.test(cont)) {
        return parsePlaceNameFromGoogleUrl(cont);
      }
    }

    if (
      host.includes("google.") ||
      host.includes("maps.apple")
    ) {
      const candidate =
        parsed.searchParams.get("name") ||
        parsed.searchParams.get("q") ||
        parsed.searchParams.get("query");
      if (candidate) {
        const cleaned = candidate.trim();
        if (
          !isGenericPlaceName(cleaned) &&
          !/^(loc:|cid:|ftid:)/i.test(cleaned)
        ) {
          return cleaned;
        }
      }
    }

    // Yelp: https://www.yelp.com/biz/joes-pizza-new-york-4
    if (host.includes("yelp.")) {
      const bizMatch = parsed.pathname.match(/^\/biz\/([a-z0-9-]+)/i);
      if (bizMatch?.[1]) {
        const stripped = bizMatch[1].replace(/-\d+$/, "");
        const name = humanizeSlug(stripped);
        if (!isGenericPlaceName(name)) return name;
      }
    }

    // TripAdvisor: ...-Reviews-Place_Name-City.html
    if (host.includes("tripadvisor.")) {
      const taMatch = parsed.pathname.match(/Reviews-([^-]+)-/i);
      if (taMatch?.[1]) {
        const name = safeDecodeComponent(taMatch[1]).replace(/_/g, " ").trim();
        if (!isGenericPlaceName(name)) return name;
      }
    }

    // Wikipedia: https://en.wikipedia.org/wiki/Central_Park
    if (host.includes("wikipedia.org")) {
      const wikiMatch = parsed.pathname.match(/^\/wiki\/([^#?]+)/i);
      if (wikiMatch?.[1] && !wikiMatch[1].includes(":")) {
        const name = safeDecodeComponent(wikiMatch[1]).replace(/_/g, " ").trim();
        if (!isGenericPlaceName(name)) return name;
      }
    }
  } catch {
    // Fallback regex for malformed/partial URLs
    const queryMatch = url.match(/[?&](?:q|query|name)=([^&]+)/i);
    if (queryMatch?.[1]) {
      const decoded = safeDecodeComponent(queryMatch[1]);
      if (!isGenericPlaceName(decoded)) return decoded;
    }
  }

  return undefined;
}

/**
 * Quote-safe <meta> attribute extractor.
 * Properly handles apostrophes inside double-quoted attributes (e.g. content="Joe's Pizza")
 * and double quotes inside single-quoted attributes.
 */
function extractMetaContent(
  html: string,
  attrName: "property" | "name" | "itemprop",
  attrValue: string
): string | undefined {
  const escaped = attrValue.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
  const metaTagRe = /<meta\b[^>]*>/gi;
  const attrMatchRe = new RegExp(
    `\\b${attrName}\\s*=\\s*(?:"${escaped}"|'${escaped}')`,
    "i"
  );
  const contentRe = /\bcontent\s*=\s*(?:"([^"]*)"|'([^']*)')/i;

  let m: RegExpExecArray | null;
  while ((m = metaTagRe.exec(html)) !== null) {
    const tag = m[0];
    if (!attrMatchRe.test(tag)) continue;
    const cm = tag.match(contentRe);
    const val = cm?.[1] ?? cm?.[2];
    if (val && val.trim()) {
      return decodeHtmlEntities(val);
    }
  }
  return undefined;
}

function extractCanonicalUrl(html: string): string | undefined {
  const linkRe = /<link\b[^>]*>/gi;
  let m: RegExpExecArray | null;
  while ((m = linkRe.exec(html)) !== null) {
    const tag = m[0];
    if (!/\brel\s*=\s*(?:"canonical"|'canonical')/i.test(tag)) continue;
    const hm = tag.match(/\bhref\s*=\s*(?:"([^"]*)"|'([^']*)')/i);
    const href = hm?.[1] ?? hm?.[2];
    if (href && /^https?:\/\//i.test(href)) {
      return decodeHtmlEntities(href);
    }
  }
  return undefined;
}

function cleanMetaTitle(raw: string): string {
  return decodeHtmlEntities(raw)
    .replace(/\s*[-–—|·]\s*Google Maps.*$/i, "")
    .replace(/\s*[-–—|·]\s*Apple Maps.*$/i, "")
    .replace(/\s*\|\s*Instagram.*$/i, "")
    .replace(/\s*on Instagram.*$/i, "")
    .replace(/\s*[-–—|]\s*TikTok.*$/i, "")
    .replace(/\s*[-–—|]\s*Yelp.*$/i, "")
    .replace(/\s*[-–—|]\s*Tripadvisor.*$/i, "")
    .replace(/\s*[-–—|]\s*Wikipedia.*$/i, "")
    .replace(/\s*[-–—|]\s*(The Infatuation|Eater[^|]*|Time Out[^|]*|Atlas Obscura|Foursquare).*$/i, "")
    .trim();
}

/**
 * Splits Google Maps title strings like "Joe's Pizza · 7 Carmine St, New York, NY 10014"
 * into clean place name + address.
 */
function splitGoogleMapsTitle(rawTitle: string): {
  name: string;
  address?: string;
} {
  const cleaned = cleanMetaTitle(rawTitle);
  const parts = cleaned.split(/\s*·\s*/);
  if (parts.length >= 2) {
    const first = parts[0].trim();
    const rest = parts.slice(1).join(", ").trim();
    // Address usually contains a digit or comma (street/city)
    if (first.length >= 2 && (/\d/.test(rest) || rest.includes(","))) {
      return { name: first, address: rest };
    }
  }
  return { name: cleaned };
}

/**
 * Parses Google Maps itemprop/og description like "★★★★☆ · Pizza restaurant" or
 * "4.7 ★ · Coffee shop · $$" into ratingText & categoryHint.
 */
function parseGoogleMapsDescription(rawDesc: string): {
  ratingText?: string;
  categoryHint?: string;
  cleanDescription?: string;
} {
  const cleaned = decodeHtmlEntities(rawDesc);
  if (isBoilerplateDescription(cleaned)) return {};

  // e.g. "★★★★☆ · Pizza restaurant" or "★★★★★ · Coffee shop"
  const starParts = cleaned.split(/\s*·\s*/);
  if (starParts.length >= 2 && /[★☆]|\d\.\d/.test(starParts[0])) {
    const ratingPart = starParts[0].trim();
    const restParts = starParts
      .slice(1)
      .map((s) => s.trim())
      .filter((s) => s && !/^\$+$/.test(s));
    const categoryHint = restParts[0];
    return {
      ratingText: ratingPart,
      categoryHint,
    };
  }

  return { cleanDescription: cleaned };
}

interface JsonLdExtracted {
  name?: string;
  description?: string;
  categoryHint?: string;
  cuisine?: string;
  address?: string;
  neighborhood?: string;
  city?: string;
  lat?: number;
  lng?: number;
  websiteUrl?: string;
}

const PLACE_SCHEMA_TYPES = new Set([
  "place",
  "localbusiness",
  "restaurant",
  "cafeorcoffeeshop",
  "bakery",
  "barorpub",
  "nightclub",
  "museum",
  "artgallery",
  "touristattraction",
  "park",
  "landmarksorhistoricalbuildings",
  "store",
  "shoppingcenter",
  "bookstore",
  "hotel",
  "lodgingbusiness",
  "foodestablishment",
  "winery",
  "brewery",
  "icecreamshop",
  "fastfoodrestaurant",
  "performingartstheater",
  "library",
  "garden",
]);

function flattenJsonLdNodes(parsed: unknown): Record<string, unknown>[] {
  const out: Record<string, unknown>[] = [];
  const visit = (node: unknown) => {
    if (!node || typeof node !== "object") return;
    if (Array.isArray(node)) {
      node.forEach(visit);
      return;
    }
    const obj = node as Record<string, unknown>;
    out.push(obj);
    if (Array.isArray(obj["@graph"])) {
      obj["@graph"].forEach(visit);
    }
  };
  visit(parsed);
  return out;
}

function extractJsonLdFromHtml(html: string): JsonLdExtracted {
  const result: JsonLdExtracted = {};
  const scriptRe =
    /<script\b[^>]*type\s*=\s*(?:"application\/ld\+json"|'application\/ld\+json')[^>]*>([\s\S]*?)<\/script>/gi;

  let m: RegExpExecArray | null;
  while ((m = scriptRe.exec(html)) !== null) {
    const rawJson = m[1]?.trim();
    if (!rawJson || rawJson.length > 100_000) continue;
    try {
      const parsed = JSON.parse(rawJson);
      const nodes = flattenJsonLdNodes(parsed);

      // Prefer Place / LocalBusiness / Restaurant nodes
      const sorted = [...nodes].sort((a, b) => {
        const typeA = String(Array.isArray(a["@type"]) ? a["@type"][0] : a["@type"] || "").toLowerCase();
        const typeB = String(Array.isArray(b["@type"]) ? b["@type"][0] : b["@type"] || "").toLowerCase();
        const matchA = PLACE_SCHEMA_TYPES.has(typeA) ? 1 : 0;
        const matchB = PLACE_SCHEMA_TYPES.has(typeB) ? 1 : 0;
        return matchB - matchA;
      });

      for (const node of sorted) {
        const rawTypes = Array.isArray(node["@type"])
          ? node["@type"].map(String)
          : node["@type"]
          ? [String(node["@type"])]
          : [];
        const isPlaceNode = rawTypes.some((t) =>
          PLACE_SCHEMA_TYPES.has(t.toLowerCase())
        );
        if (!isPlaceNode && result.name) continue;

        if (!result.name && typeof node.name === "string") {
          const n = decodeHtmlEntities(node.name);
          if (!isGenericPlaceName(n)) result.name = n;
        }
        if (!result.description && typeof node.description === "string") {
          const d = decodeHtmlEntities(node.description);
          if (!isBoilerplateDescription(d)) result.description = d;
        }
        if (!result.categoryHint && isPlaceNode && rawTypes[0]) {
          result.categoryHint = rawTypes[0].replace(/([a-z])([A-Z])/g, "$1 $2");
        }
        if (!result.cuisine && node.servesCuisine) {
          const cuisines = Array.isArray(node.servesCuisine)
            ? node.servesCuisine.map(String)
            : [String(node.servesCuisine)];
          const first = cuisines.filter(Boolean).slice(0, 2).join(", ");
          if (first) result.cuisine = decodeHtmlEntities(first);
        }

        if (node.geo && typeof node.geo === "object") {
          const geo = node.geo as Record<string, unknown>;
          const lat = Number(geo.latitude);
          const lng = Number(geo.longitude);
          if (isValidCoord(lat, lng) && result.lat === undefined) {
            result.lat = lat;
            result.lng = lng;
          }
        }

        if (node.address) {
          if (typeof node.address === "string" && !result.address) {
            result.address = decodeHtmlEntities(node.address);
          } else if (typeof node.address === "object") {
            const addr = node.address as Record<string, unknown>;
            const parts = [
              addr.streetAddress,
              addr.addressLocality,
              addr.addressRegion,
            ]
              .filter((p): p is string => typeof p === "string" && p.trim().length > 0)
              .map((p) => decodeHtmlEntities(p));
            if (parts.length > 0 && !result.address) {
              result.address = parts.join(", ");
            }
            if (typeof addr.addressLocality === "string" && !result.city) {
              result.city = decodeHtmlEntities(addr.addressLocality);
            }
          }
        }

        if (
          !result.websiteUrl &&
          typeof node.url === "string" &&
          /^https?:\/\//i.test(node.url) &&
          !isAggregatorHost(node.url)
        ) {
          result.websiteUrl = node.url;
        }
      }
    } catch {
      // Ignore invalid JSON-LD script blocks
    }
  }

  return result;
}

function extractMetadataFromHtml(
  html: string,
  sourceUrl: string
): Partial<ResolvedPlaceHint> {
  const out: Partial<ResolvedPlaceHint> = {};
  const isGoogle = /google\./i.test(sourceUrl);

  // 1. JSON-LD structured data (highest quality for restaurants, venues, Yelp, etc.)
  const ld = extractJsonLdFromHtml(html);
  if (ld.name) out.name = ld.name;
  if (ld.description) out.description = ld.description;
  if (ld.categoryHint) out.categoryHint = ld.categoryHint;
  if (ld.cuisine) out.cuisine = ld.cuisine;
  if (ld.address) out.address = ld.address;
  if (ld.city) out.city = ld.city;
  if (ld.lat !== undefined && ld.lng !== undefined) {
    out.lat = ld.lat;
    out.lng = ld.lng;
    out.exactPinCoords = true;
  }
  if (ld.websiteUrl) out.websiteUrl = ld.websiteUrl;

  // 2. Meta tags (itemprop="name", og:title, twitter:title, <title>)
  const itempropName = extractMetaContent(html, "itemprop", "name");
  const ogTitle = extractMetaContent(html, "property", "og:title");
  const twitterTitle = extractMetaContent(html, "name", "twitter:title");
  const titleMatch = html.match(/<title[^>]*>([\s\S]*?)<\/title>/i);
  const titleTag = titleMatch?.[1] ? decodeHtmlEntities(titleMatch[1]) : undefined;

  const titleCandidates = [itempropName, ogTitle, twitterTitle, titleTag].filter(
    (t): t is string => Boolean(t)
  );

  for (const rawT of titleCandidates) {
    const split = isGoogle
      ? splitGoogleMapsTitle(rawT)
      : { name: cleanMetaTitle(rawT) };
    if (!out.name && !isGenericPlaceName(split.name)) {
      out.name = split.name;
    }
    if (!out.address && split.address) {
      out.address = split.address;
    }
  }

  // 3. Descriptions (itemprop="description", og:description, meta description, twitter:description)
  const itempropDesc = extractMetaContent(html, "itemprop", "description");
  const ogDesc = extractMetaContent(html, "property", "og:description");
  const metaDesc = extractMetaContent(html, "name", "description");
  const twitterDesc = extractMetaContent(html, "name", "twitter:description");

  for (const rawD of [itempropDesc, ogDesc, metaDesc, twitterDesc]) {
    if (!rawD) continue;
    if (isGoogle) {
      const parsed = parseGoogleMapsDescription(rawD);
      if (parsed.ratingText && !out.ratingText) out.ratingText = parsed.ratingText;
      if (parsed.categoryHint && !out.categoryHint) {
        out.categoryHint = parsed.categoryHint;
      }
      if (parsed.cleanDescription && !out.description) {
        out.description = parsed.cleanDescription;
      }
    } else if (!out.description && !isBoilerplateDescription(rawD)) {
      out.description = rawD;
    }
  }

  // 4. Coordinates from HTML if not already extracted from JSON-LD
  if (out.lat === undefined || out.lng === undefined) {
    const htmlCoords = parseCoordsFromUrlOrHtml(html);
    if (htmlCoords) {
      out.lat = htmlCoords.lat;
      out.lng = htmlCoords.lng;
      if (htmlCoords.exact) out.exactPinCoords = true;
    }
  }

  // 5. Official website URL if this is a venue's own website
  if (!out.websiteUrl && !isAggregatorHost(sourceUrl)) {
    out.websiteUrl = extractCanonicalUrl(html) || sourceUrl;
  }

  return out;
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
const reverseCache = new Map<
  string,
  { expiresAt: number; data: ResolvedPlaceHint | null }
>();
const wikiCache = new Map<
  string,
  { expiresAt: number; data: { summary: string; title: string } | null }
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

function isGoogleHost(urlStr: string): boolean {
  try {
    const host = new URL(urlStr).hostname.toLowerCase();
    return (
      host === "goo.gl" ||
      host.endsWith(".goo.gl") ||
      host === "share.google" ||
      host.includes("google.")
    );
  } catch {
    return false;
  }
}

/**
 * Follows redirects step-by-step on a pasted URL (e.g. maps.app.goo.gl, Yelp, editorial sites)
 * to recover the real place name, coordinates, address, category hint, and factual description.
 * Fails softly with a short timeout so it never hangs.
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
    if (directCoords.exact) hint.exactPinCoords = true;
  }

  // Only perform outbound HTTP resolution for verified safe public http(s) URLs
  if (!isSafePublicUrl(rawUrl)) return hint;

  const inspectUrlIntoHint = (u: string) => {
    const coords = parseCoordsFromUrlOrHtml(u);
    if (coords) {
      if (coords.exact || hint.lat === undefined) {
        hint.lat = coords.lat;
        hint.lng = coords.lng;
        if (coords.exact) hint.exactPinCoords = true;
      }
    }
    const urlName = parsePlaceNameFromGoogleUrl(u);
    if (urlName && !hint.name) {
      hint.name = urlName;
    }
  };

  try {
    let currentUrl = rawUrl;
    let finalResponse: Response | null = null;

    for (let hop = 0; hop < 6; hop++) {
      if (!isSafePublicUrl(currentUrl)) break;
      inspectUrlIntoHint(currentUrl);

      // Unwrap Google consent redirect immediately if encountered
      try {
        const parsedCur = new URL(currentUrl);
        if (parsedCur.hostname.includes("consent.google.")) {
          const cont = parsedCur.searchParams.get("continue");
          if (cont && isSafePublicUrl(cont)) {
            currentUrl = cont;
            inspectUrlIntoHint(currentUrl);
          }
        }
      } catch {
        // ignore
      }

      const controller = new AbortController();
      const timer = setTimeout(() => controller.abort(), 4500);
      const headers: Record<string, string> = {
        "User-Agent":
          "Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/126.0.0.0 Safari/537.36",
        "Accept-Language": "en-US,en;q=0.9",
        Accept:
          "text/html,application/xhtml+xml,application/xml;q=0.9,*/*;q=0.8",
      };
      if (isGoogleHost(currentUrl)) {
        headers["Cookie"] =
          "SOCS=CAESHAgBEhJnd3NfMjAyMzA4MTAtMF9SQzIaAmVuIAEaBgiAo_CmBg; CONSENT=YES+cb";
      }

      let res: Response;
      try {
        res = await fetch(currentUrl, {
          method: "GET",
          redirect: "manual",
          signal: controller.signal,
          headers,
        });
      } finally {
        clearTimeout(timer);
      }

      if (res.status >= 300 && res.status < 400) {
        const loc = res.headers.get("location");
        if (!loc) break;
        try {
          const nextUrl = new URL(loc, currentUrl).toString();
          if (!isSafePublicUrl(nextUrl)) break;
          currentUrl = nextUrl;
          continue;
        } catch {
          break;
        }
      }

      finalResponse = res;
      break;
    }

    if (isSafePublicUrl(currentUrl)) {
      hint.finalUrl = currentUrl;
      inspectUrlIntoHint(currentUrl);
    }

    if (finalResponse) {
      const contentType = finalResponse.headers.get("content-type") || "";
      if (contentType.includes("text/html") || contentType.includes("xhtml")) {
        const html = (await finalResponse.text()).slice(0, 250_000);
        const meta = extractMetadataFromHtml(html, currentUrl);

        if (meta.name && !hint.name) hint.name = meta.name;
        if (meta.address && !hint.address) hint.address = meta.address;
        if (meta.city && !hint.city) hint.city = meta.city;
        if (meta.description && !hint.description) {
          hint.description = meta.description;
        }
        if (meta.categoryHint && !hint.categoryHint) {
          hint.categoryHint = meta.categoryHint;
        }
        if (meta.cuisine && !hint.cuisine) hint.cuisine = meta.cuisine;
        if (meta.ratingText && !hint.ratingText) {
          hint.ratingText = meta.ratingText;
        }
        if (meta.websiteUrl && !hint.websiteUrl) {
          hint.websiteUrl = meta.websiteUrl;
        }
        if (
          meta.lat !== undefined &&
          meta.lng !== undefined &&
          (hint.lat === undefined || (meta.exactPinCoords && !hint.exactPinCoords))
        ) {
          hint.lat = meta.lat;
          hint.lng = meta.lng;
          if (meta.exactPinCoords) hint.exactPinCoords = true;
        }
      }
    }

    // Public TikTok oEmbed fallback when TikTok HTML doesn't expose title/caption
    if (!hint.name && /tiktok\.com/i.test(currentUrl)) {
      const oembed = await fetchTikTokOembed(currentUrl);
      if (oembed?.title) {
        hint.description = hint.description || oembed.title;
      }
    }
  } catch {
    // Soft fallback if network is unavailable or blocked
  }

  return hint;
}

async function fetchTikTokOembed(
  url: string
): Promise<{ title?: string; author_name?: string } | null> {
  try {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 3000);
    const res = await fetch(
      `https://www.tiktok.com/oembed?url=${encodeURIComponent(url)}`,
      { signal: controller.signal }
    );
    clearTimeout(timer);
    if (!res.ok) return null;
    const data = (await res.json()) as {
      title?: string;
      author_name?: string;
    };
    return data;
  } catch {
    return null;
  }
}

interface NominatimRow {
  lat: string;
  lon: string;
  name?: string;
  display_name?: string;
  class?: string;
  type?: string;
  address?: Record<string, string>;
  extratags?: Record<string, string>;
  namedetails?: Record<string, string>;
}

function parseNominatimRow(
  row: NominatimRow,
  fallbackName?: string
): ResolvedPlaceHint | null {
  const lat = Number(row.lat);
  const lng = Number(row.lon);
  if (!isValidCoord(lat, lng)) return null;

  const addr = row.address || {};
  const extra = row.extratags || {};
  const names = row.namedetails || {};

  const neighborhood =
    addr.neighbourhood ||
    addr.quarter ||
    addr.suburb ||
    addr.city_district ||
    addr.borough ||
    addr.hamlet ||
    addr.village ||
    addr.town ||
    addr.city;

  const city =
    addr.city ||
    addr.town ||
    addr.village ||
    addr.municipality ||
    addr.state;

  const streetPart = [addr.house_number, addr.road].filter(Boolean).join(" ");
  const cleanAddress = [
    streetPart,
    neighborhood && neighborhood !== city ? neighborhood : undefined,
    city,
  ]
    .filter(Boolean)
    .join(", ");

  const rawName =
    names["name:en"] ||
    row.name ||
    row.display_name?.split(",")[0]?.trim() ||
    fallbackName;

  const rawWebsite =
    extra.website || extra["contact:website"] || extra.url || undefined;
  const websiteUrl =
    rawWebsite && /^https?:\/\//i.test(rawWebsite) ? rawWebsite : undefined;

  const cuisine = extra.cuisine
    ? extra.cuisine
        .split(/[;,]/)
        .map((s) => s.trim().replace(/_/g, " "))
        .filter(Boolean)
        .slice(0, 2)
        .join(", ")
    : undefined;

  return {
    name: rawName && !isGenericPlaceName(rawName) ? rawName : fallbackName,
    lat,
    lng,
    neighborhood,
    city,
    address: cleanAddress || row.display_name,
    osmClass: row.class,
    osmType: row.type,
    cuisine,
    description:
      extra.description && !isBoilerplateDescription(extra.description)
        ? extra.description
        : undefined,
    websiteUrl,
    wikipediaTitle: extra.wikipedia,
  };
}

/**
 * OpenStreetMap Nominatim forward geocoder (returns coordinates, real neighborhood,
 * OSM place class/type, cuisine, website, and Wikipedia link when available).
 */
export async function geocodePlaceName(
  query: string,
  cityContext?: string
): Promise<ResolvedPlaceHint | null> {
  if (isGenericPlaceName(query)) return null;
  const matches = await searchPlaces(query, cityContext, 3);
  if (matches.length > 0) return matches[0];

  // If scoped search with cityContext found nothing (e.g. spot is in another city),
  // retry once globally without cityContext.
  if (cityContext && cityContext.trim().length > 0) {
    const globalMatches = await searchPlaces(query, undefined, 2);
    return globalMatches[0] || null;
  }
  return null;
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
    const timer = setTimeout(() => controller.abort(), 4500);
    const url = `https://nominatim.openstreetmap.org/search?format=jsonv2&addressdetails=1&extratags=1&namedetails=1&limit=${limit}&q=${encodeURIComponent(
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

    const rows = (await res.json()) as NominatimRow[];

    const results = rows
      .map((row) => parseNominatimRow(row, cleanQuery))
      .filter((item): item is ResolvedPlaceHint => item !== null);

    writeSearchCache(cacheKey, results);
    return results;
  } catch {
    return [];
  }
}

/**
 * Reverse-geocodes exact coordinates via OpenStreetMap Nominatim to recover the
 * real neighborhood, street address, and POI metadata (works in browser & server).
 */
export async function reverseGeocode(
  lat: number,
  lng: number
): Promise<ResolvedPlaceHint | null> {
  if (!isValidCoord(lat, lng)) return null;
  const cacheKey = `${lat.toFixed(5)},${lng.toFixed(5)}`;
  const cached = reverseCache.get(cacheKey);
  if (cached && Date.now() <= cached.expiresAt) {
    return cached.data;
  }

  try {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 4000);
    const url = `https://nominatim.openstreetmap.org/reverse?format=jsonv2&addressdetails=1&extratags=1&namedetails=1&zoom=18&lat=${encodeURIComponent(
      String(lat)
    )}&lon=${encodeURIComponent(String(lng))}`;

    const headers: Record<string, string> = {
      "Accept-Language": "en",
    };
    if (typeof window === "undefined") {
      headers["User-Agent"] =
        "PERLA-Travel-Journal/1.0 (https://github.com/ysunaw/perla)";
    }

    const res = await fetch(url, { signal: controller.signal, headers });
    clearTimeout(timer);
    if (!res.ok) return null;

    const row = (await res.json()) as NominatimRow & { error?: string };
    if (row.error) return null;
    const parsed = parseNominatimRow(row);

    if (reverseCache.size >= GEO_CACHE_MAX) {
      const firstKey = reverseCache.keys().next().value;
      if (firstKey !== undefined) reverseCache.delete(firstKey);
    }
    reverseCache.set(cacheKey, {
      expiresAt: Date.now() + GEO_CACHE_TTL_MS,
      data: parsed,
    });
    return parsed;
  } catch {
    return null;
  }
}

function trimToFactualSentences(text: string, maxChars = 260): string {
  const cleaned = text.replace(/\s+/g, " ").trim();
  if (cleaned.length <= maxChars) return cleaned;

  // Split on sentence boundaries and keep 1-2 complete sentences within limit
  const sentences = cleaned.match(/[^.!?]+[.!?]+/g) || [cleaned];
  let out = "";
  for (const s of sentences) {
    const next = out ? `${out} ${s.trim()}` : s.trim();
    if (next.length <= maxChars) {
      out = next;
    } else {
      break;
    }
  }
  if (out.length >= 25) return out;
  return `${cleaned.slice(0, maxChars - 1).trimEnd()}…`;
}

function normalizeForMatch(s: string): string {
  return s
    .toLowerCase()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/[^a-z0-9\s]/g, " ")
    .replace(/\s+/g, " ")
    .trim();
}

function titlesMatchStrongly(placeName: string, wikiTitle: string): boolean {
  const a = normalizeForMatch(placeName);
  const b = normalizeForMatch(wikiTitle.replace(/\([^)]*\)/g, ""));
  if (!a || !b) return false;
  if (a === b || b.includes(a) || a.includes(b)) return true;

  const stop = new Set(["the", "of", "in", "at", "and", "de", "la", "le", "new", "york"]);
  const tokensA = a.split(" ").filter((t) => t.length > 1 && !stop.has(t));
  const tokensB = new Set(b.split(" ").filter((t) => t.length > 1 && !stop.has(t)));
  if (tokensA.length === 0) return false;
  const overlap = tokensA.filter((t) => tokensB.has(t)).length;
  return overlap / tokensA.length >= 0.75;
}

/**
 * Fetches a verified 1-2 sentence factual summary from Wikipedia (works in browser & server).
 * Validates strong title match (and geographic proximity if coordinates are provided)
 * so unrelated articles are never attached.
 */
export async function fetchWikipediaFactSummary(options: {
  placeName: string;
  cityContext?: string;
  coords?: { lat: number; lng: number };
  explicitWikiTitle?: string;
}): Promise<{ summary: string; title: string } | null> {
  const { placeName, cityContext, coords, explicitWikiTitle } = options;
  if (!explicitWikiTitle && isGenericPlaceName(placeName)) return null;

  const cacheKey = `${explicitWikiTitle || placeName}|${cityContext || ""}`.toLowerCase();
  const cached = wikiCache.get(cacheKey);
  if (cached && Date.now() <= cached.expiresAt) return cached.data;

  const store = (data: { summary: string; title: string } | null) => {
    if (wikiCache.size >= GEO_CACHE_MAX) {
      const firstKey = wikiCache.keys().next().value;
      if (firstKey !== undefined) wikiCache.delete(firstKey);
    }
    wikiCache.set(cacheKey, { expiresAt: Date.now() + GEO_CACHE_TTL_MS, data });
    return data;
  };

  try {
    // 1. Direct Wikipedia REST summary when OSM provided an exact wikipedia tag (e.g. "en:Central Park")
    if (explicitWikiTitle) {
      const colonIdx = explicitWikiTitle.indexOf(":");
      const lang =
        colonIdx > 0 && colonIdx <= 3
          ? explicitWikiTitle.slice(0, colonIdx)
          : "en";
      const pageTitle =
        colonIdx > 0 && colonIdx <= 3
          ? explicitWikiTitle.slice(colonIdx + 1)
          : explicitWikiTitle;

      const controller = new AbortController();
      const timer = setTimeout(() => controller.abort(), 3500);
      const res = await fetch(
        `https://${lang}.wikipedia.org/api/rest_v1/page/summary/${encodeURIComponent(
          pageTitle.replace(/ /g, "_")
        )}`,
        { signal: controller.signal }
      );
      clearTimeout(timer);
      if (res.ok) {
        const data = (await res.json()) as {
          type?: string;
          title?: string;
          extract?: string;
        };
        if (
          data.type !== "disambiguation" &&
          data.extract &&
          data.extract.trim().length >= 25
        ) {
          return store({
            title: data.title || pageTitle,
            summary: trimToFactualSentences(data.extract, 260),
          });
        }
      }
    }

    // 2. Search English Wikipedia with place name + city context
    const cityToken = cityContext?.split(",")[0]?.trim();
    const searchQ =
      cityToken && !placeName.toLowerCase().includes(cityToken.toLowerCase())
        ? `${placeName} ${cityToken}`
        : placeName;

    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 3500);
    const searchUrl = `https://en.wikipedia.org/w/api.php?action=query&generator=search&gsrsearch=${encodeURIComponent(
      searchQ
    )}&gsrlimit=3&prop=extracts|coordinates|pageprops&exintro=1&explaintext=1&exsentences=2&format=json&origin=*`;
    const res = await fetch(searchUrl, { signal: controller.signal });
    clearTimeout(timer);
    if (!res.ok) return store(null);

    const json = (await res.json()) as {
      query?: {
        pages?: Record<
          string,
          {
            title?: string;
            extract?: string;
            index?: number;
            coordinates?: Array<{ lat: number; lon: number }>;
            pageprops?: { disambiguation?: string };
          }
        >;
      };
    };

    const pages = Object.values(json.query?.pages || {}).sort(
      (a, b) => (a.index ?? 99) - (b.index ?? 99)
    );

    for (const page of pages) {
      if (!page.title || !page.extract) continue;
      if (page.pageprops?.disambiguation !== undefined) continue;
      if (!titlesMatchStrongly(placeName, page.title)) continue;

      // If both Wikipedia and our place have coordinates, verify they're within 15 km
      const wikiCoord = page.coordinates?.[0];
      if (coords && wikiCoord) {
        const dist = haversineDistanceKm(coords, {
          lat: wikiCoord.lat,
          lng: wikiCoord.lon,
        });
        if (dist > 15) continue;
      }

      const extract = page.extract.trim();
      if (extract.length >= 25) {
        return store({
          title: page.title,
          summary: trimToFactualSentences(extract, 260),
        });
      }
    }

    return store(null);
  } catch {
    return store(null);
  }
}

/**
 * Infers PERLA's category from verified metadata (Google Maps category, JSON-LD @type,
 * OpenStreetMap class/type, cuisine, and name/description keywords).
 */
export function inferCategoryFromMetadata(
  hint: ResolvedPlaceHint,
  extraText = ""
): string {
  const osmType = (hint.osmType || "").toLowerCase();
  const osmClass = (hint.osmClass || "").toLowerCase();
  const catHint = (hint.categoryHint || "").toLowerCase();
  const combined = `${catHint} ${hint.cuisine || ""} ${hint.name || ""} ${hint.description || ""} ${extraText}`.toLowerCase();

  // 1. Direct OSM / JSON-LD / Google Maps place type mapping
  if (
    osmType === "cafe" ||
    osmType === "coffee_shop" ||
    osmType === "tea" ||
    osmType === "bakery" ||
    osmType === "pastry" ||
    /coffee|espresso|matcha|tea house|teahouse|cafe|café|roast|kissaten|bakery|patisserie|pâtisserie|boulangerie/.test(
      catHint
    )
  ) {
    return "Coffee & Tea";
  }

  if (
    osmType === "bar" ||
    osmType === "pub" ||
    osmType === "nightclub" ||
    osmType === "biergarten" ||
    /cocktail|wine bar|speakeasy|nightclub|night club|pub|brewery|taproom|jazz club|\bbar\b/.test(
      catHint
    )
  ) {
    return "Nightlife";
  }

  if (
    osmType === "restaurant" ||
    osmType === "fast_food" ||
    osmType === "food_court" ||
    osmType === "ice_cream" ||
    osmType === "deli" ||
    Boolean(hint.cuisine) ||
    /restaurant|bistro|trattoria|osteria|pizzeria|pizza|ramen|sushi|izakaya|yakitori|omakase|diner|eatery|delicatessen|deli|steakhouse|noodle|taco|taqueria|dumpling|dim sum|brunch|food|dining|kitchen|grill|brasserie|tapas|seafood|bbq|burger/.test(
      catHint
    )
  ) {
    return "Dining";
  }

  if (
    osmType === "museum" ||
    osmType === "gallery" ||
    osmType === "arts_centre" ||
    osmType === "theatre" ||
    osmType === "library" ||
    osmType === "cinema" ||
    /museum|gallery|art|theatre|theater|opera|concert|library|temple|shrine|cultural|exhibition|cinema|bookstore|bookshop/.test(
      catHint
    )
  ) {
    return "Culture & Art";
  }

  if (
    osmClass === "leisure" ||
    osmType === "park" ||
    osmType === "garden" ||
    osmType === "nature_reserve" ||
    osmType === "beach" ||
    osmType === "viewpoint" ||
    /park|garden|botanical|forest|trail|beach|riverfront|promenade|observatory|scenic|nature/.test(
      catHint
    )
  ) {
    return "Nature & Parks";
  }

  if (
    osmClass === "historic" ||
    osmType === "monument" ||
    osmType === "cathedral" ||
    osmType === "church" ||
    osmType === "bridge" ||
    osmType === "tower" ||
    /architect|cathedral|basilica|bridge|landmark|monument|skyscraper|pavilion|tower|building|historic/.test(
      catHint
    )
  ) {
    return "Architecture";
  }

  if (
    osmClass === "shop" ||
    osmType === "marketplace" ||
    osmType === "department_store" ||
    /shop|store|boutique|market|vintage|clothing|bookshop|bookstore|record|ceramic|craft|gift|mall/.test(
      catHint
    )
  ) {
    return "Shopping & Craft";
  }

  // 2. Fallback keyword match on full verified text
  if (/coffee|espresso|matcha|tea|cafe|café|roast|kissaten|bakery|patisserie/.test(combined)) {
    return "Coffee & Tea";
  }
  if (/ramen|sushi|izakaya|yakitori|restaurant|bistro|udon|omakase|pizza|pizzeria|trattoria|deli|taco|taqueria|bakery|brunch|dinner|lunch|eatery|nata|steakhouse|kitchen|brasserie/.test(combined)) {
    return "Dining";
  }
  if (/cocktail|speakeasy|wine bar|jazz|nightclub|pub|brewery|\bbar\b/.test(combined)) {
    return "Nightlife";
  }
  if (/museum|gallery|moma|guggenheim|louvre|metropolitan museum|art|temple|shrine|library|theater|theatre/.test(combined)) {
    return "Culture & Art";
  }
  if (/architect|kengo kuma|tadao ando|pavilion|cathedral|bridge|tower|monument|observatory|empire state|flatiron/.test(combined)) {
    return "Architecture";
  }
  if (/park|garden|botanical|river|forest|beach|pond|high line|promenade/.test(combined)) {
    return "Nature & Parks";
  }
  if (/vintage|shop|boutique|craft|ceramic|market|store|record|bookstore/.test(combined)) {
    return "Shopping & Craft";
  }

  return "Hidden Gem";
}

function formatOsmTypeLabel(osmType?: string): string | undefined {
  if (!osmType) return undefined;
  const ignore = new Set([
    "yes",
    "house",
    "building",
    "residential",
    "unclassified",
    "tertiary",
    "secondary",
    "primary",
    "street",
    "road",
    "footway",
    "path",
    "administrative",
    "suburb",
    "neighbourhood",
    "quarter",
  ]);
  const clean = osmType.toLowerCase();
  if (ignore.has(clean)) return undefined;
  return clean.replace(/_/g, " ");
}

/**
 * Composes a 100% truthful, verified description strictly from real extracted facts
 * (user note, page metadata/JSON-LD, Wikipedia extract, or verified OSM/Google Maps details).
 */
export function buildFactualSummary(options: {
  name: string;
  hint: ResolvedPlaceHint;
  category: string;
  userNote?: string;
}): string {
  const { name, hint, category, userNote } = options;

  // 1. User's own descriptive caption/note (if distinct from just the place name)
  const cleanUserNote = (userNote || "").trim();
  const isUserNoteSubstantive =
    cleanUserNote.length >= 20 &&
    normalizeForMatch(cleanUserNote) !== normalizeForMatch(name);

  // 2. Verified Wikipedia factual extract
  if (hint.wikiSummary && hint.wikiSummary.length >= 25) {
    return trimToFactualSentences(hint.wikiSummary, 280);
  }

  // 3. Verified page/JSON-LD description (non-boilerplate)
  if (hint.description && !isBoilerplateDescription(hint.description)) {
    const desc = trimToFactualSentences(hint.description, 260);
    if (normalizeForMatch(desc) !== normalizeForMatch(name)) {
      return desc;
    }
  }

  // 4. User's substantive note
  if (isUserNoteSubstantive) {
    return trimToFactualSentences(cleanUserNote, 260);
  }

  // 5. Strictly factual sentence assembled ONLY from verified metadata
  const typeLabel =
    hint.categoryHint ||
    (hint.cuisine ? `${hint.cuisine} restaurant` : undefined) ||
    formatOsmTypeLabel(hint.osmType) ||
    (category !== "Hidden Gem" ? category : "Place");

  const capitalizedType =
    typeLabel.charAt(0).toUpperCase() + typeLabel.slice(1);

  const locationClause = hint.address
    ? `located at ${hint.address}`
    : hint.neighborhood && hint.city && hint.neighborhood !== hint.city
    ? `in ${hint.neighborhood}, ${hint.city}`
    : hint.neighborhood
    ? `in ${hint.neighborhood}`
    : hint.city
    ? `in ${hint.city}`
    : undefined;

  const parts: string[] = [];
  if (locationClause) {
    parts.push(`${capitalizedType} ${locationClause}.`);
  } else {
    parts.push(`${name} — ${capitalizedType}.`);
  }

  if (hint.cuisine && !typeLabel.toLowerCase().includes(hint.cuisine.toLowerCase())) {
    parts.push(`Cuisine: ${hint.cuisine}.`);
  }

  if (hint.ratingText) {
    parts.push(`Listed on Google Maps (${hint.ratingText}).`);
  }

  return trimToFactualSentences(parts.join(" "), 280);
}

function buildFactualVibeTags(
  hint: ResolvedPlaceHint,
  category: string
): string[] {
  const tags: string[] = [];
  const push = (t?: string) => {
    if (!t) return;
    const cleaned = t
      .trim()
      .replace(/\b([a-z])/g, (m) => m.toUpperCase());
    const lower = cleaned.toLowerCase();
    if (
      cleaned.length >= 2 &&
      cleaned.length <= 28 &&
      !tags.some((x) => {
        const xl = x.toLowerCase();
        return xl === lower || xl.includes(lower);
      })
    ) {
      tags.push(cleaned);
    }
  };

  if (hint.categoryHint) {
    push(hint.categoryHint.split(",")[0]);
  }
  if (hint.cuisine) {
    for (const c of hint.cuisine.split(",")) {
      push(c);
    }
  }
  const osmLabel = formatOsmTypeLabel(hint.osmType);
  if (osmLabel) push(osmLabel);
  if (hint.neighborhood) push(hint.neighborhood.split(",")[0]);
  if (tags.length === 0) push(category);

  return tags.slice(0, 3);
}

function stripUrlsFromText(text: string): string {
  return text.replace(/https?:\/\/\S+/gi, "").replace(/\s+/g, " ").trim();
}

function extractPlaceNameFromUserNote(note: string): string | undefined {
  if (!note) return undefined;
  const firstLine = note.split(/[\n.!—–|]/)[0]?.trim() || "";
  const cleaned = firstLine
    .replace(/^["'•\-*#\s]+/, "")
    .replace(
      /^(check out|go to|visit|try|must visit|love|obsessed with|add|save|pin|shuck)\s+/i,
      ""
    )
    .trim();
  if (cleaned.length >= 2 && !isGenericPlaceName(cleaned)) {
    return cleaned.slice(0, 80);
  }
  return undefined;
}

/**
 * Unified server + browser place resolution and factual enrichment pipeline.
 * Resolves URLs (server-side), geocodes / reverse-geocodes via OpenStreetMap Nominatim,
 * fetches verified Wikipedia factual summaries when applicable, and rejects opaque
 * unresolvable links instead of fabricating fake names or descriptions.
 */
export async function resolveAndEnrichPlace(options: {
  text: string;
  cityContext?: string;
  isServer: boolean;
}): Promise<EnrichedPlaceResult> {
  const { text, cityContext, isServer } = options;
  const pastedUrl = extractUrlFromText(text);
  const userNote = stripUrlsFromText(text);

  // Step 1: Extract URL metadata
  let hint: ResolvedPlaceHint = {};
  if (pastedUrl) {
    if (isServer) {
      hint = await resolvePastedUrl(pastedUrl);
    } else {
      hint = {
        url: pastedUrl,
        name: parsePlaceNameFromGoogleUrl(pastedUrl),
      };
      const directCoords = parseCoordsFromUrlOrHtml(pastedUrl);
      if (directCoords) {
        hint.lat = directCoords.lat;
        hint.lng = directCoords.lng;
        if (directCoords.exact) hint.exactPinCoords = true;
      }
      // Browser-compatible Wikipedia direct lookup if user pasted a Wikipedia URL
      if (/wikipedia\.org\/wiki\//i.test(pastedUrl) && hint.name) {
        hint.wikipediaTitle = `en:${hint.name}`;
      }
    }
  }

  // Fallback to place name from user's non-URL text if URL didn't yield one
  const noteName = extractPlaceNameFromUserNote(userNote);
  if (!hint.name && noteName) {
    hint.name = noteName;
  }

  // Step 2: Forward geocode if we have a real name (and need coords or OSM metadata)
  const hasRealName = !isGenericPlaceName(hint.name);
  if (hasRealName && hint.name) {
    const geocodeQuery = hint.address
      ? `${hint.name}, ${hint.address}`
      : hint.name;
    const geo = await geocodePlaceName(
      geocodeQuery,
      hint.address ? undefined : cityContext
    );
    const fallbackGeo =
      !geo && hint.address ? await geocodePlaceName(hint.name, cityContext) : null;
    const match = geo || fallbackGeo;

    if (match) {
      if (hint.lat === undefined || hint.lng === undefined) {
        hint.lat = match.lat;
        hint.lng = match.lng;
      }
      if (!hint.neighborhood && match.neighborhood) {
        hint.neighborhood = match.neighborhood;
      }
      if (!hint.city && match.city) hint.city = match.city;
      if (!hint.address && match.address) hint.address = match.address;
      if (!hint.osmClass && match.osmClass) hint.osmClass = match.osmClass;
      if (!hint.osmType && match.osmType) hint.osmType = match.osmType;
      if (!hint.cuisine && match.cuisine) hint.cuisine = match.cuisine;
      if (!hint.websiteUrl && match.websiteUrl) {
        hint.websiteUrl = match.websiteUrl;
      }
      if (!hint.wikipediaTitle && match.wikipediaTitle) {
        hint.wikipediaTitle = match.wikipediaTitle;
      }
      if (!hint.description && match.description) {
        hint.description = match.description;
      }
    }
  }

  // Step 3: Reverse geocode when we have coordinates and still lack real neighborhood/address/name
  if (
    hint.lat !== undefined &&
    hint.lng !== undefined &&
    (!hint.neighborhood || !hint.address || isGenericPlaceName(hint.name))
  ) {
    const rev = await reverseGeocode(hint.lat, hint.lng);
    if (rev) {
      if (isGenericPlaceName(hint.name) && rev.name && !isGenericPlaceName(rev.name)) {
        hint.name = rev.name;
      }
      if (!hint.neighborhood && rev.neighborhood) {
        hint.neighborhood = rev.neighborhood;
      }
      if (!hint.city && rev.city) hint.city = rev.city;
      if (!hint.address && rev.address) hint.address = rev.address;
      if (!hint.osmClass && rev.osmClass) hint.osmClass = rev.osmClass;
      if (!hint.osmType && rev.osmType) hint.osmType = rev.osmType;
      if (!hint.cuisine && rev.cuisine) hint.cuisine = rev.cuisine;
      if (!hint.websiteUrl && rev.websiteUrl) {
        hint.websiteUrl = rev.websiteUrl;
      }
      if (!hint.wikipediaTitle && rev.wikipediaTitle) {
        hint.wikipediaTitle = rev.wikipediaTitle;
      }
      if (!hint.description && rev.description) {
        hint.description = rev.description;
      }
    }
  }

  // Step 4: Guard against opaque unresolvable links (NEVER fabricate "Curated Discovery"!)
  if (isGenericPlaceName(hint.name)) {
    const reason = pastedUrl
      ? "Couldn't read the place name from this shortened or login-walled link automatically. Add the place name alongside the link (e.g. \"Joe's Pizza https://...\") or paste the full Google Maps URL."
      : "Couldn't identify a specific place name from that note. Try including the name of the spot and neighborhood or city.";
    return {
      resolved: false,
      unresolvedReason: reason,
      hint,
      name: "",
      category: "Hidden Gem",
      summary: "",
      vibeTags: [],
      estimatedDurationMins: 60,
    };
  }

  const resolvedName = hint.name!.trim();

  // Step 5: Fetch verified Wikipedia factual summary if we don't already have a strong page description
  if (!hint.description || isBoilerplateDescription(hint.description)) {
    const wiki = await fetchWikipediaFactSummary({
      placeName: resolvedName,
      cityContext: hint.city || cityContext,
      coords:
        hint.lat !== undefined && hint.lng !== undefined
          ? { lat: hint.lat, lng: hint.lng }
          : undefined,
      explicitWikiTitle: hint.wikipediaTitle,
    });
    if (wiki?.summary) {
      hint.wikiSummary = wiki.summary;
    }
  }

  const category = inferCategoryFromMetadata(hint, userNote);
  const summary = buildFactualSummary({
    name: resolvedName,
    hint,
    category,
    userNote,
  });
  const vibeTags = buildFactualVibeTags(hint, category);
  const estimatedDurationMins =
    category === "Coffee & Tea"
      ? 45
      : category === "Culture & Art"
      ? 105
      : category === "Dining"
      ? 75
      : 60;

  const displayNeighborhood =
    hint.neighborhood &&
    hint.city &&
    hint.neighborhood.toLowerCase() !== hint.city.toLowerCase()
      ? `${hint.neighborhood}, ${hint.city}`
      : hint.neighborhood || hint.city;

  return {
    resolved: true,
    hint,
    name: resolvedName,
    lat: hint.lat,
    lng: hint.lng,
    category,
    neighborhood: displayNeighborhood,
    address: hint.address,
    summary,
    vibeTags,
    estimatedDurationMins,
    websiteUrl: hint.websiteUrl,
  };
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
