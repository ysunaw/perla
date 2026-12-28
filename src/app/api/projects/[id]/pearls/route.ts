import { NextResponse } from "next/server";
import { cookies } from "next/headers";
import {
  addPearlForUser,
  getUserBySessionToken,
  SESSION_COOKIE_NAME,
} from "@/lib/serverDb";
import { CreatePearlRequestSchema } from "@/lib/schemas";

interface RouteContext {
  params: { id: string };
}

/**
 * POST /api/projects/[id]/pearls
 * Adds a single saved spot (Pearl) to a trip folder.
 */
export async function POST(request: Request, { params }: RouteContext) {
  const token = cookies().get(SESSION_COOKIE_NAME)?.value;
  const user = getUserBySessionToken(token);
  if (!user) {
    return NextResponse.json({ error: "Not signed in." }, { status: 401 });
  }

  const body = await request.json().catch(() => null);
  const parsed = CreatePearlRequestSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: parsed.error.issues[0]?.message || "Invalid spot payload." },
      { status: 400 }
    );
  }

  const { editorLabel, ...pearlInput } = parsed.data;
  const result = addPearlForUser(user.id, params.id, pearlInput, editorLabel);
  if ("error" in result) {
    return NextResponse.json({ error: result.error }, { status: result.status });
  }

  return NextResponse.json(
    { pearl: result.pearl, version: result.project.version },
    { status: 201 }
  );
}
