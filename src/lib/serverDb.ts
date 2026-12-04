import fs from "fs";
import path from "path";
import crypto from "crypto";
import { CustomPlace, TravelProject, UserAccount } from "@/types/perla";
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

export function getUserWorkspaceData(userId: string): {
  projects: TravelProject[];
  customPlaces: CustomPlace[];
} {
  const db = readDb();
  return {
    projects: db.foldersByUser[userId] || [],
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
  if (Array.isArray(payload.projects)) {
    db.foldersByUser[userId] = payload.projects;
  }
  if (Array.isArray(payload.customPlaces)) {
    db.customPlacesByUser[userId] = payload.customPlaces;
  }
  writeDb(db);
  return {
    projects: db.foldersByUser[userId] || [],
    customPlaces: db.customPlacesByUser[userId] || [],
  };
}
