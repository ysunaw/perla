import { NextResponse } from "next/server";
import { authenticateUser, SESSION_COOKIE_NAME } from "@/lib/serverDb";
import { LoginRequestSchema } from "@/lib/schemas";
import { checkRateLimit, getClientIdentifier } from "@/lib/rateLimit";

export async function POST(request: Request) {
  try {
    const clientKey = `auth:login:${getClientIdentifier(request)}`;
    const rl = checkRateLimit({ key: clientKey, limit: 15, windowMs: 60_000 });
    if (!rl.allowed) {
      return NextResponse.json(
        { error: "Too many sign-in attempts. Please wait a moment and try again." },
        {
          status: 429,
          headers: { "Retry-After": String(rl.retryAfterSeconds) },
        }
      );
    }

    const body = await request.json().catch(() => null);
    const parsed = LoginRequestSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message || "Email and password are required." },
        { status: 400 }
      );
    }

    const result = authenticateUser({
      email: parsed.data.email,
      password: parsed.data.password,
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
      { error: err instanceof Error ? err.message : "Could not sign in." },
      { status: 500 }
    );
  }
}
