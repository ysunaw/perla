export interface CustomCityStampData {
  label: string;
  motif: string;
  city: string;
  svg: string;
  aiMode: "gemini" | "curated";
}

export type SafeSvgTag =
  | "g"
  | "path"
  | "circle"
  | "ellipse"
  | "rect"
  | "line"
  | "polygon"
  | "polyline";

export interface SafeSvgNode {
  tag: SafeSvgTag;
  attrs: Record<string, string | number>;
  children: SafeSvgNode[];
}

export const CUSTOM_STAMP_PREFIX = "ai-stamp:";

const ALLOWED_TAGS = new Set<SafeSvgTag>([
  "g",
  "path",
  "circle",
  "ellipse",
  "rect",
  "line",
  "polygon",
  "polyline",
]);

const DRAWABLE_TAGS = new Set<SafeSvgTag>([
  "path",
  "circle",
  "ellipse",
  "rect",
  "line",
  "polygon",
  "polyline",
]);

const SAFE_NAMED_COLORS = new Set([
  "none",
  "transparent",
  "currentcolor",
  "white",
  "black",
  "pink",
  "lavender",
  "plum",
  "gold",
  "coral",
  "wheat",
  "ivory",
  "linen",
  "mintcream",
  "aliceblue",
  "beige",
  "bisque",
  "blanchedalmond",
  "cornsilk",
  "floralwhite",
  "ghostwhite",
  "honeydew",
  "lavenderblush",
  "lemonchiffon",
  "lightpink",
  "lightyellow",
  "mistyrose",
  "moccasin",
  "oldlace",
  "papayawhip",
  "peachpuff",
  "plum",
  "powderblue",
  "seashell",
  "skyblue",
  "snow",
  "thistle",
]);

const ATTR_TO_REACT: Record<string, string> = {
  d: "d",
  cx: "cx",
  cy: "cy",
  r: "r",
  rx: "rx",
  ry: "ry",
  x: "x",
  y: "y",
  width: "width",
  height: "height",
  x1: "x1",
  y1: "y1",
  x2: "x2",
  y2: "y2",
  points: "points",
  fill: "fill",
  stroke: "stroke",
  "stroke-width": "strokeWidth",
  strokewidth: "strokeWidth",
  "stroke-linecap": "strokeLinecap",
  strokelinecap: "strokeLinecap",
  "stroke-linejoin": "strokeLinejoin",
  strokelinejoin: "strokeLinejoin",
  "stroke-dasharray": "strokeDasharray",
  strokedasharray: "strokeDasharray",
  opacity: "opacity",
  "fill-opacity": "fillOpacity",
  fillopacity: "fillOpacity",
  "stroke-opacity": "strokeOpacity",
  strokeopacity: "strokeOpacity",
  "fill-rule": "fillRule",
  fillrule: "fillRule",
  "clip-rule": "clipRule",
  cliprule: "clipRule",
  transform: "transform",
};

const REACT_TO_SVG_ATTR: Record<string, string> = {
  d: "d",
  cx: "cx",
  cy: "cy",
  r: "r",
  rx: "rx",
  ry: "ry",
  x: "x",
  y: "y",
  width: "width",
  height: "height",
  x1: "x1",
  y1: "y1",
  x2: "x2",
  y2: "y2",
  points: "points",
  fill: "fill",
  stroke: "stroke",
  strokeWidth: "stroke-width",
  strokeLinecap: "stroke-linecap",
  strokeLinejoin: "stroke-linejoin",
  strokeDasharray: "stroke-dasharray",
  opacity: "opacity",
  fillOpacity: "fill-opacity",
  strokeOpacity: "stroke-opacity",
  fillRule: "fill-rule",
  clipRule: "clip-rule",
  transform: "transform",
};

function sanitizeColor(raw: string): string | null {
  const val = raw.trim();
  if (/^#([0-9a-f]{3}|[0-9a-f]{4}|[0-9a-f]{6}|[0-9a-f]{8})$/i.test(val)) {
    return val;
  }
  if (SAFE_NAMED_COLORS.has(val.toLowerCase())) {
    return val.toLowerCase();
  }
  return null;
}

function sanitizeNumber(raw: string): number | null {
  const n = Number(raw.trim());
  if (!Number.isFinite(n) || Math.abs(n) > 1000) return null;
  return Math.round(n * 100) / 100;
}

function sanitizeTransform(raw: string): string | null {
  const trimmed = raw.trim();
  if (!trimmed || trimmed.length > 140) return null;
  const parts = trimmed.match(
    /(translate|rotate|scale)\(\s*-?\d*\.?\d+(?:[\s,]+-?\d*\.?\d+){0,2}\s*\)/gi
  );
  if (!parts || parts.join(" ").replace(/\s+/g, "") !== trimmed.replace(/\s+/g, "")) {
    return null;
  }
  return parts.join(" ");
}

function sanitizeAttribute(
  rawKey: string,
  rawVal: string
): [string, string | number] | null {
  const reactKey = ATTR_TO_REACT[rawKey.toLowerCase()];
  if (!reactKey) return null;
  const val = rawVal.trim();
  if (!val) return null;

  switch (reactKey) {
    case "fill":
    case "stroke": {
      const color = sanitizeColor(val);
      return color ? [reactKey, color] : null;
    }
    case "d": {
      if (val.length > 1800) return null;
      if (!/^[MmLlHhVvCcSsQqTtAaZz0-9.,\s+-]+$/.test(val)) return null;
      return ["d", val.replace(/\s+/g, " ")];
    }
    case "points": {
      if (val.length > 600) return null;
      if (!/^[0-9.,\s+-]+$/.test(val)) return null;
      return ["points", val.replace(/\s+/g, " ")];
    }
    case "strokeLinecap":
      return /^(butt|round|square)$/.test(val) ? [reactKey, val] : null;
    case "strokeLinejoin":
      return /^(miter|round|bevel)$/.test(val) ? [reactKey, val] : null;
    case "fillRule":
    case "clipRule":
      return /^(nonzero|evenodd)$/.test(val) ? [reactKey, val] : null;
    case "strokeDasharray":
      return /^[0-9.,\s]+$/.test(val) && val.length <= 40
        ? [reactKey, val]
        : null;
    case "transform": {
      const t = sanitizeTransform(val);
      return t ? ["transform", t] : null;
    }
    case "opacity":
    case "fillOpacity":
    case "strokeOpacity": {
      const n = sanitizeNumber(val);
      if (n === null || n < 0 || n > 1) return null;
      return [reactKey, n];
    }
    case "strokeWidth": {
      const n = sanitizeNumber(val);
      if (n === null || n < 0 || n > 8) return null;
      return [reactKey, n];
    }
    default: {
      const n = sanitizeNumber(val);
      return n !== null ? [reactKey, n] : null;
    }
  }
}

/**
 * Strips any outer <svg> wrapper, comments, scripts, styles, defs, or text elements.
 */
export function extractInnerSvg(raw: string): string {
  let cleaned = (raw || "").trim();
  cleaned = cleaned
    .replace(/^```(?:svg|xml|html)?\s*/i, "")
    .replace(/```$/i, "")
    .trim();
  cleaned = cleaned
    .replace(/<!--[\s\S]*?-->/g, "")
    .replace(/<(script|style|defs|foreignObject|text|tspan|image|iframe|use)[\s\S]*?<\/\1>/gi, "")
    .replace(/<(script|style|defs|foreignObject|text|tspan|image|iframe|use)[^>]*\/?>/gi, "");

  const svgMatch = cleaned.match(/<svg\b[^>]*>([\s\S]*?)<\/svg>/i);
  if (svgMatch) {
    cleaned = svgMatch[1];
  }
  return cleaned.trim();
}

/**
 * Parses an SVG snippet into a strictly allowlisted SafeSvgNode tree.
 * Safe to render directly with React.createElement (zero dangerouslySetInnerHTML).
 */
export function parseSafeSvgNodes(rawMarkup: string): SafeSvgNode[] {
  const inner = extractInnerSvg(rawMarkup);
  if (!inner || inner.length > 9000) return [];

  const root: SafeSvgNode = { tag: "g", attrs: {}, children: [] };
  const stack: SafeSvgNode[] = [root];
  let nodeCount = 0;

  const tagRegex = /<(\/?)([a-zA-Z][a-zA-Z0-9:-]*)([^>]*?)(\/?)>/g;
  const attrRegex =
    /([a-zA-Z_:][a-zA-Z0-9_.:-]*)\s*=\s*(?:"([^"]*)"|'([^']*)')/g;

  let match: RegExpExecArray | null;
  while ((match = tagRegex.exec(inner)) !== null) {
    if (nodeCount >= 52) break;
    const isClosing = match[1] === "/";
    const tagName = match[2].toLowerCase() as SafeSvgTag;
    const attrText = match[3] || "";
    const isSelfClosing = match[4] === "/";

    if (!ALLOWED_TAGS.has(tagName)) {
      continue;
    }

    if (isClosing) {
      if (stack.length > 1 && stack[stack.length - 1].tag === tagName) {
        stack.pop();
      }
      continue;
    }

    const attrs: Record<string, string | number> = {};
    attrRegex.lastIndex = 0;
    let attrMatch: RegExpExecArray | null;
    while ((attrMatch = attrRegex.exec(attrText)) !== null) {
      const k = attrMatch[1];
      const v = attrMatch[2] ?? attrMatch[3] ?? "";
      const sanitized = sanitizeAttribute(k, v);
      if (sanitized) {
        attrs[sanitized[0]] = sanitized[1];
      }
    }

    const node: SafeSvgNode = { tag: tagName, attrs, children: [] };
    stack[stack.length - 1].children.push(node);
    nodeCount += 1;

    if (!isSelfClosing && tagName === "g") {
      stack.push(node);
    }
  }

  return root.children;
}

function countDrawableNodes(nodes: SafeSvgNode[]): number {
  let count = 0;
  for (const n of nodes) {
    if (DRAWABLE_TAGS.has(n.tag)) count += 1;
    if (n.children.length > 0) count += countDrawableNodes(n.children);
  }
  return count;
}

function serializeSafeNodes(nodes: SafeSvgNode[]): string {
  return nodes
    .map((n) => {
      const attrStr = Object.entries(n.attrs)
        .map(([k, v]) => `${REACT_TO_SVG_ATTR[k] || k}="${String(v)}"`)
        .join(" ");
      const open = attrStr ? `<${n.tag} ${attrStr}` : `<${n.tag}`;
      if (n.children.length === 0) {
        return `${open}/>`;
      }
      return `${open}>${serializeSafeNodes(n.children)}</${n.tag}>`;
    })
    .join("");
}

/**
 * Validates and canonicalizes an AI-generated inner SVG string.
 * Returns null if the SVG is empty, unsafe, or has fewer than 3 visible shapes.
 */
export function sanitizeStampSvg(rawMarkup: string): string | null {
  const nodes = parseSafeSvgNodes(rawMarkup);
  if (countDrawableNodes(nodes) < 3) return null;
  const serialized = serializeSafeNodes(nodes);
  if (!serialized || serialized.length > 7500) return null;
  return serialized;
}

export function isCustomStampValue(value?: string): boolean {
  return Boolean(value && value.startsWith(CUSTOM_STAMP_PREFIX));
}

export function encodeCustomStamp(data: CustomCityStampData): string {
  const payload: CustomCityStampData = {
    label: data.label.trim().slice(0, 40) || "City Stamp",
    motif: data.motif.trim().slice(0, 140) || "Unique destination sticker",
    city: data.city.trim().slice(0, 60) || "Destination",
    svg: data.svg,
    aiMode: data.aiMode === "gemini" ? "gemini" : "curated",
  };
  return `${CUSTOM_STAMP_PREFIX}${JSON.stringify(payload)}`;
}

export function parseCustomStamp(value?: string): CustomCityStampData | null {
  if (!isCustomStampValue(value) || !value) return null;
  try {
    const parsed = JSON.parse(
      value.slice(CUSTOM_STAMP_PREFIX.length)
    ) as Partial<CustomCityStampData>;
    if (!parsed || typeof parsed.svg !== "string" || typeof parsed.label !== "string") {
      return null;
    }
    const safeSvg = sanitizeStampSvg(parsed.svg);
    if (!safeSvg) return null;
    return {
      label: parsed.label.trim().slice(0, 40) || "City Stamp",
      motif: (parsed.motif || "").trim().slice(0, 140),
      city: (parsed.city || "").trim().slice(0, 60),
      svg: safeSvg,
      aiMode: parsed.aiMode === "gemini" ? "gemini" : "curated",
    };
  } catch {
    return null;
  }
}

/* -------------------------------------------------------------------------- */
/* Curated City-Specific Unique Stamps (used as instant fallback + examples)  */
/* -------------------------------------------------------------------------- */

interface CuratedCityStampEntry {
  match: RegExp;
  label: string;
  motif: string;
  svg: string;
}

const CURATED_CITY_STAMPS: CuratedCityStampEntry[] = [
  {
    match: /taipei|taiwan|jiufen|taichung|kaohsiung|boba/i,
    label: "Taipei Boba Cup",
    motif: "Smiling brown-sugar pearl milk tea cup for Taipei's night markets",
    svg: `<path d="M25 6L27.5 16" stroke="#493366" stroke-width="2.4" stroke-linecap="round"/><path d="M14 16H34L31.4 39.2C31.2 40.5 30.1 41.5 28.8 41.5H19.2C17.9 41.5 16.8 40.5 16.6 39.2L14 16Z" fill="#F8E2C8" stroke="#493366" stroke-width="1.6" stroke-linejoin="round"/><ellipse cx="24" cy="16" rx="10.8" ry="2.8" fill="#DFD2F7" stroke="#493366" stroke-width="1.5"/><path d="M15.8 29C19 27.6 29 27.6 32.2 29L31.4 39.2C31.2 40.5 30.1 41.5 28.8 41.5H19.2C17.9 41.5 16.8 40.5 16.6 39.2L15.8 29Z" fill="#E8C29B" stroke="#493366" stroke-width="1.2"/><circle cx="20.2" cy="36.5" r="1.9" fill="#493366"/><circle cx="24.4" cy="37.6" r="1.9" fill="#493366"/><circle cx="28.3" cy="36.2" r="1.9" fill="#493366"/><circle cx="22.4" cy="33.8" r="1.6" fill="#493366"/><circle cx="26.8" cy="33.5" r="1.6" fill="#493366"/><circle cx="20.6" cy="23.2" r="1.15" fill="#35234B"/><circle cx="27.4" cy="23.2" r="1.15" fill="#35234B"/><ellipse cx="18.2" cy="25.2" rx="1.6" ry="1" fill="#F4A8C4"/><ellipse cx="29.8" cy="25.2" rx="1.6" ry="1" fill="#F4A8C4"/><path d="M22.4 25.4C23.3 26.4 24.7 26.4 25.6 25.4" stroke="#493366" stroke-width="1.2" stroke-linecap="round"/>`,
  },
  {
    match: /amsterdam|netherlands|holland|utrecht|rotterdam|delft/i,
    label: "Canal House & Tulip",
    motif: "Gabled Amsterdam canal house paired with a cheerful pastel tulip",
    svg: `<path d="M10 39H38" stroke="#9BBCE6" stroke-width="2" stroke-linecap="round"/><path d="M12 20L12 38H28V20L24 14H16L12 20Z" fill="#F7D6E4" stroke="#493366" stroke-width="1.6" stroke-linejoin="round"/><path d="M15.5 14V11.5H24.5V14" fill="#F4A8C4" stroke="#493366" stroke-width="1.4" stroke-linejoin="round"/><rect x="15.5" y="21" width="3.5" height="4.5" rx="0.8" fill="#FFFDF9" stroke="#493366" stroke-width="1.2"/><rect x="21" y="21" width="3.5" height="4.5" rx="0.8" fill="#FFFDF9" stroke="#493366" stroke-width="1.2"/><rect x="18" y="30" width="4" height="8" rx="1" fill="#DFD2F7" stroke="#493366" stroke-width="1.2"/><path d="M34 38V24" stroke="#493366" stroke-width="1.5" stroke-linecap="round"/><path d="M34 32C31.2 31.4 29.8 29.4 30.2 27.2C32.4 27.8 33.8 29.6 34 32Z" fill="#BFE0A4" stroke="#493366" stroke-width="1.2"/><path d="M34 25C30.4 25 29 21.8 29.8 18.2L32.4 20.6L34 17.5L35.6 20.6L38.2 18.2C39 21.8 37.6 25 34 25Z" fill="#F9DE8B" stroke="#493366" stroke-width="1.4" stroke-linejoin="round"/>`,
  },
  {
    match: /barcelona|gaudi|catalonia|madrid|seville|spain|valencia/i,
    label: "Gaudí Sun Mosaic",
    motif: "Warm Mediterranean mosaic sun tile inspired by Barcelona's trencadís",
    svg: `<circle cx="24" cy="24" r="16" fill="#FFF8F0" stroke="#493366" stroke-width="1.6"/><circle cx="24" cy="24" r="9.5" fill="#F9DE8B" stroke="#493366" stroke-width="1.5"/><path d="M24 8.5L26.2 13.5H21.8L24 8.5Z" fill="#F4B792" stroke="#493366" stroke-width="1.2" stroke-linejoin="round"/><path d="M24 39.5L26.2 34.5H21.8L24 39.5Z" fill="#F4B792" stroke="#493366" stroke-width="1.2" stroke-linejoin="round"/><path d="M8.5 24L13.5 21.8V26.2L8.5 24Z" fill="#7AA4D6" stroke="#493366" stroke-width="1.2" stroke-linejoin="round"/><path d="M39.5 24L34.5 21.8V26.2L39.5 24Z" fill="#7AA4D6" stroke="#493366" stroke-width="1.2" stroke-linejoin="round"/><circle cx="13.8" cy="13.8" r="2.2" fill="#F4A8C4" stroke="#493366" stroke-width="1.1"/><circle cx="34.2" cy="13.8" r="2.2" fill="#BFE0A4" stroke="#493366" stroke-width="1.1"/><circle cx="13.8" cy="34.2" r="2.2" fill="#BFE0A4" stroke="#493366" stroke-width="1.1"/><circle cx="34.2" cy="34.2" r="2.2" fill="#DFD2F7" stroke="#493366" stroke-width="1.1"/><circle cx="21.4" cy="23.2" r="1.1" fill="#35234B"/><circle cx="26.6" cy="23.2" r="1.1" fill="#35234B"/><path d="M22.2 26.2C23.2 27.3 24.8 27.3 25.8 26.2" stroke="#493366" stroke-width="1.2" stroke-linecap="round"/>`,
  },
  {
    match: /bangkok|thailand|chiang mai|phuket|krabi/i,
    label: "Golden Lotus & Mango",
    motif: "Blossoming pastel Thai lotus resting beside sweet mango sticky rice",
    svg: `<ellipse cx="24" cy="34.5" rx="14.5" ry="4.5" fill="#D4EBF9" stroke="#493366" stroke-width="1.5"/><path d="M24 11C28 16.5 28.5 23.5 24 29.5C19.5 23.5 20 16.5 24 11Z" fill="#F7D6E4" stroke="#493366" stroke-width="1.5" stroke-linejoin="round"/><path d="M24 29.5C17.5 27.8 13.2 23.2 12.2 17.4C17.4 18.6 21.8 22.6 24 29.5Z" fill="#F4A8C4" stroke="#493366" stroke-width="1.5" stroke-linejoin="round"/><path d="M24 29.5C30.5 27.8 34.8 23.2 35.8 17.4C30.6 18.6 26.2 22.6 24 29.5Z" fill="#F4A8C4" stroke="#493366" stroke-width="1.5" stroke-linejoin="round"/><path d="M12.5 31.5C15.5 28.2 19.5 28.2 22.5 31.5C19.2 33.4 15.8 33.4 12.5 31.5Z" fill="#BFE0A4" stroke="#493366" stroke-width="1.3"/><path d="M25.5 31.5C28.5 28.2 32.5 28.2 35.5 31.5C32.2 33.4 28.8 33.4 25.5 31.5Z" fill="#BFE0A4" stroke="#493366" stroke-width="1.3"/><circle cx="24" cy="24.5" r="2.6" fill="#F9DE8B" stroke="#493366" stroke-width="1.2"/>`,
  },
  {
    match: /reykjavik|iceland|tromso|norway|aurora|lapland/i,
    label: "Aurora Puffin",
    motif: "Cute Icelandic puffin perched beneath pastel northern lights",
    svg: `<circle cx="24" cy="24" r="16.5" fill="#EDE4FA" stroke="#493366" stroke-width="1.5"/><path d="M11 17.5C15 13 21 19 26 14.5C30 11 34 15 37 13.5" stroke="#9CE0B4" stroke-width="3" stroke-linecap="round"/><path d="M12 20.5C16.5 16.5 22 21.5 27.5 17.5C31 15 34.5 17.5 37 16.5" stroke="#D4EBF9" stroke-width="2" stroke-linecap="round"/><ellipse cx="23.5" cy="29.5" rx="8.2" ry="9" fill="#493366"/><ellipse cx="24.5" cy="31" rx="5.2" ry="6.5" fill="#FFFDF9"/><circle cx="22.8" cy="22.2" r="5.4" fill="#493366"/><circle cx="24" cy="22.6" r="3.4" fill="#FFFDF9"/><circle cx="24.4" cy="22.2" r="1.1" fill="#35234B"/><path d="M27.4 21.2L33.5 23.2L27.2 25.4Z" fill="#F4B792" stroke="#493366" stroke-width="1.2" stroke-linejoin="round"/><line x1="29.8" y1="22.1" x2="29.4" y2="24.6" stroke="#F9DE8B" stroke-width="1.3"/>`,
  },
  {
    match: /san francisco|bay area|oakland|california|golden gate/i,
    label: "Misty Golden Gate",
    motif: "Terracotta Golden Gate towers peeking through cozy Karl the Fog",
    svg: `<circle cx="24" cy="23" r="15.5" fill="#E8F3FC" stroke="#493366" stroke-width="1.5"/><rect x="15" y="13" width="3.2" height="19" rx="1" fill="#F49A82" stroke="#493366" stroke-width="1.3"/><rect x="29.8" y="13" width="3.2" height="19" rx="1" fill="#F49A82" stroke="#493366" stroke-width="1.3"/><line x1="9.5" y1="26.5" x2="38.5" y2="26.5" stroke="#493366" stroke-width="1.8" stroke-linecap="round"/><path d="M9.5 24.5C12.5 24 14.8 18 16.6 14C19.2 22 28.8 22 31.4 14C33.2 18 35.5 24 38.5 24.5" stroke="#493366" stroke-width="1.4" stroke-linecap="round"/><line x1="20.5" y1="19.5" x2="20.5" y2="26.5" stroke="#493366" stroke-width="1" opacity="0.6"/><line x1="24" y1="20.5" x2="24" y2="26.5" stroke="#493366" stroke-width="1" opacity="0.6"/><line x1="27.5" y1="19.5" x2="27.5" y2="26.5" stroke="#493366" stroke-width="1" opacity="0.6"/><path d="M11 35C11 32.5 13 31 15.2 31.4C16.4 29.2 19.6 29 21.4 30.8C23.4 29.2 27.2 29.5 28.5 31.6C31.2 30.8 34.8 32 35.5 34.6C36.8 35.2 36.8 38 34.4 38.4H13.5C11.6 38.4 11 36.8 11 35Z" fill="#FFFDF9" stroke="#493366" stroke-width="1.4" stroke-linejoin="round"/>`,
  },
  {
    match: /sydney|melbourne|australia|bondi/i,
    label: "Harbor Opera Sails",
    motif: "Iconic pastel white sails rising over sparkling Sydney Harbor waves",
    svg: `<circle cx="34.5" cy="13.5" r="4" fill="#F9DE8B" stroke="#493366" stroke-width="1.3"/><path d="M10.5 31.5C12.5 22 17.5 16 23.5 14C21.5 21.5 21 26.5 22.5 31.5H10.5Z" fill="#FFFDF9" stroke="#493366" stroke-width="1.5" stroke-linejoin="round"/><path d="M19.5 31.5C21.5 23 26.5 18 32 16.5C30 22.5 29.5 27 31 31.5H19.5Z" fill="#F3EAFA" stroke="#493366" stroke-width="1.5" stroke-linejoin="round"/><path d="M29 31.5C30.8 25.5 34.2 22.5 38 22C36.8 25.8 36.5 28.6 37.5 31.5H29Z" fill="#FFFDF9" stroke="#493366" stroke-width="1.5" stroke-linejoin="round"/><path d="M9 35.5C12 33.5 15 37.5 18 35.5C21 33.5 24 37.5 27 35.5C30 33.5 33 37.5 36 35.5C37.5 34.5 39 35 40 35.8" stroke="#7AA4D6" stroke-width="2" stroke-linecap="round"/><path d="M12 39.5C15 38 18 41 21 39.5C24 38 27 41 30 39.5C33 38 35 40 37 39.5" stroke="#9BBCE6" stroke-width="1.5" stroke-linecap="round"/>`,
  },
  {
    match: /copenhagen|stockholm|denmark|sweden|oslo|helsinki/i,
    label: "Nordic Bike & Bun",
    motif: "Pastel city bicycle with a warm cardamom bun in the front basket",
    svg: `<circle cx="14.5" cy="32.5" r="6" fill="#E8F3FC" stroke="#493366" stroke-width="1.6"/><circle cx="33.5" cy="32.5" r="6" fill="#E8F3FC" stroke="#493366" stroke-width="1.6"/><path d="M14.5 32.5L22.5 32.5L28 21.5L19 21.5L14.5 32.5Z" stroke="#493366" stroke-width="1.6" stroke-linejoin="round"/><path d="M28 21.5L33.5 32.5" stroke="#493366" stroke-width="1.6" stroke-linecap="round"/><path d="M17.5 18.5H21.5" stroke="#493366" stroke-width="1.8" stroke-linecap="round"/><path d="M26.5 16.5H30.5" stroke="#493366" stroke-width="1.6" stroke-linecap="round"/><rect x="29.5" y="16.5" width="7.5" height="6" rx="1.5" fill="#F9D59E" stroke="#493366" stroke-width="1.4"/><circle cx="33.2" cy="15.2" r="3" fill="#F4C79B" stroke="#493366" stroke-width="1.3"/><path d="M32 15.2C32.7 14.3 33.8 14.3 34.4 15.2" stroke="#493366" stroke-width="1" stroke-linecap="round"/>`,
  },
  {
    match: /hong kong|singapore|shanghai|beijing|chengdu|dim sum|china/i,
    label: "Steaming Dim Sum",
    motif: "Bamboo steamer basket brimming with smiling pastel dumplings",
    svg: `<path d="M19 13C19 10.6 21 10.6 21 8.4" stroke="#A993C4" stroke-width="1.5" stroke-linecap="round"/><path d="M27 13C27 10.6 29 10.6 29 8.4" stroke="#A993C4" stroke-width="1.5" stroke-linecap="round"/><ellipse cx="19" cy="23.5" rx="6.5" ry="5.5" fill="#FFFDF9" stroke="#493366" stroke-width="1.5"/><ellipse cx="29" cy="23.5" rx="6.5" ry="5.5" fill="#FFFDF9" stroke="#493366" stroke-width="1.5"/><circle cx="17.5" cy="23.5" r="0.9" fill="#35234B"/><circle cx="20.5" cy="23.5" r="0.9" fill="#35234B"/><circle cx="27.5" cy="23.5" r="0.9" fill="#35234B"/><circle cx="30.5" cy="23.5" r="0.9" fill="#35234B"/><ellipse cx="24" cy="28" rx="15" ry="4" fill="#F9D59E" stroke="#493366" stroke-width="1.5"/><path d="M9 28V35.5C9 38.2 15.7 40 24 40C32.3 40 39 38.2 39 35.5V28C39 30.2 32.3 32 24 32C15.7 32 9 30.2 9 28Z" fill="#F4C79B" stroke="#493366" stroke-width="1.6" stroke-linejoin="round"/><line x1="10" y1="34.5" x2="38" y2="34.5" stroke="#493366" stroke-width="1.1" opacity="0.45"/>`,
  },
  {
    match: /hawaii|honolulu|maui|bali|okinawa|maldives|miami|cancun|tulum|rio/i,
    label: "Island Hibiscus",
    motif: "Tropical blush hibiscus bloom floating above a sunny coastal wave",
    svg: `<circle cx="24" cy="16" r="6.2" fill="#F7D6E4" stroke="#493366" stroke-width="1.5"/><circle cx="31.5" cy="21.5" r="6.2" fill="#F4A8C4" stroke="#493366" stroke-width="1.5"/><circle cx="28.6" cy="30" r="6.2" fill="#F7D6E4" stroke="#493366" stroke-width="1.5"/><circle cx="19.4" cy="30" r="6.2" fill="#F4A8C4" stroke="#493366" stroke-width="1.5"/><circle cx="16.5" cy="21.5" r="6.2" fill="#F7D6E4" stroke="#493366" stroke-width="1.5"/><circle cx="24" cy="23.5" r="4.2" fill="#F9DE8B" stroke="#493366" stroke-width="1.4"/><circle cx="24" cy="23.5" r="1.4" fill="#F4B792"/><path d="M10 39C13.5 36.8 17 40.5 20.5 38.5C24 36.5 27.5 40.5 31 38.5C34.5 36.5 36.5 38.5 38.5 39" stroke="#7AA4D6" stroke-width="1.8" stroke-linecap="round"/>`,
  },
  {
    match: /santorini|athens|greece|mykonos|amalfi|positano|sicily|mediterranean/i,
    label: "Aegean Blue Dome",
    motif: "Sun-bleached whitewashed chapel dome with a cheerful coastal lemon",
    svg: `<path d="M13 24C13 17.4 18 12.5 24 12.5C30 12.5 35 17.4 35 24H13Z" fill="#7AA4D6" stroke="#493366" stroke-width="1.6" stroke-linejoin="round"/><line x1="24" y1="8" x2="24" y2="12.5" stroke="#493366" stroke-width="1.6" stroke-linecap="round"/><line x1="21.8" y1="10" x2="26.2" y2="10" stroke="#493366" stroke-width="1.5" stroke-linecap="round"/><rect x="11" y="24" width="26" height="14" rx="2.5" fill="#FFFDF9" stroke="#493366" stroke-width="1.6"/><path d="M20.5 38V31C20.5 29 22 27.5 24 27.5C26 27.5 27.5 29 27.5 31V38" fill="#D4EBF9" stroke="#493366" stroke-width="1.4"/><ellipse cx="35.5" cy="35" rx="4.2" ry="3.2" fill="#F9DE8B" stroke="#493366" stroke-width="1.3"/><path d="M35.5 31.8C36.8 30 39 30 39.8 31.4C38.2 32.4 36.8 32.4 35.5 31.8Z" fill="#BFE0A4" stroke="#493366" stroke-width="1.1"/>`,
  },
  {
    match: /zurich|switzerland|zermatt|interlaken|banff|patagonia|chamonix|vancouver|denver|aspen/i,
    label: "Alpine Cable Car",
    motif: "Snow-dusted mountain peaks with a tiny pastel alpine gondola",
    svg: `<path d="M8 36L19.5 16L31 36H8Z" fill="#D4EBF9" stroke="#493366" stroke-width="1.6" stroke-linejoin="round"/><path d="M21 36L30.5 20.5L40 36H21Z" fill="#DFD2F7" stroke="#493366" stroke-width="1.6" stroke-linejoin="round"/><path d="M15.8 22.4L19.5 16L23.2 22.4L21 21L19.5 22.8L18 21L15.8 22.4Z" fill="#FFFDF9" stroke="#493366" stroke-width="1.2" stroke-linejoin="round"/><line x1="9" y1="13" x2="39" y2="9" stroke="#493366" stroke-width="1.4" stroke-linecap="round"/><line x1="30" y1="10.2" x2="30" y2="14" stroke="#493366" stroke-width="1.4"/><rect x="26" y="14" width="8" height="6" rx="2" fill="#F4A8C4" stroke="#493366" stroke-width="1.4"/><rect x="28" y="15.6" width="4" height="2.4" rx="0.6" fill="#FFFDF9"/>`,
  },
  {
    match: /tokyo|shibuya|shinjuku|osaka|japan|harajuku|ramen/i,
    label: "Tokyo Ramen Bowl",
    motif: "Steaming shoyu ramen bowl topped with narutomaki swirl & soft egg",
    svg: `<path d="M19 14C19 11.5 21 11.5 21 9" stroke="#A993C4" stroke-width="1.5" stroke-linecap="round"/><path d="M27 14C27 11.5 29 11.5 29 9" stroke="#A993C4" stroke-width="1.5" stroke-linecap="round"/><line x1="26" y1="18" x2="39" y2="11" stroke="#493366" stroke-width="1.6" stroke-linecap="round"/><line x1="28.5" y1="19.5" x2="40" y2="14.5" stroke="#493366" stroke-width="1.6" stroke-linecap="round"/><ellipse cx="24" cy="23" rx="14.5" ry="4.5" fill="#F9D59E" stroke="#493366" stroke-width="1.5"/><circle cx="19" cy="22.4" r="3" fill="#FFFDF9" stroke="#493366" stroke-width="1.2"/><circle cx="19" cy="22.4" r="1.1" fill="#F4A8C4"/><ellipse cx="27.5" cy="22.2" rx="3.4" ry="2.2" fill="#FFFDF9" stroke="#493366" stroke-width="1.2"/><circle cx="27.5" cy="22.2" r="1.3" fill="#F9DE8B"/><path d="M9.5 23.5C9.5 32.5 15.5 38 24 38C32.5 38 38.5 32.5 38.5 23.5C35.2 26 29.8 27.2 24 27.2C18.2 27.2 12.8 26 9.5 23.5Z" fill="#F7D6E4" stroke="#493366" stroke-width="1.6" stroke-linejoin="round"/><rect x="18.5" y="37.8" width="11" height="2.6" rx="1.2" fill="#DFD2F7" stroke="#493366" stroke-width="1.3"/>`,
  },
  {
    match: /kyoto|uji|nara/i,
    label: "Kyoto Matcha Bowl",
    motif: "Whisked ceremonial Uji matcha in a hand-glazed ceramic chawan",
    svg: `<path d="M19 14C19 11.5 21 11.5 21 9" stroke="#A993C4" stroke-width="1.5" stroke-linecap="round"/><path d="M27 14C27 11.5 29 11.5 29 9" stroke="#A993C4" stroke-width="1.5" stroke-linecap="round"/><ellipse cx="24" cy="21" rx="14.5" ry="4.8" fill="#C6E3A6" stroke="#493366" stroke-width="1.6"/><path d="M17.5 21C20 19.6 24 22.2 29.5 20.6" stroke="#FFFFFF" stroke-width="1.4" stroke-linecap="round" opacity="0.85"/><path d="M9.5 21.5C9.5 31.5 15.4 37.8 24 37.8C32.6 37.8 38.5 31.5 38.5 21.5C35.2 24.4 29.9 25.8 24 25.8C18.1 25.8 12.8 24.4 9.5 21.5Z" fill="#EAE0FA" stroke="#493366" stroke-width="1.6" stroke-linejoin="round"/><rect x="18.5" y="37.5" width="11" height="2.6" rx="1.3" fill="#D5C3EC" stroke="#493366" stroke-width="1.3"/><circle cx="24" cy="31.5" r="2.2" fill="#F6D5E4"/>`,
  },
  {
    match: /paris|lyon|france|bordeaux|nice/i,
    label: "Paris Croissant",
    motif: "Warm flaky golden butter croissant fresh from a Marais boulangerie",
    svg: `<path d="M10.5 30.5C8.5 25.2 12 16.5 24 16.5C36 16.5 39.5 25.2 37.5 30.5C36.4 33.4 32.8 34.4 30.5 32.2C28.8 30.5 27.1 29.4 24 29.4C20.9 29.4 19.2 30.5 17.5 32.2C15.2 34.4 11.6 33.4 10.5 30.5Z" fill="#F9D59E" stroke="#493366" stroke-width="1.7" stroke-linejoin="round"/><path d="M18.5 17.5C17.2 21.5 17.2 26 18.8 30.2" stroke="#493366" stroke-width="1.5" stroke-linecap="round"/><path d="M29.5 17.5C30.8 21.5 30.8 26 29.2 30.2" stroke="#493366" stroke-width="1.5" stroke-linecap="round"/><path d="M13 21.8C12.8 24.8 13.4 27.6 14.8 30" stroke="#493366" stroke-width="1.3" stroke-linecap="round"/><path d="M35 21.8C35.2 24.8 34.6 27.6 33.2 30" stroke="#493366" stroke-width="1.3" stroke-linecap="round"/><path d="M24 9L24.8 11.3L27 12L24.8 12.7L24 15L23.2 12.7L21 12L23.2 11.3L24 9Z" fill="#DFD2F7" stroke="#493366" stroke-width="1"/>`,
  },
  {
    match: /lisbon|lisboa|porto|portugal|alfama/i,
    label: "Lisbon Azulejo",
    motif: "Hand-painted cobalt-and-butter Portuguese azulejo ceramic tile",
    svg: `<rect x="7.5" y="7.5" width="33" height="33" rx="6" fill="#F7FBFF" stroke="#493366" stroke-width="1.7"/><rect x="11" y="11" width="26" height="26" rx="3.5" fill="#E5F1FC" stroke="#5D8CC2" stroke-width="1.2"/><path d="M24 13.5C26.4 16.4 26.4 20.6 24 23.5C21.6 20.6 21.6 16.4 24 13.5Z" fill="#7AA4D6" stroke="#493366" stroke-width="1.15"/><path d="M24 34.5C26.4 31.6 26.4 27.4 24 24.5C21.6 27.4 21.6 31.6 24 34.5Z" fill="#7AA4D6" stroke="#493366" stroke-width="1.15"/><path d="M13.5 24C16.4 21.6 20.6 21.6 23.5 24C20.6 26.4 16.4 26.4 13.5 24Z" fill="#9BBCE6" stroke="#493366" stroke-width="1.15"/><path d="M34.5 24C31.6 21.6 27.4 21.6 24.5 24C27.4 26.4 31.6 26.4 34.5 24Z" fill="#9BBCE6" stroke="#493366" stroke-width="1.15"/><circle cx="17.5" cy="17.5" r="1.5" fill="#F2D179"/><circle cx="30.5" cy="17.5" r="1.5" fill="#F2D179"/><circle cx="17.5" cy="30.5" r="1.5" fill="#F2D179"/><circle cx="30.5" cy="30.5" r="1.5" fill="#F2D179"/><circle cx="24" cy="24" r="3" fill="#FFFFFF" stroke="#493366" stroke-width="1.3"/>`,
  },
  {
    match: /seoul|busan|korea|jeju/i,
    label: "Seoul Hanok Moon",
    motif: "Curved Korean hanok roofline glowing under a pastel crescent moon",
    svg: `<circle cx="24" cy="24" r="17" fill="#F3EAFA" stroke="#493366" stroke-width="1.5"/><path d="M30.5 13.2C27.6 13.8 25.8 16.6 26.5 19.4C27.1 21.8 29.4 23.4 31.9 23.1C29.8 24.6 26.9 24.3 25.1 22.4C23 20.2 23.1 16.6 25.4 14.5C26.9 13.2 28.8 12.8 30.5 13.2Z" fill="#F9DE8B" stroke="#493366" stroke-width="1.2" stroke-linejoin="round"/><circle cx="16.5" cy="16.5" r="1.6" fill="#F6B8D2"/><path d="M9.5 29C14.5 28.2 19 25.2 24 21.8C29 25.2 33.5 28.2 38.5 29L35.5 31.8H12.5L9.5 29Z" fill="#A98CE0" stroke="#493366" stroke-width="1.5" stroke-linejoin="round"/><rect x="14.5" y="31.8" width="19" height="7.7" rx="1.5" fill="#FFF7EE" stroke="#493366" stroke-width="1.5"/><rect x="20.5" y="33.8" width="7" height="5.7" fill="#F7D6E4" stroke="#493366" stroke-width="1.2"/>`,
  },
  {
    match: /mexico|cdmx|oaxaca|guadalajara/i,
    label: "CDMX Talavera Cactus",
    motif: "Smiling sage cactus blooming in a painted terracotta Talavera pot",
    svg: `<rect x="19" y="12" width="10" height="19" rx="5" fill="#BFE0A4" stroke="#493366" stroke-width="1.6"/><path d="M19 22H15.5C13.8 22 12.5 20.7 12.5 19V16.5C12.5 15.1 13.6 14 15 14C16.4 14 17.5 15.1 17.5 16.5V18.5" fill="#BFE0A4" stroke="#493366" stroke-width="1.6" stroke-linecap="round"/><path d="M29 24H32.5C34.2 24 35.5 22.7 35.5 21V18.5C35.5 17.1 34.4 16 33 16C31.6 16 30.5 17.1 30.5 18.5V20.5" fill="#BFE0A4" stroke="#493366" stroke-width="1.6" stroke-linecap="round"/><circle cx="24" cy="11" r="2.8" fill="#F4A8C7" stroke="#493366" stroke-width="1.2"/><circle cx="22" cy="21" r="1" fill="#35234B"/><circle cx="26" cy="21" r="1" fill="#35234B"/><path d="M15.5 29.5H32.5L30.2 39.5C30 40.3 29.3 40.8 28.5 40.8H19.5C18.7 40.8 18 40.3 17.8 39.5L15.5 29.5Z" fill="#F4B792" stroke="#493366" stroke-width="1.6" stroke-linejoin="round"/><rect x="14" y="27" width="20" height="3.6" rx="1.8" fill="#F9CFAF" stroke="#493366" stroke-width="1.5"/>`,
  },
  {
    match: /new york|nyc|brooklyn|manhattan/i,
    label: "NYC Blush Apple",
    motif: "Crisp pastel Big Apple charm for Manhattan strolls and Brooklyn cafes",
    svg: `<path d="M24 16V10.5" stroke="#493366" stroke-width="1.8" stroke-linecap="round"/><path d="M24.5 13C26.5 9.5 31 9.5 32.5 12C29.8 14.5 26.8 14.8 24.5 13Z" fill="#C6E3A6" stroke="#493366" stroke-width="1.4" stroke-linejoin="round"/><path d="M24 17.2C20.5 14.6 12.5 16 12.5 24.5C12.5 32.8 17.5 39 21.5 39C23 39 23.5 38.2 24 38.2C24.5 38.2 25 39 26.5 39C30.5 39 35.5 32.8 35.5 24.5C35.5 16 27.5 14.6 24 17.2Z" fill="#F4A8C4" stroke="#493366" stroke-width="1.7" stroke-linejoin="round"/><path d="M16.8 22.5C16.8 20.4 18 19 19.6 18.6" stroke="#FFFFFF" stroke-width="2" stroke-linecap="round" opacity="0.85"/>`,
  },
  {
    match: /london|uk|england|edinburgh|scotland/i,
    label: "London Teacup",
    motif: "Porcelain afternoon tea cup steaming softly against London clouds",
    svg: `<path d="M19 15C19 12.8 21 12.8 21 10.5" stroke="#A993C4" stroke-width="1.5" stroke-linecap="round"/><path d="M25 14.5C25 12.3 27 12.3 27 10" stroke="#A993C4" stroke-width="1.5" stroke-linecap="round"/><path d="M33.5 21.5H36C38.2 21.5 39.8 23.2 39.8 25.3C39.8 27.4 38.2 29 36 29H32.5" stroke="#493366" stroke-width="1.7" stroke-linecap="round"/><path d="M11.5 19.5H34V27C34 32.8 29.3 36.5 22.75 36.5C16.2 36.5 11.5 32.8 11.5 27V19.5Z" fill="#D4EBF9" stroke="#493366" stroke-width="1.7" stroke-linejoin="round"/><ellipse cx="22.8" cy="38.2" rx="13.5" ry="2.5" fill="#F5F0FB" stroke="#493366" stroke-width="1.5"/><circle cx="22.8" cy="27.2" r="2.2" fill="#F6D5E4"/>`,
  },
  {
    match: /rome|roma|milan|florence|venice|italy|naples|bologna/i,
    label: "Italian Gelato",
    motif: "Double-scoop pistachio and berry gelato cone for sunlit piazza walks",
    svg: `<circle cx="27.5" cy="17.5" r="6.5" fill="#DCECC9" stroke="#493366" stroke-width="1.6"/><circle cx="20.5" cy="19" r="7" fill="#F6D5E4" stroke="#493366" stroke-width="1.6"/><path d="M15.5 24.5H32.5L24 41.5L15.5 24.5Z" fill="#F9D59E" stroke="#493366" stroke-width="1.6" stroke-linejoin="round"/><line x1="18.5" y1="29.5" x2="29.5" y2="29.5" stroke="#493366" stroke-width="1.1" opacity="0.45"/><line x1="21" y1="34.5" x2="27" y2="34.5" stroke="#493366" stroke-width="1.1" opacity="0.45"/>`,
  },
];

/* Procedural charming fallback emblems for any other destination in the world */
interface ProceduralTemplate {
  key: string;
  labelSuffix: string;
  motifTemplate: (city: string) => string;
  buildSvg: (p: { bg: string; primary: string; secondary: string; accent: string }) => string;
}

const PROCEDURAL_PALETTES = [
  { bg: "#F3EAFA", primary: "#F7D6E4", secondary: "#DFD2F7", accent: "#F9DE8B" },
  { bg: "#EBF7FE", primary: "#9BBCE6", secondary: "#F9DE8B", accent: "#F4A8C4" },
  { bg: "#F1FAE6", primary: "#BFE0A4", secondary: "#F9D59E", accent: "#F7D6E4" },
  { bg: "#FFF2EA", primary: "#F4B792", secondary: "#DFD2F7", accent: "#C6E3A6" },
  { bg: "#FFF5F9", primary: "#F4A8C4", secondary: "#D4EBF9", accent: "#F9DE8B" },
];

const PROCEDURAL_TEMPLATES: ProceduralTemplate[] = [
  {
    key: "lantern",
    labelSuffix: "Paper Lantern",
    motifTemplate: (city) =>
      `Glowing evening paper lantern crafted for strolling ${city}'s backstreets`,
    buildSvg: (p) =>
      `<line x1="24" y1="7" x2="24" y2="12" stroke="#493366" stroke-width="1.6" stroke-linecap="round"/><rect x="19.5" y="11.5" width="9" height="3" rx="1.2" fill="${p.secondary}" stroke="#493366" stroke-width="1.4"/><ellipse cx="24" cy="24.5" rx="12" ry="11" fill="${p.primary}" stroke="#493366" stroke-width="1.6"/><path d="M18 14.5C15.5 20.5 15.5 28.5 18 34.5" stroke="#493366" stroke-width="1.2" opacity="0.65"/><path d="M30 14.5C32.5 20.5 32.5 28.5 30 34.5" stroke="#493366" stroke-width="1.2" opacity="0.65"/><rect x="19.5" y="34.5" width="9" height="3" rx="1.2" fill="${p.secondary}" stroke="#493366" stroke-width="1.4"/><line x1="24" y1="37.5" x2="24" y2="41.5" stroke="#493366" stroke-width="1.5" stroke-linecap="round"/><circle cx="24" cy="24.5" r="3" fill="${p.accent}" stroke="#493366" stroke-width="1.2"/>`,
  },
  {
    key: "tram",
    labelSuffix: "Vintage Tram",
    motifTemplate: (city) =>
      `Pastel neighborhood tramcar gliding through ${city}'s sunlit avenues`,
    buildSvg: (p) =>
      `<path d="M18 11L24 14.5L30 11" stroke="#493366" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"/><rect x="12" y="15" width="24" height="20" rx="5" fill="${p.primary}" stroke="#493366" stroke-width="1.6"/><rect x="15.5" y="18.5" width="7" height="7" rx="1.5" fill="#FFFDF9" stroke="#493366" stroke-width="1.3"/><rect x="25.5" y="18.5" width="7" height="7" rx="1.5" fill="#FFFDF9" stroke="#493366" stroke-width="1.3"/><rect x="12" y="28" width="24" height="3.5" fill="${p.secondary}" stroke="#493366" stroke-width="1.2"/><circle cx="17" cy="32.5" r="1.6" fill="${p.accent}" stroke="#493366" stroke-width="1"/><circle cx="31" cy="32.5" r="1.6" fill="${p.accent}" stroke="#493366" stroke-width="1"/><line x1="15" y1="35.5" x2="14" y2="39.5" stroke="#493366" stroke-width="1.7" stroke-linecap="round"/><line x1="33" y1="35.5" x2="34" y2="39.5" stroke="#493366" stroke-width="1.7" stroke-linecap="round"/><line x1="10" y1="39.5" x2="38" y2="39.5" stroke="#493366" stroke-width="1.4" stroke-linecap="round"/>`,
  },
  {
    key: "cafe-arch",
    labelSuffix: "Sunlit Archway",
    motifTemplate: (city) =>
      `Charming pastel archway and blooming balcony celebrating ${city}'s architecture`,
    buildSvg: (p) =>
      `<rect x="10" y="11" width="28" height="28" rx="4" fill="${p.bg}" stroke="#493366" stroke-width="1.6"/><path d="M16 39V25C16 20.6 19.6 17 24 17C28.4 17 32 20.6 32 25V39H16Z" fill="${p.primary}" stroke="#493366" stroke-width="1.6"/><circle cx="24" cy="24" r="3.2" fill="${p.accent}" stroke="#493366" stroke-width="1.3"/><circle cx="13.5" cy="14.5" r="2.2" fill="${p.secondary}" stroke="#493366" stroke-width="1.1"/><circle cx="34.5" cy="14.5" r="2.2" fill="${p.secondary}" stroke="#493366" stroke-width="1.1"/><path d="M19 32H29" stroke="#493366" stroke-width="1.4" stroke-linecap="round"/>`,
  },
  {
    key: "lighthouse",
    labelSuffix: "Coastal Beacon",
    motifTemplate: (city) =>
      `Striped pastel seaside beacon and gentle breeze crafted for ${city}`,
    buildSvg: (p) =>
      `<circle cx="24" cy="24" r="16" fill="${p.bg}" stroke="#493366" stroke-width="1.5"/><path d="M20 15H28L30.5 36H17.5L20 15Z" fill="#FFFDF9" stroke="#493366" stroke-width="1.5" stroke-linejoin="round"/><path d="M19.3 21H28.7L29.3 25.5H18.7L19.3 21Z" fill="${p.primary}" stroke="#493366" stroke-width="1.1"/><rect x="20.5" y="10.5" width="7" height="4.5" rx="1" fill="${p.accent}" stroke="#493366" stroke-width="1.3"/><path d="M19.5 10.5L24 7.5L28.5 10.5H19.5Z" fill="${p.secondary}" stroke="#493366" stroke-width="1.3" stroke-linejoin="round"/><path d="M11 36.5C15 34.5 19 38.5 24 36.5C29 34.5 33 38.5 37 36.5" stroke="#7AA4D6" stroke-width="1.8" stroke-linecap="round"/>`,
  },
  {
    key: "teahouse-star",
    labelSuffix: "Postmark Crest",
    motifTemplate: (city) =>
      `Collectible scalloped city seal with botanical blooms unique to ${city}`,
    buildSvg: (p) =>
      `<circle cx="24" cy="24" r="16.5" fill="${p.bg}" stroke="#493366" stroke-width="1.6"/><circle cx="24" cy="24" r="12.5" fill="#FFFDF9" stroke="#493366" stroke-width="1.2" stroke-dasharray="2.5 2.5"/><path d="M24 13.5L26.8 20.2L34 20.9L28.5 25.6L30.2 32.8L24 29L17.8 32.8L19.5 25.6L14 20.9L21.2 20.2L24 13.5Z" fill="${p.primary}" stroke="#493366" stroke-width="1.5" stroke-linejoin="round"/><circle cx="24" cy="24" r="2.8" fill="${p.accent}" stroke="#493366" stroke-width="1.2"/><circle cx="13" cy="14" r="2" fill="${p.secondary}"/><circle cx="35" cy="34" r="2" fill="${p.secondary}"/>`,
  },
];

function hashString(input: string): number {
  let h = 2166136261;
  for (let i = 0; i < input.length; i++) {
    h ^= input.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return Math.abs(h);
}

/**
 * Generates a charming, unique city stamp offline / when Gemini is unavailable.
 * Matches curated world-city stamps first, and composes a deterministic unique
 * city sticker for any other destination while honoring `avoidLabels` on re-roll.
 */
export function generateFallbackCityStamp(
  destination: string,
  tripName?: string,
  avoidLabels: string[] = []
): CustomCityStampData {
  const cleanCity = (destination || tripName || "New City").split(",")[0].trim() || "New City";
  const text = `${destination || ""} ${tripName || ""}`.trim();
  const avoidSet = new Set(avoidLabels.map((l) => l.toLowerCase()));

  // 1. Try curated city-specific match not yet seen
  const curatedMatch = CURATED_CITY_STAMPS.find(
    (entry) =>
      entry.match.test(text) && !avoidSet.has(entry.label.toLowerCase())
  );
  if (curatedMatch) {
    return {
      label: curatedMatch.label,
      motif: curatedMatch.motif,
      city: cleanCity,
      svg: sanitizeStampSvg(curatedMatch.svg) || curatedMatch.svg,
      aiMode: "curated",
    };
  }

  // 2. Otherwise pick a deterministic procedural city emblem (skipping avoided labels on re-roll)
  const seed = hashString(text.toLowerCase() || "perla");
  const shortCity =
    cleanCity.length > 14 ? `${cleanCity.slice(0, 12).trim()}…` : cleanCity;

  const rotatedTemplates = PROCEDURAL_TEMPLATES.map(
    (_, idx) => PROCEDURAL_TEMPLATES[(seed + idx) % PROCEDURAL_TEMPLATES.length]
  );
  const unseenTemplate = rotatedTemplates.find(
    (t) => !avoidSet.has(`${shortCity} ${t.labelSuffix}`.slice(0, 36).toLowerCase())
  );
  const rollOffset = avoidLabels.length;
  const tpl =
    unseenTemplate ||
    PROCEDURAL_TEMPLATES[(seed + rollOffset) % PROCEDURAL_TEMPLATES.length];
  const palette =
    PROCEDURAL_PALETTES[
      (Math.floor(seed / 7) + rollOffset) % PROCEDURAL_PALETTES.length
    ];

  const label = `${shortCity} ${tpl.labelSuffix}`.slice(0, 36);
  const rawSvg = tpl.buildSvg(palette);

  return {
    label,
    motif: tpl.motifTemplate(cleanCity),
    city: cleanCity,
    svg: sanitizeStampSvg(rawSvg) || rawSvg,
    aiMode: "curated",
  };
}
