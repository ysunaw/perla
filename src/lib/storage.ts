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
        return parsed as TravelProject[];
      }
    } catch {
      // Fallback to seed on corrupted JSON
    }

    this.saveProjects(SEED_TRAVEL_PROJECTS);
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
