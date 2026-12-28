import { NextResponse } from "next/server";
import { cookies } from "next/headers";
import {
  createProjectForUser,
  getUserBySessionToken,
  getUserWorkspaceData,
  SESSION_COOKIE_NAME,
} from "@/lib/serverDb";
import { CreateProjectRequestSchema } from "@/lib/schemas";

/**
 * GET /api/projects
 * Returns the authenticated user's owned & joined collaborative travel projects.
 */
export async function GET() {
  const token = cookies().get(SESSION_COOKIE_NAME)?.value;
  const user = getUserBySessionToken(token);
  if (!user) {
    return NextResponse.json({ error: "Not signed in." }, { status: 401 });
  }

  const { projects } = getUserWorkspaceData(user.id);
  return NextResponse.json({ projects, count: projects.length });
}

/**
 * POST /api/projects
 * Creates a new travel project folder for the authenticated user.
 */
export async function POST(request: Request) {
  const token = cookies().get(SESSION_COOKIE_NAME)?.value;
  const user = getUserBySessionToken(token);
  if (!user) {
    return NextResponse.json({ error: "Not signed in." }, { status: 401 });
  }

  const body = await request.json().catch(() => null);
  const parsed = CreateProjectRequestSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: parsed.error.issues[0]?.message || "Invalid trip folder payload." },
      { status: 400 }
    );
  }

  const project = createProjectForUser(user.id, parsed.data);
  return NextResponse.json({ project }, { status: 201 });
}
