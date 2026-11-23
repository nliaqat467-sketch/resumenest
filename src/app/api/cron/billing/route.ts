import { NextResponse } from "next/server";
import { safeEqual } from "@/lib/payments/crypto";
import { runHousekeeping } from "@/lib/payments/service";

/**
 * GET /api/cron/billing — daily housekeeping: switch scheduled plans, expire ended plans, close old checkouts.
 * Needs "Authorization: Bearer <CRON_SECRET>". (Access is also checked live on every request,
 * so a missed run never gives anyone extra time — it only tidies the stored status.)
 */
export const dynamic = "force-dynamic";

export async function GET(request: Request) {
  const secret = process.env.CRON_SECRET ?? "";
  const given = (request.headers.get("authorization") ?? "").replace(/^Bearer\s+/i, "");
  if (secret.length < 16 || !safeEqual(given, secret)) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  try {
    return NextResponse.json({ ok: true, ...(await runHousekeeping()) });
  } catch (error) {
    console.error("[billing cron]", error);
    return NextResponse.json({ error: "Failed" }, { status: 500 });
  }
}
