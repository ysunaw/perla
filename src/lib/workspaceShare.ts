import { TravelProject } from "@/types/perla";

export interface PerlaBackupPayload {
  version: 2;
  exportedAt: string;
  projects: TravelProject[];
}

export function isSupabaseConfigured(): boolean {
  return Boolean(
    process.env.NEXT_PUBLIC_SUPABASE_URL &&
      process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY
  );
}

/**
 * UTF-8 safe base64url encoder/decoder so any TravelProject can be shared
 * as a clean URL hash without needing a database first.
 */
export function encodeProjectForShare(project: TravelProject): string {
  const slim: TravelProject = {
    ...project,
    // Keep URLs compact by excluding bulky cached AI bundles if huge
    recommendations: null,
  };
  const json = JSON.stringify(slim);
  const bytes = new TextEncoder().encode(json);
  let binary = "";
  bytes.forEach((b) => {
    binary += String.fromCharCode(b);
  });
  return btoa(binary).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
}

export function decodeSharedProject(encoded: string): TravelProject | null {
  try {
    const padded =
      encoded.replace(/-/g, "+").replace(/_/g, "/") +
      "===".slice((encoded.length + 3) % 4);
    const binary = atob(padded);
    const bytes = new Uint8Array(binary.length);
    for (let i = 0; i < binary.length; i++) {
      bytes[i] = binary.charCodeAt(i);
    }
    const json = new TextDecoder().decode(bytes);
    const parsed = JSON.parse(json) as Partial<TravelProject>;
    if (!parsed || typeof parsed.name !== "string" || !Array.isArray(parsed.pearls)) {
      return null;
    }
    const now = new Date().toISOString();
    return {
      id: `shared-${Date.now().toString(36)}`,
      name: parsed.name,
      destination: parsed.destination || parsed.name,
      placesToGo: parsed.placesToGo || "",
      dateMode: parsed.dateMode || "exact",
      startDate: parsed.startDate || "",
      endDate: parsed.endDate || "",
      flexibleDays: parsed.flexibleDays,
      flexibleWindow: parsed.flexibleWindow,
      instructions: parsed.instructions || "",
      accent: parsed.accent || "violet",
      emoji: parsed.emoji || "oyster",
      pearls: parsed.pearls,
      itinerary: parsed.itinerary || null,
      timelyEvents: parsed.timelyEvents || null,
      recommendations: null,
      createdAt: now,
      updatedAt: now,
    };
  } catch {
    return null;
  }
}

export function buildWorkspaceBackup(projects: TravelProject[]): PerlaBackupPayload {
  return {
    version: 2,
    exportedAt: new Date().toISOString(),
    projects,
  };
}

export function parseWorkspaceBackup(raw: string): TravelProject[] | null {
  try {
    const parsed = JSON.parse(raw);
    const list = Array.isArray(parsed) ? parsed : parsed?.projects;
    if (!Array.isArray(list)) return null;
    const valid = list.filter(
      (p) =>
        p &&
        typeof p.id === "string" &&
        typeof p.name === "string" &&
        Array.isArray(p.pearls)
    ) as TravelProject[];
    return valid.length > 0 ? valid : null;
  } catch {
    return null;
  }
}
