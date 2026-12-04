"use client";

import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useState,
} from "react";
import {
  CustomPlace,
  DatabaseBackendKind,
  TravelProject,
  UserAccount,
} from "@/types/perla";
import {
  getCurrentSession,
  loadAccountData,
  saveAccountData,
  signInUser,
  signOutUser,
  signUpUser,
} from "@/lib/authClient";
import { travelRepository } from "@/lib/storage";

interface AuthContextValue {
  user: UserAccount | null;
  backend: DatabaseBackendKind;
  loading: boolean;
  syncing: boolean;
  lastSyncedAt: string | null;
  accountProjects: TravelProject[] | null;
  customPlaces: CustomPlace[];
  signUp: (params: {
    email: string;
    password: string;
    displayName?: string;
  }) => Promise<void>;
  signIn: (params: { email: string; password: string }) => Promise<void>;
  signOut: () => Promise<void>;
  syncAccountProjects: (nextProjects: TravelProject[]) => void;
  addCustomPlace: (
    place: Omit<CustomPlace, "id" | "createdAt" | "updatedAt">
  ) => CustomPlace;
  deleteCustomPlace: (placeId: string) => void;
}

const AuthContext = createContext<AuthContextValue | null>(null);

const GUEST_CUSTOM_PLACES_KEY = "perla:v2:guest-custom-places";

function loadGuestCustomPlaces(): CustomPlace[] {
  if (typeof window === "undefined") return [];
  try {
    const raw = window.localStorage.getItem(GUEST_CUSTOM_PLACES_KEY);
    const parsed = raw ? JSON.parse(raw) : [];
    return Array.isArray(parsed) ? (parsed as CustomPlace[]) : [];
  } catch {
    return [];
  }
}

function saveGuestCustomPlaces(places: CustomPlace[]): void {
  if (typeof window === "undefined") return;
  try {
    window.localStorage.setItem(GUEST_CUSTOM_PLACES_KEY, JSON.stringify(places));
  } catch {
    // ignore
  }
}

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [user, setUser] = useState<UserAccount | null>(null);
  const [backend, setBackend] = useState<DatabaseBackendKind>("server-db");
  const [loading, setLoading] = useState(true);
  const [syncing, setSyncing] = useState(false);
  const [lastSyncedAt, setLastSyncedAt] = useState<string | null>(null);
  const [accountProjects, setAccountProjects] = useState<TravelProject[] | null>(
    null
  );
  const [customPlaces, setCustomPlaces] = useState<CustomPlace[]>([]);

  // Restore existing session on mount
  useEffect(() => {
    let active = true;
    (async () => {
      try {
        const session = await getCurrentSession();
        if (!active) return;
        setBackend(session.backend);
        if (session.user) {
          setUser(session.user);
          const data = await loadAccountData(session.user, session.backend);
          if (!active) return;
          setAccountProjects(data.projects);
          setCustomPlaces(data.customPlaces);
          setLastSyncedAt(new Date().toISOString());
        } else {
          setCustomPlaces(loadGuestCustomPlaces());
        }
      } finally {
        if (active) setLoading(false);
      }
    })();
    return () => {
      active = false;
    };
  }, []);

  const signUp = useCallback(
    async (params: { email: string; password: string; displayName?: string }) => {
      // Carry over any trips the user created as a guest into their new account
      const currentGuestProjects = travelRepository.loadProjects();
      const session = await signUpUser({
        ...params,
        initialProjects: currentGuestProjects,
      });
      setBackend(session.backend);
      setUser(session.user);
      if (session.user) {
        const data = await loadAccountData(session.user, session.backend);
        setAccountProjects(data.projects);
        setCustomPlaces(data.customPlaces);
        setLastSyncedAt(new Date().toISOString());
      }
    },
    []
  );

  const signIn = useCallback(
    async (params: { email: string; password: string }) => {
      const session = await signInUser(params);
      setBackend(session.backend);
      setUser(session.user);
      if (session.user) {
        const data = await loadAccountData(session.user, session.backend);
        setAccountProjects(data.projects);
        setCustomPlaces(data.customPlaces);
        setLastSyncedAt(new Date().toISOString());
      }
    },
    []
  );

  const signOut = useCallback(async () => {
    await signOutUser(backend);
    setUser(null);
    setAccountProjects(null);
    setCustomPlaces(loadGuestCustomPlaces());
    setLastSyncedAt(null);
  }, [backend]);

  const syncAccountProjects = useCallback(
    (nextProjects: TravelProject[]) => {
      if (!user) return;
      setAccountProjects(nextProjects);
      setSyncing(true);
      saveAccountData(user, backend, { projects: nextProjects })
        .then(() => setLastSyncedAt(new Date().toISOString()))
        .catch(() => {
          // Keep optimistic UI state on transient error
        })
        .finally(() => setSyncing(false));
    },
    [user, backend]
  );

  const addCustomPlace = useCallback(
    (
      input: Omit<CustomPlace, "id" | "createdAt" | "updatedAt">
    ): CustomPlace => {
      const now = new Date().toISOString();
      const created: CustomPlace = {
        ...input,
        id: `place-${Date.now().toString(36)}-${Math.random()
          .toString(36)
          .slice(2, 6)}`,
        createdAt: now,
        updatedAt: now,
      };
      setCustomPlaces((prev) => {
        const next = [created, ...prev];
        if (user) {
          setSyncing(true);
          saveAccountData(user, backend, { customPlaces: next })
            .then(() => setLastSyncedAt(new Date().toISOString()))
            .catch(() => {})
            .finally(() => setSyncing(false));
        } else {
          saveGuestCustomPlaces(next);
        }
        return next;
      });
      return created;
    },
    [user, backend]
  );

  const deleteCustomPlace = useCallback(
    (placeId: string) => {
      setCustomPlaces((prev) => {
        const next = prev.filter((p) => p.id !== placeId);
        if (user) {
          setSyncing(true);
          saveAccountData(user, backend, { customPlaces: next })
            .then(() => setLastSyncedAt(new Date().toISOString()))
            .catch(() => {})
            .finally(() => setSyncing(false));
        } else {
          saveGuestCustomPlaces(next);
        }
        return next;
      });
    },
    [user, backend]
  );

  return (
    <AuthContext.Provider
      value={{
        user,
        backend,
        loading,
        syncing,
        lastSyncedAt,
        accountProjects,
        customPlaces,
        signUp,
        signIn,
        signOut,
        syncAccountProjects,
        addCustomPlace,
        deleteCustomPlace,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth(): AuthContextValue {
  const ctx = useContext(AuthContext);
  if (!ctx) {
    throw new Error("useAuth must be used inside <AuthProvider>");
  }
  return ctx;
}
