import fs from "fs";
import path from "path";
import crypto from "crypto";
import {
  CustomPlace,
  generateShareId,
  ProjectCollaborator,
  TravelProject,
  UserAccount,
} from "@/types/perla";
import { SEED_TRAVEL_PROJECTS } from "@/data/seedProjects";

/**
 * Lightweight, zero-dependency persistent server database stored on disk at `data/perla-db.json`.
 * Stores salted scrypt-hashed user credentials, HttpOnly session tokens, per-user Travel Folders,
 * and per-user Customized Places.
 */

interface StoredUser {
  id: string;
  email: string;
  displayName: string;
  passwordSalt: string;
  passwordHash: string;
  createdAt: string;
  updatedAt: string;
}

interface StoredSession {
  token: string;
  userId: string;
  createdAt: string;
  expiresAt: string;
}

interface PerlaDatabaseFile {
  version: 1;
  users: StoredUser[];
  sessions: StoredSession[];
  foldersByUser: Record<string, TravelProject[]>;
  customPlacesByUser: Record<string, CustomPlace[]>;
  sharedFolders: Record<string, TravelProject>;
  joinedShareIdsByUser: Record<string, string[]>;
}

const DB_DIR = path.join(process.cwd(), "data");
const DB_PATH = path.join(DB_DIR, "perla-db.json");
export const SESSION_COOKIE_NAME = "perla_session";
const SESSION_TTL_MS = 1000 * 60 * 60 * 24 * 30; // 30 days

function createEmptyDb(): PerlaDatabaseFile {
  return {
    version: 1,
    users: [],
    sessions: [],
    foldersByUser: {},
    customPlacesByUser: {},
    sharedFolders: {},
    joinedShareIdsByUser: {},
  };
}

function readDb(): PerlaDatabaseFile {
  try {
    if (!fs.existsSync(DB_PATH)) {
      return createEmptyDb();
    }
    const raw = fs.readFileSync(DB_PATH, "utf8");
    const parsed = JSON.parse(raw) as Partial<PerlaDatabaseFile>;
    return {
      version: 1,
      users: Array.isArray(parsed.users) ? parsed.users : [],
      sessions: Array.isArray(parsed.sessions) ? parsed.sessions : [],
      foldersByUser:
        parsed.foldersByUser && typeof parsed.foldersByUser === "object"
          ? parsed.foldersByUser
          : {},
      customPlacesByUser:
        parsed.customPlacesByUser && typeof parsed.customPlacesByUser === "object"
          ? parsed.customPlacesByUser
          : {},
      sharedFolders:
        parsed.sharedFolders && typeof parsed.sharedFolders === "object"
          ? parsed.sharedFolders
          : {},
      joinedShareIdsByUser:
        parsed.joinedShareIdsByUser &&
        typeof parsed.joinedShareIdsByUser === "object"
          ? parsed.joinedShareIdsByUser
          : {},
    };
  } catch {
    return createEmptyDb();
  }
}

function writeDb(db: PerlaDatabaseFile): void {
  fs.mkdirSync(DB_DIR, { recursive: true });
  const tmpPath = `${DB_PATH}.${process.pid}.tmp`;
  fs.writeFileSync(tmpPath, JSON.stringify(db, null, 2), "utf8");
  fs.renameSync(tmpPath, DB_PATH);
}

function hashPassword(password: string, salt: string): string {
  return crypto.scryptSync(password, salt, 64).toString("hex");
}

function verifyPassword(
  password: string,
  salt: string,
  expectedHashHex: string
): boolean {
  const derived = crypto.scryptSync(password, salt, 64);
  const expected = Buffer.from(expectedHashHex, "hex");
  if (derived.length !== expected.length) return false;
  return crypto.timingSafeEqual(derived, expected);
}

function toPublicUser(u: StoredUser): UserAccount {
  return {
    id: u.id,
    email: u.email,
    displayName: u.displayName,
    createdAt: u.createdAt,
  };
}

function pruneExpiredSessions(db: PerlaDatabaseFile): void {
  const now = Date.now();
  db.sessions = db.sessions.filter(
    (s) => new Date(s.expiresAt).getTime() > now
  );
}

export function createUserAccount(params: {
  email: string;
  password: string;
  displayName?: string;
  initialProjects?: TravelProject[];
  initialCustomPlaces?: CustomPlace[];
}): { user: UserAccount; sessionToken: string } | { error: string; status: number } {
  const normalizedEmail = params.email.trim().toLowerCase();
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(normalizedEmail)) {
    return { error: "Please enter a valid email address.", status: 400 };
  }
  if (!params.password || params.password.length < 6) {
    return {
      error: "Password must be at least 6 characters long.",
      status: 400,
    };
  }

  const db = readDb();
  pruneExpiredSessions(db);

  if (db.users.some((u) => u.email === normalizedEmail)) {
    return {
      error: "An account with this email already exists. Try signing in instead.",
      status: 409,
    };
  }

  const now = new Date().toISOString();
  const userId = `usr_${crypto.randomBytes(10).toString("hex")}`;
  const salt = crypto.randomBytes(16).toString("hex");
  const displayName =
    params.displayName?.trim() || normalizedEmail.split("@")[0];

  const newUser: StoredUser = {
    id: userId,
    email: normalizedEmail,
    displayName,
    passwordSalt: salt,
    passwordHash: hashPassword(params.password, salt),
    createdAt: now,
    updatedAt: now,
  };

  db.users.push(newUser);
  db.foldersByUser[userId] =
    params.initialProjects && params.initialProjects.length > 0
      ? params.initialProjects
      : SEED_TRAVEL_PROJECTS.map((p) => ({ ...p }));
  db.customPlacesByUser[userId] = params.initialCustomPlaces || [];

  const sessionToken = crypto.randomBytes(32).toString("hex");
  db.sessions.push({
    token: sessionToken,
    userId,
    createdAt: now,
    expiresAt: new Date(Date.now() + SESSION_TTL_MS).toISOString(),
  });

  writeDb(db);
  return { user: toPublicUser(newUser), sessionToken };
}

export function authenticateUser(params: {
  email: string;
  password: string;
}): { user: UserAccount; sessionToken: string } | { error: string; status: number } {
  const normalizedEmail = params.email.trim().toLowerCase();
  const db = readDb();
  pruneExpiredSessions(db);

  const match = db.users.find((u) => u.email === normalizedEmail);
  if (
    !match ||
    !verifyPassword(params.password, match.passwordSalt, match.passwordHash)
  ) {
    return { error: "Invalid email or password.", status: 401 };
  }

  const now = new Date().toISOString();
  const sessionToken = crypto.randomBytes(32).toString("hex");
  db.sessions.push({
    token: sessionToken,
    userId: match.id,
    createdAt: now,
    expiresAt: new Date(Date.now() + SESSION_TTL_MS).toISOString(),
  });

  writeDb(db);
  return { user: toPublicUser(match), sessionToken };
}

export function getUserBySessionToken(token?: string | null): UserAccount | null {
  if (!token) return null;
  const db = readDb();
  const now = Date.now();
  const session = db.sessions.find(
    (s) => s.token === token && new Date(s.expiresAt).getTime() > now
  );
  if (!session) return null;
  const user = db.users.find((u) => u.id === session.userId);
  return user ? toPublicUser(user) : null;
}

export function revokeSessionToken(token?: string | null): void {
  if (!token) return;
  const db = readDb();
  db.sessions = db.sessions.filter((s) => s.token !== token);
  writeDb(db);
}

function normalizeShareCode(code: string): string {
  return code.trim().toUpperCase();
}

export function getUserWorkspaceData(userId: string): {
  projects: TravelProject[];
  customPlaces: CustomPlace[];
} {
  const db = readDb();
  const owned = db.foldersByUser[userId] || [];
  const joinedCodes = db.joinedShareIdsByUser[userId] || [];

  // Replace owned folders that are actively shared with the latest canonical shared copy
  const seenShareIds = new Set<string>();
  const merged: TravelProject[] = owned.map((proj) => {
    if (proj.shareId) {
      const key = normalizeShareCode(proj.shareId);
      const shared = db.sharedFolders[key];
      if (shared) {
        seenShareIds.add(key);
        return shared;
      }
    }
    return proj;
  });

  // Append joined collaborative folders from other users
  for (const rawCode of joinedCodes) {
    const key = normalizeShareCode(rawCode);
    if (seenShareIds.has(key)) continue;
    const shared = db.sharedFolders[key];
    if (shared && shared.collaborationEnabled) {
      seenShareIds.add(key);
      merged.unshift(shared);
    }
  }

  return {
    projects: merged,
    customPlaces: db.customPlacesByUser[userId] || [],
  };
}

export function saveUserWorkspaceData(
  userId: string,
  payload: {
    projects?: TravelProject[];
    customPlaces?: CustomPlace[];
  }
): { projects: TravelProject[]; customPlaces: CustomPlace[] } {
  const db = readDb();
  const actor = db.users.find((u) => u.id === userId);
  const actorName = actor?.displayName || "Collaborator";

  if (Array.isArray(payload.projects)) {
    const ownedList: TravelProject[] = [];
    for (const proj of payload.projects) {
      if (proj.shareId && db.sharedFolders[normalizeShareCode(proj.shareId)]) {
        const key = normalizeShareCode(proj.shareId);
        const existing = db.sharedFolders[key];
        const updatedShared: TravelProject = {
          ...proj,
          shareId: key,
          ownerId: existing.ownerId || proj.ownerId || userId,
          ownerName: existing.ownerName || proj.ownerName || actorName,
          collaborators:
            proj.collaborators && proj.collaborators.length > 0
              ? proj.collaborators
              : existing.collaborators,
          version: (existing.version || 1) + 1,
          lastEditedBy: actorName,
          updatedAt: new Date().toISOString(),
        };
        db.sharedFolders[key] = updatedShared;
        // Keep in ownedList if user owns it (joined folders stay referenced via joinedShareIdsByUser)
        if (updatedShared.ownerId === userId) {
          ownedList.push(updatedShared);
        }
      } else {
        ownedList.push(proj);
      }
    }
    db.foldersByUser[userId] = ownedList;
  }

  if (Array.isArray(payload.customPlaces)) {
    db.customPlacesByUser[userId] = payload.customPlaces;
  }
  writeDb(db);
  return getUserWorkspaceData(userId);
}

export function publishSharedFolder(params: {
  project: TravelProject;
  collaborationEnabled: boolean;
  actor?: UserAccount | null;
}): TravelProject {
  const db = readDb();
  const now = new Date().toISOString();
  const shareId = normalizeShareCode(params.project.shareId || generateShareId());
  const existing = db.sharedFolders[shareId];

  const ownerId =
    existing?.ownerId ||
    params.project.ownerId ||
    params.actor?.id ||
    "guest-owner";
  const ownerName =
    existing?.ownerName ||
    params.project.ownerName ||
    params.actor?.displayName ||
    "Trip Owner";

  const existingCollabs: ProjectCollaborator[] =
    existing?.collaborators || params.project.collaborators || [];
  const hasOwnerInList = existingCollabs.some((c) => c.userId === ownerId);
  const collaborators: ProjectCollaborator[] = hasOwnerInList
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

  db.sharedFolders[shareId] = saved;

  // Also ensure the signed-in owner's folder list reflects this shareId
  if (params.actor?.id) {
    const owned = db.foldersByUser[params.actor.id] || [];
    const idx = owned.findIndex((p) => p.id === saved.id);
    if (idx >= 0) {
      owned[idx] = saved;
    } else {
      owned.unshift(saved);
    }
    db.foldersByUser[params.actor.id] = owned;
  }

  writeDb(db);
  return saved;
}

export function getSharedFolderByCode(code: string): TravelProject | null {
  const db = readDb();
  const key = normalizeShareCode(code);
  return db.sharedFolders[key] || null;
}

export function joinSharedFolder(params: {
  code: string;
  actor?: UserAccount | null;
  guestName?: string;
}): { project: TravelProject } | { error: string; status: number } {
  const db = readDb();
  const key = normalizeShareCode(params.code);
  const shared = db.sharedFolders[key];

  if (!shared) {
    return {
      error: `No shared trip found for code "${key}". Double-check the Trip ID and try again.`,
      status: 404,
    };
  }
  if (!shared.collaborationEnabled) {
    return {
      error: "The trip owner has paused collaboration on this folder.",
      status: 403,
    };
  }

  const now = new Date().toISOString();
  const userId =
    params.actor?.id ||
    `guest_${crypto.randomBytes(4).toString("hex")}`;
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
  db.sharedFolders[key] = updated;

  if (params.actor?.id) {
    const list = db.joinedShareIdsByUser[params.actor.id] || [];
    if (!list.includes(key)) {
      db.joinedShareIdsByUser[params.actor.id] = [key, ...list];
    }
  }

  writeDb(db);
  return { project: updated };
}

export function updateSharedFolder(params: {
  code: string;
  project: TravelProject;
  actor?: UserAccount | null;
  editorLabel?: string;
}): { project: TravelProject } | { error: string; status: number } {
  const db = readDb();
  const key = normalizeShareCode(params.code);
  const existing = db.sharedFolders[key];

  if (!existing) {
    return { error: "Shared folder not found.", status: 404 };
  }
  if (!existing.collaborationEnabled) {
    return {
      error: "Collaboration is disabled for this trip.",
      status: 403,
    };
  }

  const editorName =
    params.editorLabel || params.actor?.displayName || "Collaborator";
  const updated: TravelProject = {
    ...params.project,
    id: existing.id,
    shareId: key,
    collaborationEnabled: existing.collaborationEnabled,
    ownerId: existing.ownerId,
    ownerName: existing.ownerName,
    collaborators: existing.collaborators,
    version: (existing.version || 1) + 1,
    lastEditedBy: editorName,
    updatedAt: new Date().toISOString(),
  };

  db.sharedFolders[key] = updated;
  if (existing.ownerId && db.foldersByUser[existing.ownerId]) {
    db.foldersByUser[existing.ownerId] = db.foldersByUser[existing.ownerId].map(
      (p) => (p.id === updated.id || p.shareId === key ? updated : p)
    );
  }
  writeDb(db);
  return { project: updated };
}
