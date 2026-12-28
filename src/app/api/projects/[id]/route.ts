import { NextResponse } from "next/server";
import { cookies } from "next/headers";
import {
  deleteProjectForUser,
  getProjectForUser,
  getUserBySessionToken,
  patchProjectForUser,
  SESSION_COOKIE_NAME,
} from "@/lib/serverDb";
import { PatchProjectRequestSchema } from "@/lib/schemas";
import { TravelProject } from "@/types/perla";

interface RouteContext {
  params: { id: string };
}

export async function GET(_request: Request, { params }: RouteContext) {
  const token = cookies().get(SESSION_COOKIE_NAME)?.value;
  const user = getUserBySessionToken(token);
  if (!user) {
    return NextResponse.json({ error: "Not signed in." }, { status: 401 });
  }

  const project = getProjectForUser(user.id, params.id);
  if (!project) {
    return NextResponse.json({ error: "Trip folder not found." }, { status: 404 });
  }

  return NextResponse.json({ project });
}

export async function PATCH(request: Request, { params }: RouteContext) {
  const token = cookies().get(SESSION_COOKIE_NAME)?.value;
  const user = getUserBySessionToken(token);
  if (!user) {
    return NextResponse.json({ error: "Not signed in." }, { status: 401 });
  }

  const body = await request.json().catch(() => null);
  const parsed = PatchProjectRequestSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: parsed.error.issues[0]?.message || "Invalid trip update payload." },
      { status: 400 }
    );
  }

  const { editorLabel, flexibleDays, flexibleWindow, googleMapUrl, ...rest } =
    parsed.data;

  const patch: Partial<TravelProject> = {
    ...rest,
    ...(flexibleDays !== undefined
      ? { flexibleDays: flexibleDays ?? undefined }
      : {}),
    ...(flexibleWindow !== undefined
      ? { flexibleWindow: flexibleWindow ?? undefined }
      : {}),
    ...(googleMapUrl !== undefined
      ? { googleMapUrl: googleMapUrl || undefined }
      : {}),
  };

  const result = patchProjectForUser(user.id, params.id, patch, editorLabel);
  if ("error" in result) {
    return NextResponse.json({ error: result.error }, { status: result.status });
  }

  return NextResponse.json({ project: result.project });
}

export async function DELETE(_request: Request, { params }: RouteContext) {
  const token = cookies().get(SESSION_COOKIE_NAME)?.value;
  const user = getUserBySessionToken(token);
  if (!user) {
    return NextResponse.json({ error: "Not signed in." }, { status: 401 });
  }

  const result = deleteProjectForUser(user.id, params.id);
  if ("error" in result) {
    return NextResponse.json({ error: result.error }, { status: result.status });
  }

  return NextResponse.json({ ok: true, id: params.id });
}
