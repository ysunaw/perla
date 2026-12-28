import { NextResponse } from "next/server";
import { cookies } from "next/headers";
import {
  deletePearlForUser,
  getUserBySessionToken,
  SESSION_COOKIE_NAME,
  updatePearlForUser,
} from "@/lib/serverDb";
import { PatchPearlRequestSchema } from "@/lib/schemas";

interface RouteContext {
  params: { id: string; pearlId: string };
}

export async function PATCH(request: Request, { params }: RouteContext) {
  const token = cookies().get(SESSION_COOKIE_NAME)?.value;
  const user = getUserBySessionToken(token);
  if (!user) {
    return NextResponse.json({ error: "Not signed in." }, { status: 401 });
  }

  const body = await request.json().catch(() => null);
  const parsed = PatchPearlRequestSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: parsed.error.issues[0]?.message || "Invalid spot update." },
      { status: 400 }
    );
  }

  const { editorLabel: _unused, ...patch } = parsed.data;
  const result = updatePearlForUser(
    user.id,
    params.id,
    params.pearlId,
    patch
  );
  if ("error" in result) {
    return NextResponse.json({ error: result.error }, { status: result.status });
  }

  return NextResponse.json({
    pearl: result.pearl,
    version: result.project.version,
  });
}

export async function DELETE(_request: Request, { params }: RouteContext) {
  const token = cookies().get(SESSION_COOKIE_NAME)?.value;
  const user = getUserBySessionToken(token);
  if (!user) {
    return NextResponse.json({ error: "Not signed in." }, { status: 401 });
  }

  const result = deletePearlForUser(user.id, params.id, params.pearlId);
  if ("error" in result) {
    return NextResponse.json({ error: result.error }, { status: result.status });
  }

  return NextResponse.json({
    ok: true,
    pearlId: params.pearlId,
    version: result.project.version,
  });
}
