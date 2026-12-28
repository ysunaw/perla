import {
  CustomPlace,
  DatabaseBackendKind,
  TravelProject,
  UserAccount,
} from "@/types/perla";
import { SEED_TRAVEL_PROJECTS } from "@/data/seedProjects";

const API_BASE = (process.env.NEXT_PUBLIC_API_BASE_URL || "").replace(/\/$/, "");
const SUPABASE_URL = (process.env.NEXT_PUBLIC_SUPABASE_URL || "").replace(
  /\/$/,
  ""
);
const SUPABASE_ANON_KEY = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY || "";

export function hasSupabaseConfig(): boolean {
  return Boolean(SUPABASE_URL && SUPABASE_ANON_KEY);
}

// ---------- Browser Salted Account Vault (Static GitHub Pages Fallback) ----------

interface VaultUser {
  id: string;
  email: string;
  displayName: string;
  salt: string;
  passwordHash: string;
  createdAt: string;
}

const VAULT_KEYS = {
  users: "perla:db:v1:users",
  activeUserId: "perla:db:v1:session-user",
  supaToken: "perla:db:v1:supabase-token",
  foldersPrefix: "perla:db:v1:folders:",
  placesPrefix: "perla:db:v1:places:",
} as const;

async function hashVaultPassword(
  password: string,
  salt: string
): Promise<string> {
  const input = `${salt}:${password}`;
  if (typeof window !== "undefined" && window.crypto?.subtle) {
    const encoded = new TextEncoder().encode(input);
    const buf = await window.crypto.subtle.digest("SHA-256", encoded);
    return Array.from(new Uint8Array(buf))
      .map((b) => b.toString(16).padStart(2, "0"))
      .join("");
  }
  // Minimal deterministic fallback if crypto.subtle unavailable
  let h = 2166136261;
  for (let i = 0; i < input.length; i++) {
    h ^= input.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return (h >>> 0).toString(16);
}

function readVaultUsers(): VaultUser[] {
  if (typeof window === "undefined") return [];
  try {
    const raw = window.localStorage.getItem(VAULT_KEYS.users);
    const parsed = raw ? JSON.parse(raw) : [];
    return Array.isArray(parsed) ? (parsed as VaultUser[]) : [];
  } catch {
    return [];
  }
}

function writeVaultUsers(users: VaultUser[]): void {
  if (typeof window === "undefined") return;
  try {
    window.localStorage.setItem(VAULT_KEYS.users, JSON.stringify(users));
  } catch {
    // ignore quota errors
  }
}

function readVaultData(userId: string): {
  projects: TravelProject[];
  customPlaces: CustomPlace[];
} {
  if (typeof window === "undefined") {
    return { projects: [], customPlaces: [] };
  }
  try {
    const rawF = window.localStorage.getItem(
      `${VAULT_KEYS.foldersPrefix}${userId}`
    );
    const rawP = window.localStorage.getItem(
      `${VAULT_KEYS.placesPrefix}${userId}`
    );
    return {
      projects: rawF ? (JSON.parse(rawF) as TravelProject[]) : [],
      customPlaces: rawP ? (JSON.parse(rawP) as CustomPlace[]) : [],
    };
  } catch {
    return { projects: [], customPlaces: [] };
  }
}

function writeVaultData(
  userId: string,
  payload: { projects?: TravelProject[]; customPlaces?: CustomPlace[] }
): void {
  if (typeof window === "undefined") return;
  try {
    if (payload.projects) {
      window.localStorage.setItem(
        `${VAULT_KEYS.foldersPrefix}${userId}`,
        JSON.stringify(payload.projects)
      );
    }
    if (payload.customPlaces) {
      window.localStorage.setItem(
        `${VAULT_KEYS.placesPrefix}${userId}`,
        JSON.stringify(payload.customPlaces)
      );
    }
  } catch {
    // ignore quota errors
  }
}

// ---------- Supabase REST Helpers ----------

function getSupabaseToken(): string | null {
  if (typeof window === "undefined") return null;
  try {
    return window.localStorage.getItem(VAULT_KEYS.supaToken);
  } catch {
    return null;
  }
}

function setSupabaseToken(token: string | null): void {
  if (typeof window === "undefined") return;
  try {
    if (token) window.localStorage.setItem(VAULT_KEYS.supaToken, token);
    else window.localStorage.removeItem(VAULT_KEYS.supaToken);
  } catch {
    // ignore
  }
}

function projectToSupabaseRow(userId: string, p: TravelProject) {
  return {
    id: p.id,
    owner_id: p.ownerId || userId,
    owner_name: p.ownerName || "",
    share_id: p.shareId ?? null,
    collaboration_enabled: Boolean(p.collaborationEnabled),
    collaborators: p.collaborators ?? [],
    version: p.version ?? 1,
    last_edited_by: p.lastEditedBy ?? null,
    name: p.name,
    destination: p.destination,
    places_to_go: p.placesToGo,
    date_mode: p.dateMode || "exact",
    start_date: p.startDate || "",
    end_date: p.endDate || "",
    flexible_days: p.flexibleDays ?? null,
    flexible_window: p.flexibleWindow ?? null,
    hotel: p.hotel ?? null,
    instructions: p.instructions || "",
    accent: p.accent,
    emoji: p.emoji,
    pearls: p.pearls,
    itinerary: p.itinerary ?? null,
    timely_events: p.timelyEvents ?? null,
    recommendations: p.recommendations ?? null,
    canvas: p.canvas ?? null,
    google_map_url: p.googleMapUrl ?? null,
    agent_messages: p.agentMessages ?? [],
    created_at: p.createdAt,
    updated_at: p.updatedAt,
  };
}

function supabaseRowToProject(row: Record<string, unknown>): TravelProject {
  return {
    id: String(row.id),
    ownerId: typeof row.owner_id === "string" ? row.owner_id : undefined,
    ownerName: typeof row.owner_name === "string" ? row.owner_name : undefined,
    shareId: typeof row.share_id === "string" ? row.share_id : undefined,
    collaborationEnabled: Boolean(row.collaboration_enabled),
    collaborators: Array.isArray(row.collaborators)
      ? (row.collaborators as TravelProject["collaborators"])
      : undefined,
    version: typeof row.version === "number" ? row.version : 1,
    lastEditedBy:
      typeof row.last_edited_by === "string" ? row.last_edited_by : undefined,
    name: String(row.name || "Untitled Trip"),
    destination: String(row.destination || ""),
    placesToGo: String(row.places_to_go || ""),
    dateMode: row.date_mode === "flexible" ? "flexible" : "exact",
    startDate: String(row.start_date || ""),
    endDate: String(row.end_date || ""),
    flexibleDays:
      typeof row.flexible_days === "number" ? row.flexible_days : undefined,
    flexibleWindow:
      typeof row.flexible_window === "string" ? row.flexible_window : undefined,
    hotel: (row.hotel as TravelProject["hotel"]) ?? null,
    instructions: String(row.instructions || ""),
    accent: (row.accent as TravelProject["accent"]) || "violet",
    emoji: String(row.emoji || "oyster"),
    pearls: Array.isArray(row.pearls)
      ? (row.pearls as TravelProject["pearls"])
      : [],
    itinerary: (row.itinerary as TravelProject["itinerary"]) ?? null,
    timelyEvents: (row.timely_events as TravelProject["timelyEvents"]) ?? null,
    recommendations:
      (row.recommendations as TravelProject["recommendations"]) ?? null,
    canvas: (row.canvas as TravelProject["canvas"]) ?? null,
    googleMapUrl:
      typeof row.google_map_url === "string" ? row.google_map_url : undefined,
    agentMessages: Array.isArray(row.agent_messages)
      ? (row.agent_messages as TravelProject["agentMessages"])
      : undefined,
    createdAt: String(row.created_at || new Date().toISOString()),
    updatedAt: String(row.updated_at || new Date().toISOString()),
  };
}

// ---------- Public Unified Auth & DB Client ----------

export interface SessionResult {
  user: UserAccount | null;
  backend: DatabaseBackendKind;
}

export async function getCurrentSession(): Promise<SessionResult> {
  // 1. Supabase Cloud Auth (if configured)
  if (hasSupabaseConfig()) {
    const token = getSupabaseToken();
    if (!token) return { user: null, backend: "supabase" };
    try {
      const res = await fetch(`${SUPABASE_URL}/auth/v1/user`, {
        headers: {
          apikey: SUPABASE_ANON_KEY,
          Authorization: `Bearer ${token}`,
        },
      });
      if (!res.ok) {
        setSupabaseToken(null);
        return { user: null, backend: "supabase" };
      }
      const data = (await res.json()) as {
        id: string;
        email?: string;
        user_metadata?: { display_name?: string };
        created_at?: string;
      };
      return {
        user: {
          id: data.id,
          email: data.email || "",
          displayName:
            data.user_metadata?.display_name ||
            (data.email || "Traveler").split("@")[0],
          createdAt: data.created_at || new Date().toISOString(),
        },
        backend: "supabase",
      };
    } catch {
      return { user: null, backend: "supabase" };
    }
  }

  // 2. Local / Vercel Next.js Server Database
  try {
    const res = await fetch(`${API_BASE}/api/auth/me`, {
      credentials: "include",
    });
    const ct = res.headers.get("content-type") || "";
    if (res.ok && ct.includes("application/json")) {
      const data = (await res.json()) as { user: UserAccount | null };
      return { user: data.user || null, backend: "server-db" };
    }
  } catch {
    // Static host fallback below
  }

  // 3. Static Browser Account Vault (GitHub Pages)
  if (typeof window !== "undefined") {
    const activeId = window.localStorage.getItem(VAULT_KEYS.activeUserId);
    if (activeId) {
      const match = readVaultUsers().find((u) => u.id === activeId);
      if (match) {
        return {
          user: {
            id: match.id,
            email: match.email,
            displayName: match.displayName,
            createdAt: match.createdAt,
          },
          backend: "browser-vault",
        };
      }
    }
  }
  return { user: null, backend: "browser-vault" };
}

export async function signUpUser(params: {
  email: string;
  password: string;
  displayName?: string;
  initialProjects?: TravelProject[];
}): Promise<SessionResult> {
  // 1. Supabase Cloud Auth
  if (hasSupabaseConfig()) {
    const res = await fetch(`${SUPABASE_URL}/auth/v1/signup`, {
      method: "POST",
      headers: {
        apikey: SUPABASE_ANON_KEY,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        email: params.email.trim().toLowerCase(),
        password: params.password,
        data: {
          display_name:
            params.displayName?.trim() || params.email.split("@")[0],
        },
      }),
    });
    const data = await res.json();
    if (!res.ok) {
      throw new Error(data.msg || data.error_description || "Sign up failed.");
    }
    const token = data.access_token as string | undefined;
    if (token) setSupabaseToken(token);
    const u = data.user || data;
    const account: UserAccount = {
      id: u.id,
      email: u.email || params.email.trim().toLowerCase(),
      displayName:
        params.displayName?.trim() ||
        (u.email || params.email).split("@")[0],
      createdAt: u.created_at || new Date().toISOString(),
    };
    if (token && params.initialProjects?.length) {
      await saveAccountData(account, "supabase", {
        projects: params.initialProjects,
        customPlaces: [],
      });
    }
    return { user: account, backend: "supabase" };
  }

  // 2. Local / Vercel Server Database
  try {
    const res = await fetch(`${API_BASE}/api/auth/signup`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      credentials: "include",
      body: JSON.stringify(params),
    });
    const ct = res.headers.get("content-type") || "";
    if (ct.includes("application/json")) {
      const data = await res.json();
      if (!res.ok) {
        if (res.status !== 404 && res.status !== 405) {
          throw new Error(data.error || "Could not create account.");
        }
      } else {
        return { user: data.user as UserAccount, backend: "server-db" };
      }
    }
  } catch (err) {
    if (!(err instanceof TypeError)) throw err;
  }

  // 3. Static Browser Account Vault
  const normalizedEmail = params.email.trim().toLowerCase();
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(normalizedEmail)) {
    throw new Error("Please enter a valid email address.");
  }
  if (params.password.length < 6) {
    throw new Error("Password must be at least 6 characters long.");
  }
  const users = readVaultUsers();
  if (users.some((u) => u.email === normalizedEmail)) {
    throw new Error(
      "An account with this email already exists. Try signing in instead."
    );
  }
  const salt = Math.random().toString(36).slice(2) + Date.now().toString(36);
  const passwordHash = await hashVaultPassword(params.password, salt);
  const now = new Date().toISOString();
  const created: VaultUser = {
    id: `vault_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 6)}`,
    email: normalizedEmail,
    displayName: params.displayName?.trim() || normalizedEmail.split("@")[0],
    salt,
    passwordHash,
    createdAt: now,
  };
  writeVaultUsers([...users, created]);
  writeVaultData(created.id, {
    projects:
      params.initialProjects && params.initialProjects.length > 0
        ? params.initialProjects
        : SEED_TRAVEL_PROJECTS.map((p) => ({ ...p })),
    customPlaces: [],
  });
  window.localStorage.setItem(VAULT_KEYS.activeUserId, created.id);

  return {
    user: {
      id: created.id,
      email: created.email,
      displayName: created.displayName,
      createdAt: created.createdAt,
    },
    backend: "browser-vault",
  };
}

export async function signInUser(params: {
  email: string;
  password: string;
}): Promise<SessionResult> {
  // 1. Supabase Cloud Auth
  if (hasSupabaseConfig()) {
    const res = await fetch(
      `${SUPABASE_URL}/auth/v1/token?grant_type=password`,
      {
        method: "POST",
        headers: {
          apikey: SUPABASE_ANON_KEY,
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          email: params.email.trim().toLowerCase(),
          password: params.password,
        }),
      }
    );
    const data = await res.json();
    if (!res.ok) {
      throw new Error(
        data.error_description || data.msg || "Invalid email or password."
      );
    }
    if (data.access_token) setSupabaseToken(data.access_token);
    const u = data.user;
    return {
      user: {
        id: u.id,
        email: u.email,
        displayName:
          u.user_metadata?.display_name || (u.email || "Traveler").split("@")[0],
        createdAt: u.created_at || new Date().toISOString(),
      },
      backend: "supabase",
    };
  }

  // 2. Local / Vercel Server Database
  try {
    const res = await fetch(`${API_BASE}/api/auth/login`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      credentials: "include",
      body: JSON.stringify(params),
    });
    const ct = res.headers.get("content-type") || "";
    if (ct.includes("application/json")) {
      const data = await res.json();
      if (!res.ok) {
        if (res.status !== 404 && res.status !== 405) {
          throw new Error(data.error || "Invalid email or password.");
        }
      } else {
        return { user: data.user as UserAccount, backend: "server-db" };
      }
    }
  } catch (err) {
    if (!(err instanceof TypeError)) throw err;
  }

  // 3. Static Browser Account Vault
  const normalizedEmail = params.email.trim().toLowerCase();
  const match = readVaultUsers().find((u) => u.email === normalizedEmail);
  if (!match) {
    throw new Error("Invalid email or password.");
  }
  const hashed = await hashVaultPassword(params.password, match.salt);
  if (hashed !== match.passwordHash) {
    throw new Error("Invalid email or password.");
  }
  window.localStorage.setItem(VAULT_KEYS.activeUserId, match.id);
  return {
    user: {
      id: match.id,
      email: match.email,
      displayName: match.displayName,
      createdAt: match.createdAt,
    },
    backend: "browser-vault",
  };
}

export async function signOutUser(backend: DatabaseBackendKind): Promise<void> {
  if (backend === "supabase") {
    const token = getSupabaseToken();
    setSupabaseToken(null);
    if (token && hasSupabaseConfig()) {
      fetch(`${SUPABASE_URL}/auth/v1/logout`, {
        method: "POST",
        headers: {
          apikey: SUPABASE_ANON_KEY,
          Authorization: `Bearer ${token}`,
        },
      }).catch(() => {});
    }
    return;
  }

  if (backend === "server-db") {
    await fetch(`${API_BASE}/api/auth/logout`, {
      method: "POST",
      credentials: "include",
    }).catch(() => {});
    return;
  }

  if (typeof window !== "undefined") {
    window.localStorage.removeItem(VAULT_KEYS.activeUserId);
  }
}

export async function loadAccountData(
  user: UserAccount,
  backend: DatabaseBackendKind
): Promise<{ projects: TravelProject[]; customPlaces: CustomPlace[] }> {
  if (backend === "supabase" && hasSupabaseConfig()) {
    const token = getSupabaseToken();
    if (!token) return { projects: [], customPlaces: [] };
    const headers = {
      apikey: SUPABASE_ANON_KEY,
      Authorization: `Bearer ${token}`,
    };
    const [projRes, placeRes] = await Promise.all([
      fetch(
        `${SUPABASE_URL}/rest/v1/travel_projects?owner_id=eq.${encodeURIComponent(
          user.id
        )}&order=updated_at.desc`,
        { headers }
      ),
      fetch(
        `${SUPABASE_URL}/rest/v1/custom_places?owner_id=eq.${encodeURIComponent(
          user.id
        )}&order=updated_at.desc`,
        { headers }
      ),
    ]);
    const projRows = projRes.ok
      ? ((await projRes.json()) as Record<string, unknown>[])
      : [];
    const placeRows = placeRes.ok
      ? ((await placeRes.json()) as Record<string, unknown>[])
      : [];

    return {
      projects: projRows.map(supabaseRowToProject),
      customPlaces: placeRows.map((r) => ({
        id: String(r.id),
        name: String(r.name || ""),
        city: String(r.city || ""),
        neighborhood: String(r.neighborhood || ""),
        category: String(r.category || "Hidden Gem"),
        lat: Number(r.lat || 0),
        lng: Number(r.lng || 0),
        estimatedDurationMins: Number(r.estimated_duration_mins || 60),
        notes: String(r.notes || ""),
        sourceUrl: typeof r.source_url === "string" ? r.source_url : undefined,
        vibeTags: Array.isArray(r.vibe_tags) ? (r.vibe_tags as string[]) : [],
        createdAt: String(r.created_at || new Date().toISOString()),
        updatedAt: String(r.updated_at || new Date().toISOString()),
      })),
    };
  }

  if (backend === "server-db") {
    const res = await fetch(`${API_BASE}/api/user/data`, {
      credentials: "include",
    });
    if (res.ok) {
      const data = (await res.json()) as {
        projects: TravelProject[];
        customPlaces: CustomPlace[];
      };
      return {
        projects: Array.isArray(data.projects) ? data.projects : [],
        customPlaces: Array.isArray(data.customPlaces) ? data.customPlaces : [],
      };
    }
  }

  return readVaultData(user.id);
}

export async function saveAccountData(
  user: UserAccount,
  backend: DatabaseBackendKind,
  payload: { projects?: TravelProject[]; customPlaces?: CustomPlace[] }
): Promise<void> {
  if (backend === "supabase" && hasSupabaseConfig()) {
    const token = getSupabaseToken();
    if (!token) return;
    const headers = {
      apikey: SUPABASE_ANON_KEY,
      Authorization: `Bearer ${token}`,
      "Content-Type": "application/json",
      Prefer: "resolution=merge-duplicates",
    };

    if (payload.projects) {
      const ownedProjects = payload.projects.filter(
        (p) => !p.ownerId || p.ownerId === user.id
      );

      // 1. Upsert current rows first so data is never lost if a request fails
      if (ownedProjects.length > 0) {
        const upsertRes = await fetch(`${SUPABASE_URL}/rest/v1/travel_projects`, {
          method: "POST",
          headers,
          body: JSON.stringify(
            ownedProjects.map((p) => projectToSupabaseRow(user.id, p))
          ),
        });
        if (!upsertRes.ok) {
          throw new Error("Could not sync travel folders to Supabase.");
        }
      }

      // 2. Selectively delete only rows that were removed by the user
      const keepIds = new Set(ownedProjects.map((p) => p.id));
      const existingRes = await fetch(
        `${SUPABASE_URL}/rest/v1/travel_projects?owner_id=eq.${encodeURIComponent(
          user.id
        )}&select=id`,
        { headers }
      );
      if (existingRes.ok) {
        const existingRows = (await existingRes.json()) as Array<{ id: string }>;
        const staleIds = existingRows
          .map((r) => r.id)
          .filter((id) => !keepIds.has(id));
        for (const staleId of staleIds) {
          await fetch(
            `${SUPABASE_URL}/rest/v1/travel_projects?owner_id=eq.${encodeURIComponent(
              user.id
            )}&id=eq.${encodeURIComponent(staleId)}`,
            { method: "DELETE", headers }
          );
        }
      }
    }

    if (payload.customPlaces) {
      if (payload.customPlaces.length > 0) {
        const upsertRes = await fetch(`${SUPABASE_URL}/rest/v1/custom_places`, {
          method: "POST",
          headers,
          body: JSON.stringify(
            payload.customPlaces.map((c) => ({
              id: c.id,
              owner_id: user.id,
              name: c.name,
              city: c.city,
              neighborhood: c.neighborhood,
              category: c.category,
              lat: c.lat,
              lng: c.lng,
              estimated_duration_mins: c.estimatedDurationMins,
              notes: c.notes,
              source_url: c.sourceUrl ?? null,
              vibe_tags: c.vibeTags,
              created_at: c.createdAt,
              updated_at: c.updatedAt,
            }))
          ),
        });
        if (!upsertRes.ok) {
          throw new Error("Could not sync custom places to Supabase.");
        }
      }

      const keepIds = new Set(payload.customPlaces.map((c) => c.id));
      const existingRes = await fetch(
        `${SUPABASE_URL}/rest/v1/custom_places?owner_id=eq.${encodeURIComponent(
          user.id
        )}&select=id`,
        { headers }
      );
      if (existingRes.ok) {
        const existingRows = (await existingRes.json()) as Array<{ id: string }>;
        const staleIds = existingRows
          .map((r) => r.id)
          .filter((id) => !keepIds.has(id));
        for (const staleId of staleIds) {
          await fetch(
            `${SUPABASE_URL}/rest/v1/custom_places?owner_id=eq.${encodeURIComponent(
              user.id
            )}&id=eq.${encodeURIComponent(staleId)}`,
            { method: "DELETE", headers }
          );
        }
      }
    }
    return;
  }

  if (backend === "server-db") {
    const res = await fetch(`${API_BASE}/api/user/data`, {
      method: "PUT",
      headers: { "Content-Type": "application/json" },
      credentials: "include",
      body: JSON.stringify(payload),
    });
    if (!res.ok) {
      throw new Error("Could not save changes to server database.");
    }
    return;
  }

  writeVaultData(user.id, payload);
}

export async function updateAccountProfile(
  user: UserAccount,
  backend: DatabaseBackendKind,
  patch: {
    displayName?: string;
    currentPassword?: string;
    newPassword?: string;
  }
): Promise<UserAccount> {
  const nextName = patch.displayName?.trim();

  if (backend === "supabase" && hasSupabaseConfig()) {
    const token = getSupabaseToken();
    if (!token) throw new Error("Session expired. Please sign in again.");
    const body: Record<string, unknown> = {};
    if (nextName) body.data = { display_name: nextName };
    if (patch.newPassword) body.password = patch.newPassword;
    const res = await fetch(`${SUPABASE_URL}/auth/v1/user`, {
      method: "PUT",
      headers: {
        apikey: SUPABASE_ANON_KEY,
        Authorization: `Bearer ${token}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify(body),
    });
    const data = await res.json();
    if (!res.ok) {
      throw new Error(data.msg || data.error_description || "Could not update profile.");
    }
    return {
      ...user,
      displayName: nextName || user.displayName,
    };
  }

  if (backend === "server-db") {
    const res = await fetch(`${API_BASE}/api/auth/me`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      credentials: "include",
      body: JSON.stringify(patch),
    });
    const data = await res.json();
    if (!res.ok) {
      throw new Error(data.error || "Could not update profile.");
    }
    return data.user as UserAccount;
  }

  // Browser vault fallback
  const users = readVaultUsers();
  const idx = users.findIndex((u) => u.id === user.id);
  if (idx < 0) throw new Error("Account not found.");
  const record = { ...users[idx] };
  if (nextName) record.displayName = nextName;
  if (patch.newPassword) {
    if (!patch.currentPassword) {
      throw new Error("Please enter your current password.");
    }
    const oldHash = await hashVaultPassword(patch.currentPassword, record.salt);
    if (oldHash !== record.passwordHash) {
      throw new Error("Current password is incorrect.");
    }
    const newSalt =
      Math.random().toString(36).slice(2) + Date.now().toString(36);
    record.salt = newSalt;
    record.passwordHash = await hashVaultPassword(patch.newPassword, newSalt);
  }
  users[idx] = record;
  writeVaultUsers(users);
  return {
    ...user,
    displayName: record.displayName,
  };
}

