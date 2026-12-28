import { NextResponse } from "next/server";
import { cookies } from "next/headers";
import {
  deleteCustomPlaceForUser,
  getUserBySessionToken,
  SESSION_COOKIE_NAME,
} from "@/lib/serverDb";

interface RouteContext {
  params: { id: string };
}

export async function DELETE(_request: Request, { params }: RouteContext) {
  const token = cookies().get(SESSION_COOKIE_NAME)?.value;
  const user = getUserBySessionToken(token);
  if (!user) {
    return NextResponse.json({ error: "Not signed in." }, { status: 401 });
  }

  const removed = deleteCustomPlaceForUser(user.id, params.id);
  if (!removed) {
    return NextResponse.json({ error: "Custom place not found." }, { status: 404 });
  }

  return NextResponse.json({ ok: true, id: params.id });
}
