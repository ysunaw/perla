"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import {
  AgentChatMessage,
  generateShareId,
  HiddenPearl,
  HotelStay,
  ItineraryPlan,
  Pearl,
  ProjectAccent,
  ProjectBrief,
  ProjectCanvas,
  RecommendationBundle,
  TimelyEvent,
  TimelyEventsBundle,
  TravelProject,
} from "@/types/perla";
import { SEED_TRAVEL_PROJECTS } from "@/data/seedProjects";
import { travelRepository } from "@/lib/storage";
import { useAuth } from "@/hooks/useAuth";
import { pushCollaborativeUpdate } from "@/lib/collabClient";

export interface CreateProjectInput extends ProjectBrief {
  accent: ProjectAccent;
  emoji: string;
  initialPearls?: Omit<Pearl, "id" | "createdAt">[];
}

function slugify(input: string): string {
  const base = input
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 32);
  const suffix = Math.random().toString(36).slice(2, 6);
  return `${base || "trip"}-${suffix}`;
}

export function useTravelProjects() {
  const { user, loading: authLoading, accountProjects, syncAccountProjects } =
    useAuth();
  const [projects, setProjects] = useState<TravelProject[]>(SEED_TRAVEL_PROJECTS);
  const [hydrated, setHydrated] = useState(false);

  useEffect(() => {
    if (authLoading) return;
    if (user && accountProjects !== null) {
      setProjects(accountProjects);
      setHydrated(true);
    } else if (!user) {
      setProjects(travelRepository.loadProjects());
      setHydrated(true);
    }
  }, [authLoading, user, accountProjects]);

  const collabTimersRef = useRef<Map<string, number>>(new Map());

  useEffect(() => {
    const timers = collabTimersRef.current;
    return () => {
      timers.forEach((timerId) => window.clearTimeout(timerId));
      timers.clear();
    };
  }, []);

  const persist = useCallback(
    (
      updater: (prev: TravelProject[]) => TravelProject[],
      options?: {
        skipCollabPush?: boolean;
        changedProjectId?: string;
        editorLabel?: string;
      }
    ) => {
      setProjects((prev) => {
        const next = updater(prev);
        if (user) {
          queueMicrotask(() => syncAccountProjects(next));
        } else {
          travelRepository.saveProjects(next);
        }

        // If the edited folder has collaboration enabled, debounce live edits to /api/shared
        if (!options?.skipCollabPush && options?.changedProjectId) {
          const edited = next.find((p) => p.id === options.changedProjectId);
          if (edited?.collaborationEnabled && edited.shareId) {
            const shareCode = edited.shareId;
            const editorLabel =
              options.editorLabel || user?.displayName || "Collaborator";
            const existingTimer = collabTimersRef.current.get(shareCode);
            if (existingTimer) window.clearTimeout(existingTimer);
            const timerId = window.setTimeout(() => {
              collabTimersRef.current.delete(shareCode);
              pushCollaborativeUpdate({
                code: shareCode,
                project: edited,
                editorLabel,
              }).catch(() => {});
            }, 400);
            collabTimersRef.current.set(shareCode, timerId);
          }
        }
        return next;
      });
    },
    [user, syncAccountProjects]
  );

  const createProject = useCallback(
    (input: CreateProjectInput): TravelProject => {
      const now = new Date().toISOString();
      const seededPearls: Pearl[] = (input.initialPearls || []).map(
        (p, idx) => ({
          ...p,
          id: `pearl-${Date.now()}-${idx}-${Math.random()
            .toString(36)
            .slice(2, 6)}`,
          createdAt: now,
        })
      );
      const created: TravelProject = {
        id: slugify(input.name),
        shareId: generateShareId(),
        collaborationEnabled: false,
        ownerId: user?.id,
        ownerName: user?.displayName,
        version: 1,
        name: input.name.trim() || "Untitled Travel Plan",
        destination: input.destination.trim() || "Anywhere",
        placesToGo: input.placesToGo.trim(),
        dateMode: input.dateMode || "exact",
        startDate: input.startDate,
        endDate: input.endDate,
        flexibleDays: input.flexibleDays || 4,
        flexibleWindow: input.flexibleWindow || "Anytime",
        hotel: input.hotel || null,
        instructions: input.instructions.trim(),
        accent: input.accent,
        emoji: input.emoji || "oyster",
        pearls: seededPearls,
        itinerary: null,
        timelyEvents: null,
        recommendations: null,
        createdAt: now,
        updatedAt: now,
      };
      persist((prev) => [created, ...prev]);
      return created;
    },
    [persist, user?.id, user?.displayName]
  );

  const updateProjectBrief = useCallback(
    (
      projectId: string,
      patch: Partial<ProjectBrief & { accent: ProjectAccent; emoji: string }>
    ) => {
      persist(
        (prev) =>
          prev.map((proj) =>
            proj.id === projectId
              ? {
                  ...proj,
                  ...patch,
                  updatedAt: new Date().toISOString(),
                }
              : proj
          ),
        { changedProjectId: projectId }
      );
    },
    [persist]
  );

  const deleteProject = useCallback(
    (projectId: string) => {
      persist((prev) => prev.filter((p) => p.id !== projectId));
    },
    [persist]
  );

  const addPearlToProject = useCallback(
    (
      projectId: string,
      pearl: Omit<Pearl, "id" | "createdAt">,
      editorLabel?: string
    ): Pearl => {
      const newPearl: Pearl = {
        ...pearl,
        id: `pearl-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
        createdAt: new Date().toISOString(),
      };
      persist(
        (prev) =>
          prev.map((proj) =>
            proj.id === projectId
              ? {
                  ...proj,
                  pearls: [newPearl, ...proj.pearls],
                  updatedAt: new Date().toISOString(),
                }
              : proj
          ),
        { changedProjectId: projectId, editorLabel }
      );
      return newPearl;
    },
    [persist]
  );

  const updatePearlInProject = useCallback(
    (
      projectId: string,
      pearlId: string,
      patch: Partial<Omit<Pearl, "id" | "createdAt">>
    ) => {
      persist(
        (prev) =>
          prev.map((proj) =>
            proj.id === projectId
              ? {
                  ...proj,
                  pearls: proj.pearls.map((p) =>
                    p.id === pearlId ? { ...p, ...patch } : p
                  ),
                  updatedAt: new Date().toISOString(),
                }
              : proj
          ),
        { changedProjectId: projectId }
      );
    },
    [persist]
  );

  const deletePearlFromProject = useCallback(
    (projectId: string, pearlId: string) => {
      persist(
        (prev) =>
          prev.map((proj) =>
            proj.id === projectId
              ? {
                  ...proj,
                  pearls: proj.pearls.filter((p) => p.id !== pearlId),
                  updatedAt: new Date().toISOString(),
                }
              : proj
          ),
        { changedProjectId: projectId }
      );
    },
    [persist]
  );

  const resetProjectPearls = useCallback(
    (projectId: string) => {
      const seedMatch = SEED_TRAVEL_PROJECTS.find((p) => p.id === projectId);
      persist(
        (prev) =>
          prev.map((proj) =>
            proj.id === projectId
              ? {
                  ...proj,
                  pearls: seedMatch ? seedMatch.pearls : [],
                  itinerary: null,
                  timelyEvents: null,
                  recommendations: null,
                  updatedAt: new Date().toISOString(),
                }
              : proj
          ),
        { changedProjectId: projectId }
      );
    },
    [persist]
  );

  const setProjectItinerary = useCallback(
    (projectId: string, plan: ItineraryPlan | null) => {
      persist(
        (prev) =>
          prev.map((proj) =>
            proj.id === projectId
              ? { ...proj, itinerary: plan, updatedAt: new Date().toISOString() }
              : proj
          ),
        { changedProjectId: projectId }
      );
    },
    [persist]
  );

  const setProjectTimelyEvents = useCallback(
    (projectId: string, bundle: TimelyEventsBundle | null) => {
      persist(
        (prev) =>
          prev.map((proj) =>
            proj.id === projectId
              ? {
                  ...proj,
                  timelyEvents: bundle,
                  updatedAt: new Date().toISOString(),
                }
              : proj
          ),
        { changedProjectId: projectId }
      );
    },
    [persist]
  );

  const saveTimelyEventToProject = useCallback(
    (projectId: string, event: TimelyEvent): Pearl => {
      const newPearl: Pearl = {
        id: `pearl-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
        name: `${event.title} @ ${event.venue}`,
        lat: event.lat,
        lng: event.lng,
        category: "Culture & Art",
        neighborhood: event.neighborhood,
        estimatedDurationMins: 90,
        vibeTags: [event.category, "Timely Event"],
        summary: `${event.summary} (${event.dateWindow})`,
        sourceNote: `Timely event — ${event.whyTimely}`,
        createdAt: new Date().toISOString(),
      };

      persist(
        (prev) =>
          prev.map((proj) =>
            proj.id === projectId
              ? {
                  ...proj,
                  pearls: [newPearl, ...proj.pearls],
                  updatedAt: new Date().toISOString(),
                }
              : proj
          ),
        { changedProjectId: projectId }
      );

      return newPearl;
    },
    [persist]
  );

  const setProjectRecommendations = useCallback(
    (projectId: string, bundle: RecommendationBundle | null) => {
      persist(
        (prev) =>
          prev.map((proj) =>
            proj.id === projectId
              ? {
                  ...proj,
                  recommendations: bundle,
                  updatedAt: new Date().toISOString(),
                }
              : proj
          ),
        { changedProjectId: projectId }
      );
    },
    [persist]
  );

  const saveHiddenPearlToProject = useCallback(
    (projectId: string, hidden: HiddenPearl): Pearl => {
      const newPearl: Pearl = {
        id: `pearl-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
        name: hidden.name,
        lat: hidden.lat,
        lng: hidden.lng,
        category: hidden.category,
        neighborhood: hidden.neighborhood,
        estimatedDurationMins: hidden.estimatedDurationMins,
        vibeTags: hidden.vibeTags,
        summary: hidden.summary,
        websiteUrl: hidden.websiteUrl,
        sourceNote: `Discovered along the way — ${hidden.whyYouWillLoveIt}`,
        createdAt: new Date().toISOString(),
      };

      persist(
        (prev) =>
          prev.map((proj) => {
            if (proj.id !== projectId) return proj;
            const nextRecs = proj.recommendations
              ? {
                  ...proj.recommendations,
                  hiddenPearls: proj.recommendations.hiddenPearls.filter(
                    (h) => h.id !== hidden.id
                  ),
                }
              : null;
            return {
              ...proj,
              pearls: [newPearl, ...proj.pearls],
              recommendations: nextRecs,
              updatedAt: new Date().toISOString(),
            };
          }),
        { changedProjectId: projectId }
      );

      return newPearl;
    },
    [persist]
  );

  const setProjectHotel = useCallback(
    (projectId: string, hotel: HotelStay | null, editorLabel?: string) => {
      persist(
        (prev) =>
          prev.map((proj) =>
            proj.id === projectId
              ? { ...proj, hotel, updatedAt: new Date().toISOString() }
              : proj
          ),
        { changedProjectId: projectId, editorLabel }
      );
    },
    [persist]
  );

  const updateProjectCanvas = useCallback(
    (projectId: string, canvas: ProjectCanvas) => {
      persist(
        (prev) =>
          prev.map((proj) =>
            proj.id === projectId
              ? { ...proj, canvas, updatedAt: new Date().toISOString() }
              : proj
          ),
        { changedProjectId: projectId }
      );
    },
    [persist]
  );

  const updateProjectAgentMessages = useCallback(
    (projectId: string, messages: AgentChatMessage[]) => {
      const capped = messages.slice(-30);
      persist(
        (prev) =>
          prev.map((proj) =>
            proj.id === projectId
              ? {
                  ...proj,
                  agentMessages: capped,
                  updatedAt: new Date().toISOString(),
                }
              : proj
          ),
        { changedProjectId: projectId, editorLabel: "perla assistant" }
      );
    },
    [persist]
  );

  const resetAllProjects = useCallback(() => {
    const fresh = SEED_TRAVEL_PROJECTS.map((p) => ({ ...p }));
    if (user) {
      syncAccountProjects(fresh);
      setProjects(fresh);
    } else {
      const saved = travelRepository.resetProjectsToSeed();
      setProjects(saved);
    }
  }, [user, syncAccountProjects]);

  const importProjects = useCallback(
    (incoming: TravelProject[]) => {
      persist((prev) => {
        const existingIds = new Set(prev.map((p) => p.id));
        const merged = [...prev];
        for (const item of incoming) {
          if (existingIds.has(item.id)) {
            const idx = merged.findIndex((p) => p.id === item.id);
            if (idx >= 0) merged[idx] = item;
          } else {
            merged.unshift(item);
          }
        }
        return merged;
      });
    },
    [persist]
  );

  const upsertProject = useCallback(
    (incoming: TravelProject, skipCollabPush = true) => {
      persist(
        (prev) => {
          const idx = prev.findIndex(
            (p) =>
              p.id === incoming.id ||
              (incoming.shareId && p.shareId === incoming.shareId)
          );
          if (idx >= 0) {
            const copy = [...prev];
            copy[idx] = incoming;
            return copy;
          }
          return [incoming, ...prev];
        },
        { skipCollabPush }
      );
    },
    [persist]
  );

  return {
    projects,
    hydrated,
    createProject,
    updateProjectBrief,
    deleteProject,
    addPearlToProject,
    updatePearlInProject,
    deletePearlFromProject,
    resetProjectPearls,
    setProjectItinerary,
    setProjectTimelyEvents,
    saveTimelyEventToProject,
    setProjectRecommendations,
    saveHiddenPearlToProject,
    setProjectHotel,
    updateProjectCanvas,
    updateProjectAgentMessages,
    resetAllProjects,
    importProjects,
    upsertProject,
  };
}
