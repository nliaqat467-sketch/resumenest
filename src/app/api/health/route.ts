import { NextResponse } from "next/server";
import { safeEqual } from "@/lib/payments/crypto";
import { readinessChecks } from "@/lib/ops/readiness";
import { isSupabaseConfigured, supabaseConfig } from "@/lib/supabase/config";

/**
 * GET /api/health — for uptime monitors. Public answer: { ok, database }.
 * With "Authorization: Bearer <CRON_SECRET>" and ?detail=1 it also lists the configuration checks
 * (yes/no only, never secret values).
 */
export const dynamic = "force-dynamic";

async function databaseReachable(): Promise<boolean> {
  if (!isSupabaseConfigured) return false;
  try {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 4000);
    const res = await fetch(`${supabaseConfig.url}/rest/v1/platform_settings?select=id&limit=1`, {
      headers: { apikey: supabaseConfig.anonKey, Authorization: `Bearer ${supabaseConfig.anonKey}` },
      cache: "no-store",
      signal: controller.signal,
    });
    clearTimeout(timer);
    return res.ok;
  } catch {
    return false;
  }
}

export async function GET(request: Request) {
  const database = await databaseReachable();
  const body: Record<string, unknown> = { ok: database, database, time: new Date().toISOString() };
  const secret = process.env.CRON_SECRET ?? "";
  const given = (request.headers.get("authorization") ?? "").replace(/^Bearer\s+/i, "");
  if (new URL(request.url).searchParams.get("detail") === "1" && secret.length >= 16 && safeEqual(given, secret)) {
    body.checks = readinessChecks();
  }
  return NextResponse.json(body, { status: database ? 200 : 503, headers: { "Cache-Control": "no-store" } });
}
