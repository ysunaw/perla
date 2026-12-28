import { NextResponse } from "next/server";
import { cookies } from "next/headers";
import {
  getSharedFolderByCode,
  getUserBySessionToken,
  joinSharedFolder,
  leaveSharedFolder,
  publishSharedFolder,
  SESSION_COOKIE_NAME,
  updateSharedFolder,
} from "@/lib/serverDb";
import { TravelProject } from "@/types/perla";

/**
 * GET /api/shared?code=PERLA-XXXX-XXXX&sinceVersion=3
 * Returns the latest live copy of a shared collaborative trip folder.
 * When `sinceVersion` matches or exceeds the current revision, returns a lightweight
 * `{ unchanged: true, version }` response to minimize polling bandwidth.
 */
export async function GET(request: Request) {
  const { searchParams } = new URL(request.url);
  const code = searchParams.get("code");
  if (!code) {
    return NextResponse.json(
      { error: "Missing shared Trip ID code." },
      { status: 400 }
    );
  }

  const project = getSharedFolderByCode(code);
  if (!project) {
    return NextResponse.json(
      { error: `No shared trip found for "${code.toUpperCase()}".` },
      { status: 404 }
    );
  }

  const sinceRaw = searchParams.get("sinceVersion");
  const sinceVersion = sinceRaw !== null ? Number(sinceRaw) : NaN;
  const currentVersion = project.version || 1;
  if (Number.isFinite(sinceVersion) && currentVersion <= sinceVersion) {
    return NextResponse.json({
      unchanged: true,
      version: currentVersion,
    });
  }

  return NextResponse.json({
    unchanged: false,
    version: currentVersion,
    project,
  });
}

/**
 * POST /api/shared
 * - action: "publish" -> assigns/persists unique shareId and enables/disables collaboration
 * - action: "join"    -> joins an existing collaborative trip folder by shareId
 * - action: "leave"   -> removes the signed-in collaborator from a shared trip
 */
export async function POST(request: Request) {
  const cookieStore = cookies();
  const token = cookieStore.get(SESSION_COOKIE_NAME)?.value;
  const actor = getUserBySessionToken(token);

  const body = (await request.json().catch(() => null)) as {
    action?: "publish" | "join" | "leave";
    project?: TravelProject;
    collaborationEnabled?: boolean;
    code?: string;
    guestName?: string;
  } | null;

  if (!body?.action) {
    return NextResponse.json(
      { error: "Missing action ('publish', 'join', or 'leave')." },
      { status: 400 }
    );
  }

  if (body.action === "publish") {
    if (!body.project) {
      return NextResponse.json(
        { error: "Missing project payload to publish." },
        { status: 400 }
      );
    }
    const saved = publishSharedFolder({
      project: body.project,
      collaborationEnabled: Boolean(body.collaborationEnabled),
      actor,
    });
    return NextResponse.json({ project: saved });
  }

  if (body.action === "join") {
    if (!body.code?.trim()) {
      return NextResponse.json(
        { error: "Please enter a Trip ID to join." },
        { status: 400 }
      );
    }
    const result = joinSharedFolder({
      code: body.code,
      actor,
      guestName: body.guestName,
    });
    if ("error" in result) {
      return NextResponse.json(
        { error: result.error },
        { status: result.status }
      );
    }
    return NextResponse.json({ project: result.project });
  }

  if (body.action === "leave") {
    if (!actor) {
      return NextResponse.json(
        { error: "Sign in to leave a shared trip." },
        { status: 401 }
      );
    }
    if (!body.code?.trim()) {
      return NextResponse.json(
        { error: "Missing shared Trip ID." },
        { status: 400 }
      );
    }
    const result = leaveSharedFolder({ code: body.code, actor });
    if ("error" in result) {
      return NextResponse.json(
        { error: result.error },
        { status: result.status }
      );
    }
    return NextResponse.json({ ok: true });
  }

  return NextResponse.json({ error: "Unsupported action." }, { status: 400 });
}

/**
 * PUT /api/shared
 * Saves collaborative edits (from any collaborator OR perla assistant / Gemini API)
 * to the canonical shared trip folder.
 */
export async function PUT(request: Request) {
  const cookieStore = cookies();
  const token = cookieStore.get(SESSION_COOKIE_NAME)?.value;
  const actor = getUserBySessionToken(token);

  const body = (await request.json().catch(() => null)) as {
    code?: string;
    project?: TravelProject;
    editorLabel?: string;
  } | null;

  if (!body?.code || !body?.project) {
    return NextResponse.json(
      { error: "Missing shared Trip ID or project payload." },
      { status: 400 }
    );
  }

  const result = updateSharedFolder({
    code: body.code,
    project: body.project,
    actor,
    editorLabel: body.editorLabel,
  });

  if ("error" in result) {
    return NextResponse.json(
      { error: result.error },
      { status: result.status }
    );
  }

  return NextResponse.json({ project: result.project });
}
