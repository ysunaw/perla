import { NextResponse } from "next/server";
import { createUserAccount, SESSION_COOKIE_NAME } from "@/lib/serverDb";
import { CustomPlace, TravelProject } from "@/types/perla";
import { SignupRequestSchema } from "@/lib/schemas";
import { checkRateLimit, getClientIdentifier } from "@/lib/rateLimit";

export async function POST(request: Request) {
  try {
    const clientKey = `auth:signup:${getClientIdentifier(request)}`;
    const rl = checkRateLimit({ key: clientKey, limit: 10, windowMs: 60_000 });
    if (!rl.allowed) {
      return NextResponse.json(
        { error: "Too many sign-up attempts. Please wait a moment and try again." },
        {
          status: 429,
          headers: { "Retry-After": String(rl.retryAfterSeconds) },
        }
      );
    }

    const body = await request.json().catch(() => null);
    const parsed = SignupRequestSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        {
          error:
            parsed.error.issues[0]?.message ||
            "Email and password are required.",
        },
        { status: 400 }
      );
    }

    const result = createUserAccount({
      email: parsed.data.email,
      password: parsed.data.password,
      displayName: parsed.data.displayName,
      initialProjects: parsed.data.initialProjects as TravelProject[] | undefined,
      initialCustomPlaces: parsed.data.initialCustomPlaces as
        | CustomPlace[]
        | undefined,
    });

    if ("error" in result) {
      return NextResponse.json(
        { error: result.error },
        { status: result.status }
      );
    }

    const res = NextResponse.json(
      {
        user: result.user,
        backend: "server-db" as const,
      },
      { status: 201 }
    );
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
      {
        error:
          err instanceof Error ? err.message : "Could not create account.",
      },
      { status: 500 }
    );
  }
}
