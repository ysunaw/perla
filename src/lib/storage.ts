import { Pearl, TravelProject } from "@/types/perla";
import { SEED_TRAVEL_PROJECTS } from "@/data/seedProjects";

/**
 * Master `Travel` folder repository contract.
 * Backed by localStorage today; cleanly swappable for Supabase or Firebase.
 */
export interface TravelFolderRepository {
  loadProjects(): TravelProject[];
  saveProjects(projects: TravelProject[]): void;
  resetProjectsToSeed(): TravelProject[];
}

const KEYS = {
  projects: "perla:v2:travel-projects",
  initialized: "perla:v2:initialized",
  restoredDemoV3: "perla:v2:restored-demo-v3",
  // Legacy v1 keys for seamless migration of existing Tokyo pearls
  legacyPearls: "perla:v1:pearls",
} as const;

function safeGetItem(key: string): string | null {
  if (typeof window === "undefined") return null;
  try {
    return window.localStorage.getItem(key);
  } catch {
    return null;
  }
}

function safeSetItem(key: string, value: string): void {
  if (typeof window === "undefined") return;
  try {
    window.localStorage.setItem(key, value);
  } catch {
    // Ignore storage quota / privacy mode errors gracefully
  }
}

export class LocalStorageTravelRepository implements TravelFolderRepository {
  loadProjects(): TravelProject[] {
    if (typeof window === "undefined") {
      return SEED_TRAVEL_PROJECTS;
    }

    const initialized = safeGetItem(KEYS.initialized);
    const raw = safeGetItem(KEYS.projects);

    if (!initialized || raw === null) {
      // Preserve any Pearls the user saved in v1 inside the Tokyo Drift project
      let initialProjects = SEED_TRAVEL_PROJECTS.map((p) => ({ ...p }));
      const legacyRaw = safeGetItem(KEYS.legacyPearls);
      if (legacyRaw) {
        try {
          const legacyPearls = JSON.parse(legacyRaw);
          if (Array.isArray(legacyPearls) && legacyPearls.length > 0) {
            initialProjects = initialProjects.map((proj) =>
              proj.id === "tokyo-drift"
                ? { ...proj, pearls: legacyPearls as Pearl[] }
                : proj
            );
          }
        } catch {
          // Ignore malformed legacy storage
        }
      }

      this.saveProjects(initialProjects);
      return initialProjects;
    }

    try {
      const parsed = JSON.parse(raw);
      if (Array.isArray(parsed)) {
        const seedWebsites = new Map<string, string>();
        for (const seedProj of SEED_TRAVEL_PROJECTS) {
          for (const sp of seedProj.pearls) {
            if (sp.websiteUrl) seedWebsites.set(sp.id, sp.websiteUrl);
          }
        }
        const BROKEN_SEED_URLS = new Set([
          "https://store.tsite.jp/daikanyama/english/",
          "https://www.tokyo-park.or.jp/park/kiyosumi/en/",
          "https://lxfactory.com/en/",
          "https://quentincafe.com/",
          "https://www.ofrparis.com/",
        ]);

        const hydrateWebsites = (list: TravelProject[]): TravelProject[] =>
          list.map((proj) => ({
            ...proj,
            pearls: proj.pearls.map((p) => {
              const cleaned =
                p.websiteUrl && BROKEN_SEED_URLS.has(p.websiteUrl)
                  ? undefined
                  : p.websiteUrl;
              const nextUrl = cleaned || seedWebsites.get(p.id);
              return nextUrl !== p.websiteUrl
                ? { ...p, websiteUrl: nextUrl }
                : p;
            }),
          }));

        const current = hydrateWebsites(parsed as TravelProject[]);
        // One-time non-destructive restore of multi-folder demo trips (CDMX, Paris, Seoul, Lisbon, Tokyo)
        if (!safeGetItem(KEYS.restoredDemoV3)) {
          const existingIds = new Set(current.map((p) => p.id));
          const missingSeeds = SEED_TRAVEL_PROJECTS.filter(
            (seed) => !existingIds.has(seed.id)
          ).map((seed) => ({ ...seed }));
          const merged = [...current, ...missingSeeds];
          safeSetItem(KEYS.restoredDemoV3, "true");
          if (missingSeeds.length > 0) {
            this.saveProjects(merged);
          }
          return merged;
        }
        return current;
      }
    } catch {
      // Fallback to seed on corrupted JSON
    }

    this.saveProjects(SEED_TRAVEL_PROJECTS);
    safeSetItem(KEYS.restoredDemoV3, "true");
    return SEED_TRAVEL_PROJECTS;
  }

  saveProjects(projects: TravelProject[]): void {
    safeSetItem(KEYS.projects, JSON.stringify(projects));
    safeSetItem(KEYS.initialized, "true");
  }

  resetProjectsToSeed(): TravelProject[] {
    this.saveProjects(SEED_TRAVEL_PROJECTS);
    return SEED_TRAVEL_PROJECTS;
  }
}

export const travelRepository: TravelFolderRepository =
  new LocalStorageTravelRepository();
