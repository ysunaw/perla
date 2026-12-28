import {
  generateShareId,
  ProjectCollaborator,
  TravelProject,
  UserAccount,
} from "@/types/perla";

const API_BASE = (process.env.NEXT_PUBLIC_API_BASE_URL || "").replace(/\/$/, "");
const LOCAL_SHARED_KEY = "perla:db:v1:shared-folders";

function normalizeCode(code: string): string {
  return code.trim().toUpperCase();
}

function readLocalSharedMap(): Record<string, TravelProject> {
  if (typeof window === "undefined") return {};
  try {
    const raw = window.localStorage.getItem(LOCAL_SHARED_KEY);
    const parsed = raw ? JSON.parse(raw) : {};
    return parsed && typeof parsed === "object"
      ? (parsed as Record<string, TravelProject>)
      : {};
  } catch {
    return {};
  }
}

function writeLocalSharedMap(map: Record<string, TravelProject>): void {
  if (typeof window === "undefined") return;
  try {
    window.localStorage.setItem(LOCAL_SHARED_KEY, JSON.stringify(map));
  } catch {
    // ignore storage errors
  }
}

/**
 * Publishes a folder with a unique shareId and enables/disables multi-user collaboration.
 */
export async function publishCollaborativeFolder(params: {
  project: TravelProject;
  collaborationEnabled: boolean;
  actor?: UserAccount | null;
}): Promise<TravelProject> {
  try {
    const res = await fetch(`${API_BASE}/api/shared`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      credentials: "include",
      body: JSON.stringify({
        action: "publish",
        project: params.project,
        collaborationEnabled: params.collaborationEnabled,
      }),
    });
    const ct = res.headers.get("content-type") || "";
    if (res.ok && ct.includes("application/json")) {
      const data = (await res.json()) as { project: TravelProject };
      return data.project;
    }
  } catch {
    // Static host fallback below
  }

  // Static fallback: store shared folder in browser shared vault
  const map = readLocalSharedMap();
  const shareId = normalizeCode(params.project.shareId || generateShareId());
  const now = new Date().toISOString();
  const existing = map[shareId];
  const ownerId =
    existing?.ownerId || params.project.ownerId || params.actor?.id || "owner";
  const ownerName =
    existing?.ownerName ||
    params.project.ownerName ||
    params.actor?.displayName ||
    "Trip Owner";
  const existingCollabs: ProjectCollaborator[] =
    existing?.collaborators || params.project.collaborators || [];
  const collaborators: ProjectCollaborator[] = existingCollabs.some(
    (c) => c.userId === ownerId
  )
    ? existingCollabs
    : [
        {
          userId: ownerId,
          displayName: ownerName,
          email: params.actor?.email,
          role: "owner",
          joinedAt: now,
        },
        ...existingCollabs,
      ];

  const saved: TravelProject = {
    ...params.project,
    shareId,
    collaborationEnabled: params.collaborationEnabled,
    ownerId,
    ownerName,
    collaborators,
    version: (existing?.version || params.project.version || 0) + 1,
    lastEditedBy: params.actor?.displayName || ownerName,
    updatedAt: now,
  };
  map[shareId] = saved;
  writeLocalSharedMap(map);
  return saved;
}

/**
 * Joins an existing collaborative folder by its unique Trip ID (e.g. PERLA-7K4M-9X2A).
 */
export async function joinCollaborativeFolder(params: {
  code: string;
  actor?: UserAccount | null;
  guestName?: string;
}): Promise<TravelProject> {
  const key = normalizeCode(params.code);
  try {
    const res = await fetch(`${API_BASE}/api/shared`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      credentials: "include",
      body: JSON.stringify({
        action: "join",
        code: key,
        guestName: params.guestName,
      }),
    });
    const ct = res.headers.get("content-type") || "";
    if (ct.includes("application/json")) {
      const data = await res.json();
      if (!res.ok) {
        if (res.status !== 404 || !data.error?.includes("Cannot POST")) {
          throw new Error(data.error || "Could not join shared trip.");
        }
      } else {
        return data.project as TravelProject;
      }
    }
  } catch (err) {
    if (!(err instanceof TypeError)) throw err;
  }

  // Static fallback
  const map = readLocalSharedMap();
  const shared = map[key];
  if (!shared) {
    throw new Error(
      `No shared trip found for code "${key}". Double-check the Trip ID and try again.`
    );
  }
  if (!shared.collaborationEnabled) {
    throw new Error("The trip owner has paused collaboration on this folder.");
  }

  const now = new Date().toISOString();
  const userId = params.actor?.id || `guest-${Date.now().toString(36)}`;
  const displayName =
    params.actor?.displayName || params.guestName?.trim() || "Collaborator";
  const collaborators = [...(shared.collaborators || [])];
  if (!collaborators.some((c) => c.userId === userId)) {
    collaborators.push({
      userId,
      displayName,
      email: params.actor?.email,
      role: "editor",
      joinedAt: now,
    });
  }
  const updated: TravelProject = {
    ...shared,
    collaborators,
    version: (shared.version || 1) + 1,
    updatedAt: now,
  };
  map[key] = updated;
  writeLocalSharedMap(map);
  return updated;
}

/**
 * Fetches the latest revision of a shared folder (used for live multi-user polling).
 * Pass `sinceVersion` so the backend returns a lightweight `{ unchanged: true }` when idle.
 */
export async function fetchCollaborativeFolder(
  code: string,
  sinceVersion?: number
): Promise<TravelProject | null> {
  const key = normalizeCode(code);
  try {
    const qs = new URLSearchParams({ code: key });
    if (typeof sinceVersion === "number" && sinceVersion > 0) {
      qs.set("sinceVersion", String(sinceVersion));
    }
    const res = await fetch(`${API_BASE}/api/shared?${qs.toString()}`, {
      credentials: "include",
    });
    const ct = res.headers.get("content-type") || "";
    if (res.ok && ct.includes("application/json")) {
      const data = (await res.json()) as {
        unchanged?: boolean;
        project?: TravelProject;
      };
      if (data.unchanged) return null;
      return data.project || null;
    }
  } catch {
    // fallback below
  }

  const map = readLocalSharedMap();
  const local = map[key] || null;
  if (
    local &&
    typeof sinceVersion === "number" &&
    (local.version || 0) <= sinceVersion
  ) {
    return null;
  }
  return local;
}

/**
 * Leaves a collaborative shared trip for the signed-in user.
 */
export async function leaveCollaborativeFolder(code: string): Promise<void> {
  const key = normalizeCode(code);
  try {
    await fetch(`${API_BASE}/api/shared`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      credentials: "include",
      body: JSON.stringify({ action: "leave", code: key }),
    });
  } catch {
    // ignore on static host
  }
}

/**
 * Pushes collaborative edits (from any user OR perla assistant / Gemini API) to the shared folder.
 */
export async function pushCollaborativeUpdate(params: {
  code: string;
  project: TravelProject;
  editorLabel?: string;
}): Promise<TravelProject | null> {
  const key = normalizeCode(params.code);
  try {
    const res = await fetch(`${API_BASE}/api/shared`, {
      method: "PUT",
      headers: { "Content-Type": "application/json" },
      credentials: "include",
      body: JSON.stringify({
        code: key,
        project: params.project,
        editorLabel: params.editorLabel,
      }),
    });
    const ct = res.headers.get("content-type") || "";
    if (res.ok && ct.includes("application/json")) {
      const data = (await res.json()) as { project: TravelProject };
      return data.project;
    }
  } catch {
    // fallback below
  }

  const map = readLocalSharedMap();
  const existing = map[key];
  if (!existing || !existing.collaborationEnabled) return null;
  const updated: TravelProject = {
    ...params.project,
    shareId: key,
    version: (existing.version || 1) + 1,
    lastEditedBy: params.editorLabel || "Collaborator",
    updatedAt: new Date().toISOString(),
  };
  map[key] = updated;
  writeLocalSharedMap(map);
  return updated;
}
