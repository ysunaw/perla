import { NextResponse } from "next/server";
import { cookies } from "next/headers";
import { revokeSessionToken, SESSION_COOKIE_NAME } from "@/lib/serverDb";

export async function POST() {
  const cookieStore = cookies();
  const token = cookieStore.get(SESSION_COOKIE_NAME)?.value;
  revokeSessionToken(token);

  const res = NextResponse.json({ ok: true });
  res.cookies.set(SESSION_COOKIE_NAME, "", {
    httpOnly: true,
    sameSite: "lax",
    path: "/",
    maxAge: 0,
  });
  return res;
}
