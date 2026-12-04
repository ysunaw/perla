import { NextResponse } from "next/server";
import { createUserAccount, SESSION_COOKIE_NAME } from "@/lib/serverDb";
import { CustomPlace, TravelProject } from "@/types/perla";

export async function POST(request: Request) {
  try {
    const body = (await request.json().catch(() => null)) as {
      email?: string;
      password?: string;
      displayName?: string;
      initialProjects?: TravelProject[];
      initialCustomPlaces?: CustomPlace[];
    } | null;

    if (!body?.email || !body?.password) {
      return NextResponse.json(
        { error: "Email and password are required." },
        { status: 400 }
      );
    }

    const result = createUserAccount({
      email: body.email,
      password: body.password,
      displayName: body.displayName,
      initialProjects: body.initialProjects,
      initialCustomPlaces: body.initialCustomPlaces,
    });

    if ("error" in result) {
      return NextResponse.json(
        { error: result.error },
        { status: result.status }
      );
    }

    const res = NextResponse.json({
      user: result.user,
      backend: "server-db" as const,
    });
    res.cookies.set(SESSION_COOKIE_NAME, result.sessionToken, {
      httpOnly: true,
      sameSite: "lax",
      secure: process.env.NODE_ENV === "production",
      path: "/",
      maxAge: 60 * 60 * 24 * 30,
    });
    return res;
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "Could not create account." },
      { status: 500 }
    );
  }
}
