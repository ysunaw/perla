import fs from "fs";
import os from "os";
import path from "path";
import crypto from "crypto";
import {
  CustomPlace,
  generateShareId,
  Pearl,
  ProjectCollaborator,
  TravelProject,
  UserAccount,
} from "@/types/perla";
import { SEED_TRAVEL_PROJECTS } from "@/data/seedProjects";

/**
 * Lightweight, zero-dependency persistent server database stored on disk at `data/perla-db.json`
 * (or `PERLA_DATA_DIR`, falling back to OS temp storage on read-only serverless hosts).
 * Stores salted scrypt-hashed user credentials, HttpOnly session tokens, per-user Travel Folders,
 * shared collaborative trips, and per-user Customized Places.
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

let cachedDbDir: string | null = null;

function resolveDbDir(): string {
  if (cachedDbDir) return cachedDbDir;
  const preferred =
    process.env.PERLA_DATA_DIR?.trim() || path.join(process.cwd(), "data");
  try {
    fs.mkdirSync(preferred, { recursive: true });
    fs.accessSync(preferred, fs.constants.W_OK);
    cachedDbDir = preferred;
    return preferred;
  } catch {
    const fallback = path.join(os.tmpdir(), "perla-data");
    fs.mkdirSync(fallback, { recursive: true });
    cachedDbDir = fallback;
    return fallback;
  }
}

function getDbPath(): string {
  return path.join(resolveDbDir(), "perla-db.json");
}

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
    const dbPath = getDbPath();
    if (!fs.existsSync(dbPath)) {
      return createEmptyDb();
    }
    const raw = fs.readFileSync(dbPath, "utf8");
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
  const dbDir = resolveDbDir();
  const dbPath = path.join(dbDir, "perla-db.json");
  const nonce = crypto.randomBytes(4).toString("hex");
  const tmpPath = `${dbPath}.${process.pid}.${nonce}.tmp`;
  fs.writeFileSync(tmpPath, JSON.stringify(db, null, 2), "utf8");
  fs.renameSync(tmpPath, dbPath);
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

export function leaveSharedFolder(params: {
  code: string;
  actor: UserAccount;
}): { ok: true } | { error: string; status: number } {
  const db = readDb();
  const key = normalizeShareCode(params.code);
  const shared = db.sharedFolders[key];
  if (!shared) {
    return { error: "Shared trip not found.", status: 404 };
  }
  if (shared.ownerId === params.actor.id) {
    return {
      error: "Trip owners cannot leave their own trip — pause sharing or delete the trip instead.",
      status: 400,
    };
  }

  db.joinedShareIdsByUser[params.actor.id] = (
    db.joinedShareIdsByUser[params.actor.id] || []
  ).filter((c) => normalizeShareCode(c) !== key);

  const nextCollabs = (shared.collaborators || []).filter(
    (c) => c.userId !== params.actor.id
  );
  db.sharedFolders[key] = {
    ...shared,
    collaborators: nextCollabs,
    version: (shared.version || 1) + 1,
    updatedAt: new Date().toISOString(),
  };

  writeDb(db);
  return { ok: true };
}

export function updateUserProfile(
  userId: string,
  params: {
    displayName?: string;
    currentPassword?: string;
    newPassword?: string;
  }
): { user: UserAccount } | { error: string; status: number } {
  const db = readDb();
  const user = db.users.find((u) => u.id === userId);
  if (!user) {
    return { error: "Account not found.", status: 404 };
  }

  if (params.newPassword) {
    if (!params.currentPassword) {
      return {
        error: "Please enter your current password to set a new password.",
        status: 400,
      };
    }
    if (
      !verifyPassword(
        params.currentPassword,
        user.passwordSalt,
        user.passwordHash
      )
    ) {
      return { error: "Current password is incorrect.", status: 401 };
    }
    const nextSalt = crypto.randomBytes(16).toString("hex");
    user.passwordSalt = nextSalt;
    user.passwordHash = hashPassword(params.newPassword, nextSalt);
  }

  if (params.displayName !== undefined) {
    const cleaned = params.displayName.trim();
    if (!cleaned) {
      return { error: "Display name cannot be empty.", status: 400 };
    }
    user.displayName = cleaned;
  }

  user.updatedAt = new Date().toISOString();
  writeDb(db);
  return { user: toPublicUser(user) };
}

function findUserProjectRef(
  db: PerlaDatabaseFile,
  userId: string,
  projectId: string
): { project: TravelProject; shareKey: string | null; isOwner: boolean } | null {
  const owned = db.foldersByUser[userId] || [];
  const ownedMatch = owned.find((p) => p.id === projectId);
  if (ownedMatch) {
    const shareKey = ownedMatch.shareId
      ? normalizeShareCode(ownedMatch.shareId)
      : null;
    const canonical =
      shareKey && db.sharedFolders[shareKey]
        ? db.sharedFolders[shareKey]
        : ownedMatch;
    return { project: canonical, shareKey, isOwner: true };
  }

  const joinedCodes = db.joinedShareIdsByUser[userId] || [];
  for (const rawCode of joinedCodes) {
    const key = normalizeShareCode(rawCode);
    const shared = db.sharedFolders[key];
    if (shared && shared.id === projectId && shared.collaborationEnabled) {
      return { project: shared, shareKey: key, isOwner: false };
    }
  }
  return null;
}

function commitProjectChange(
  db: PerlaDatabaseFile,
  userId: string,
  updated: TravelProject,
  shareKey: string | null
): void {
  if (shareKey && db.sharedFolders[shareKey]) {
    db.sharedFolders[shareKey] = updated;
    const ownerId = updated.ownerId || userId;
    if (db.foldersByUser[ownerId]) {
      db.foldersByUser[ownerId] = db.foldersByUser[ownerId].map((p) =>
        p.id === updated.id ? updated : p
      );
    }
  } else {
    const list = db.foldersByUser[userId] || [];
    const idx = list.findIndex((p) => p.id === updated.id);
    if (idx >= 0) {
      list[idx] = updated;
    } else {
      list.unshift(updated);
    }
    db.foldersByUser[userId] = list;
  }
}

export function getProjectForUser(
  userId: string,
  projectId: string
): TravelProject | null {
  const db = readDb();
  return findUserProjectRef(db, userId, projectId)?.project || null;
}

export function createProjectForUser(
  userId: string,
  input: Omit<
    TravelProject,
    | "id"
    | "shareId"
    | "collaborationEnabled"
    | "ownerId"
    | "ownerName"
    | "version"
    | "pearls"
    | "itinerary"
    | "timelyEvents"
    | "recommendations"
    | "createdAt"
    | "updatedAt"
  > & { id?: string }
): TravelProject {
  const db = readDb();
  const actor = db.users.find((u) => u.id === userId);
  const now = new Date().toISOString();
  const slugBase = input.name
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 32);
  const id =
    input.id?.trim() ||
    `${slugBase || "trip"}-${crypto.randomBytes(3).toString("hex")}`;

  const created: TravelProject = {
    ...input,
    id,
    shareId: generateShareId(),
    collaborationEnabled: false,
    ownerId: userId,
    ownerName: actor?.displayName || "Traveler",
    version: 1,
    pearls: [],
    itinerary: null,
    timelyEvents: null,
    recommendations: null,
    canvas: null,
    createdAt: now,
    updatedAt: now,
  };

  const owned = db.foldersByUser[userId] || [];
  db.foldersByUser[userId] = [created, ...owned.filter((p) => p.id !== id)];
  writeDb(db);
  return created;
}

export function patchProjectForUser(
  userId: string,
  projectId: string,
  patch: Partial<TravelProject>,
  editorLabel?: string
): { project: TravelProject } | { error: string; status: number } {
  const db = readDb();
  const ref = findUserProjectRef(db, userId, projectId);
  if (!ref) {
    return { error: "Trip folder not found.", status: 404 };
  }

  const actor = db.users.find((u) => u.id === userId);
  const updated: TravelProject = {
    ...ref.project,
    ...patch,
    id: ref.project.id,
    ownerId: ref.project.ownerId,
    ownerName: ref.project.ownerName,
    shareId: ref.project.shareId,
    collaborationEnabled: ref.project.collaborationEnabled,
    collaborators: ref.project.collaborators,
    version: (ref.project.version || 1) + 1,
    lastEditedBy: editorLabel || actor?.displayName || "Traveler",
    updatedAt: new Date().toISOString(),
  };

  commitProjectChange(db, userId, updated, ref.shareKey);
  writeDb(db);
  return { project: updated };
}

export function deleteProjectForUser(
  userId: string,
  projectId: string
): { deleted: true } | { error: string; status: number } {
  const db = readDb();
  const ref = findUserProjectRef(db, userId, projectId);
  if (!ref) {
    return { error: "Trip folder not found.", status: 404 };
  }

  if (ref.isOwner) {
    db.foldersByUser[userId] = (db.foldersByUser[userId] || []).filter(
      (p) => p.id !== projectId
    );
    if (ref.shareKey && db.sharedFolders[ref.shareKey]) {
      delete db.sharedFolders[ref.shareKey];
    }
  } else if (ref.shareKey) {
    db.joinedShareIdsByUser[userId] = (
      db.joinedShareIdsByUser[userId] || []
    ).filter((c) => normalizeShareCode(c) !== ref.shareKey);
  }

  writeDb(db);
  return { deleted: true };
}

export function addPearlForUser(
  userId: string,
  projectId: string,
  pearlInput: Omit<Pearl, "id" | "createdAt">,
  editorLabel?: string
): { pearl: Pearl; project: TravelProject } | { error: string; status: number } {
  const db = readDb();
  const ref = findUserProjectRef(db, userId, projectId);
  if (!ref) {
    return { error: "Trip folder not found.", status: 404 };
  }

  const actor = db.users.find((u) => u.id === userId);
  const now = new Date().toISOString();
  const pearl: Pearl = {
    ...pearlInput,
    id: `pearl-${Date.now()}-${crypto.randomBytes(3).toString("hex")}`,
    createdAt: now,
  };

  const updated: TravelProject = {
    ...ref.project,
    pearls: [pearl, ...ref.project.pearls],
    version: (ref.project.version || 1) + 1,
    lastEditedBy: editorLabel || actor?.displayName || "Traveler",
    updatedAt: now,
  };

  commitProjectChange(db, userId, updated, ref.shareKey);
  writeDb(db);
  return { pearl, project: updated };
}

export function updatePearlForUser(
  userId: string,
  projectId: string,
  pearlId: string,
  patch: Partial<Omit<Pearl, "id" | "createdAt">>
): { pearl: Pearl; project: TravelProject } | { error: string; status: number } {
  const db = readDb();
  const ref = findUserProjectRef(db, userId, projectId);
  if (!ref) {
    return { error: "Trip folder not found.", status: 404 };
  }

  let updatedPearl: Pearl | null = null;
  const nextPearls = ref.project.pearls.map((p) => {
    if (p.id !== pearlId) return p;
    updatedPearl = { ...p, ...patch, id: p.id, createdAt: p.createdAt };
    return updatedPearl;
  });

  if (!updatedPearl) {
    return { error: "Spot (Pearl) not found in this trip.", status: 404 };
  }

  const actor = db.users.find((u) => u.id === userId);
  const updated: TravelProject = {
    ...ref.project,
    pearls: nextPearls,
    version: (ref.project.version || 1) + 1,
    lastEditedBy: actor?.displayName || "Traveler",
    updatedAt: new Date().toISOString(),
  };

  commitProjectChange(db, userId, updated, ref.shareKey);
  writeDb(db);
  return { pearl: updatedPearl, project: updated };
}

export function deletePearlForUser(
  userId: string,
  projectId: string,
  pearlId: string
): { project: TravelProject } | { error: string; status: number } {
  const db = readDb();
  const ref = findUserProjectRef(db, userId, projectId);
  if (!ref) {
    return { error: "Trip folder not found.", status: 404 };
  }

  const nextPearls = ref.project.pearls.filter((p) => p.id !== pearlId);
  if (nextPearls.length === ref.project.pearls.length) {
    return { error: "Spot (Pearl) not found in this trip.", status: 404 };
  }

  const actor = db.users.find((u) => u.id === userId);
  const updated: TravelProject = {
    ...ref.project,
    pearls: nextPearls,
    version: (ref.project.version || 1) + 1,
    lastEditedBy: actor?.displayName || "Traveler",
    updatedAt: new Date().toISOString(),
  };

  commitProjectChange(db, userId, updated, ref.shareKey);
  writeDb(db);
  return { project: updated };
}

export function getCustomPlacesForUser(userId: string): CustomPlace[] {
  const db = readDb();
  return db.customPlacesByUser[userId] || [];
}

export function addCustomPlaceForUser(
  userId: string,
  input: Omit<CustomPlace, "id" | "createdAt" | "updatedAt">
): CustomPlace {
  const db = readDb();
  const now = new Date().toISOString();
  const created: CustomPlace = {
    ...input,
    id: `place-${Date.now().toString(36)}-${crypto.randomBytes(3).toString("hex")}`,
    createdAt: now,
    updatedAt: now,
  };
  const existing = db.customPlacesByUser[userId] || [];
  db.customPlacesByUser[userId] = [created, ...existing];
  writeDb(db);
  return created;
}

export function deleteCustomPlaceForUser(
  userId: string,
  placeId: string
): boolean {
  const db = readDb();
  const existing = db.customPlacesByUser[userId] || [];
  const next = existing.filter((p) => p.id !== placeId);
  if (next.length === existing.length) return false;
  db.customPlacesByUser[userId] = next;
  writeDb(db);
  return true;
}

export function getDatabaseStats(): {
  storageDir: string;
  writable: boolean;
  usersCount: number;
  sharedTripsCount: number;
} {
  const dir = resolveDbDir();
  const db = readDb();
  return {
    storageDir: path.basename(dir),
    writable: true,
    usersCount: db.users.length,
    sharedTripsCount: Object.keys(db.sharedFolders).length,
  };
}

