import { NextResponse } from "next/server";
import { cookies } from "next/headers";
import {
  getSharedFolderByCode,
  getUserBySessionToken,
  joinSharedFolder,
  publishSharedFolder,
  SESSION_COOKIE_NAME,
  updateSharedFolder,
} from "@/lib/serverDb";
import { TravelProject } from "@/types/perla";

/**
 * GET /api/shared?code=PERLA-XXXX-XXXX
 * Returns the latest live copy of a shared collaborative trip folder.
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

  return NextResponse.json({ project });
}

/**
 * POST /api/shared
 * - action: "publish" -> assigns/persists unique shareId and enables/disables collaboration
 * - action: "join"    -> joins an existing collaborative trip folder by shareId
 */
export async function POST(request: Request) {
  const cookieStore = cookies();
  const token = cookieStore.get(SESSION_COOKIE_NAME)?.value;
  const actor = getUserBySessionToken(token);

  const body = (await request.json().catch(() => null)) as {
    action?: "publish" | "join";
    project?: TravelProject;
    collaborationEnabled?: boolean;
    code?: string;
    guestName?: string;
  } | null;

  if (!body?.action) {
    return NextResponse.json(
      { error: "Missing action ('publish' or 'join')." },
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

  return NextResponse.json({ error: "Unsupported action." }, { status: 400 });
}

/**
 * PUT /api/shared
 * Saves collaborative edits (from any collaborator OR Perla Assistant / Gemini API)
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
