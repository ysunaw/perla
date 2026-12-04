import { NextResponse } from "next/server";
import { cookies } from "next/headers";
import {
  getUserBySessionToken,
  getUserWorkspaceData,
  saveUserWorkspaceData,
  SESSION_COOKIE_NAME,
} from "@/lib/serverDb";
import { CustomPlace, TravelProject } from "@/types/perla";

export async function GET() {
  const cookieStore = cookies();
  const token = cookieStore.get(SESSION_COOKIE_NAME)?.value;
  const user = getUserBySessionToken(token);

  if (!user) {
    return NextResponse.json({ error: "Not signed in." }, { status: 401 });
  }

  const data = getUserWorkspaceData(user.id);
  return NextResponse.json({
    ...data,
    user,
    backend: "server-db" as const,
  });
}

export async function PUT(request: Request) {
  const cookieStore = cookies();
  const token = cookieStore.get(SESSION_COOKIE_NAME)?.value;
  const user = getUserBySessionToken(token);

  if (!user) {
    return NextResponse.json({ error: "Not signed in." }, { status: 401 });
  }

  const body = (await request.json().catch(() => null)) as {
    projects?: TravelProject[];
    customPlaces?: CustomPlace[];
  } | null;

  if (!body || (!Array.isArray(body.projects) && !Array.isArray(body.customPlaces))) {
    return NextResponse.json(
      { error: "Provide projects or customPlaces array to save." },
      { status: 400 }
    );
  }

  const saved = saveUserWorkspaceData(user.id, {
    projects: body.projects,
    customPlaces: body.customPlaces,
  });

  return NextResponse.json({
    ...saved,
    backend: "server-db" as const,
  });
}
