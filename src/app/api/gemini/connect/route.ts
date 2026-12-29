import { NextResponse } from "next/server";
import {
  clearLocalGeminiApiKey,
  getGeminiApiKey,
  getGeminiModel,
  isGeminiConfigured,
  saveLocalGeminiApiKey,
  testGeminiConnection,
} from "@/lib/gemini";

function maskKey(key?: string): string | null {
  if (!key || key.length < 8) return null;
  return `${key.slice(0, 6)}••••${key.slice(-4)}`;
}

export async function GET() {
  const key = getGeminiApiKey();
  return NextResponse.json({
    configured: isGeminiConfigured(),
    model: getGeminiModel(),
    maskedKey: maskKey(key),
  });
}

export async function POST(request: Request) {
  try {
    const body = (await request.json().catch(() => null)) as {
      apiKey?: string;
    } | null;

    const apiKey = body?.apiKey?.trim();
    if (!apiKey || apiKey.length < 15) {
      return NextResponse.json(
        { error: "Please paste a valid Google AI Studio Gemini API key." },
        { status: 400 }
      );
    }

    // Verify the key live against gemini-4-hydrogen via the Interactions API
    const check = await testGeminiConnection(apiKey);
    if (!check.ok) {
      return NextResponse.json(
        {
          error: `Could not verify API key: ${check.error}`,
        },
        { status: 401 }
      );
    }

    const savedToDisk = saveLocalGeminiApiKey(apiKey, check.model);
    return NextResponse.json({
      ok: true,
      configured: true,
      model: check.model,
      maskedKey: maskKey(apiKey),
      savedToEnvLocal: savedToDisk,
    });
  } catch (err) {
    return NextResponse.json(
      {
        error:
          err instanceof Error
            ? err.message
            : "Could not connect Google Gemini API.",
      },
      { status: 500 }
    );
  }
}

export async function DELETE() {
  clearLocalGeminiApiKey();
  return NextResponse.json({
    ok: true,
    configured: false,
    model: getGeminiModel(),
  });
}
