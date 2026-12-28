import { NextResponse } from "next/server";
import { getGeminiModel, isGeminiConfigured } from "@/lib/gemini";
import { getDatabaseStats } from "@/lib/serverDb";

export const dynamic = "force-dynamic";

/**
 * GET /api/health
 * Backend diagnostics & capability probe (AI mode, storage backend, uptime).
 */
export async function GET() {
  const hasSupabase = Boolean(
    process.env.NEXT_PUBLIC_SUPABASE_URL &&
      process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY
  );
  const dbStats = getDatabaseStats();

  return NextResponse.json({
    ok: true,
    service: "perla-api",
    timestamp: new Date().toISOString(),
    ai: {
      configured: isGeminiConfigured(),
      model: getGeminiModel(),
    },
    database: {
      backend: hasSupabase ? "supabase" : "server-db",
      writable: dbStats.writable,
      sharedTripsCount: dbStats.sharedTripsCount,
    },
  });
}
