import { NextResponse } from "next/server";
import { cookies } from "next/headers";
import {
  addCustomPlaceForUser,
  getCustomPlacesForUser,
  getUserBySessionToken,
  SESSION_COOKIE_NAME,
} from "@/lib/serverDb";
import { CreateCustomPlaceRequestSchema } from "@/lib/schemas";

export async function GET() {
  const token = cookies().get(SESSION_COOKIE_NAME)?.value;
  const user = getUserBySessionToken(token);
  if (!user) {
    return NextResponse.json({ error: "Not signed in." }, { status: 401 });
  }

  const places = getCustomPlacesForUser(user.id);
  return NextResponse.json({ places, count: places.length });
}

export async function POST(request: Request) {
  const token = cookies().get(SESSION_COOKIE_NAME)?.value;
  const user = getUserBySessionToken(token);
  if (!user) {
    return NextResponse.json({ error: "Not signed in." }, { status: 401 });
  }

  const body = await request.json().catch(() => null);
  const parsed = CreateCustomPlaceRequestSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: parsed.error.issues[0]?.message || "Invalid custom place." },
      { status: 400 }
    );
  }

  const place = addCustomPlaceForUser(user.id, parsed.data);
  return NextResponse.json({ place }, { status: 201 });
}
