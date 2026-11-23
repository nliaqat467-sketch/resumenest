import { NextResponse } from "next/server";
import { safepayConfig } from "@/lib/payments/config";
import { verifySafepaySignature } from "@/lib/payments/crypto";
import { handleSafepayEvent } from "@/lib/payments/service";

/**
 * POST /api/webhooks/safepay
 * 1. Verify X-SFPY-SIGNATURE (HMAC-SHA512 with the endpoint's shared secret).
 * 2. Skip events already processed.
 * 3. Confirm the tracker's status with Safepay's API before changing anything.
 */
export const dynamic = "force-dynamic";

export async function POST(request: Request) {
  const config = safepayConfig();
  if (!config.configured) return NextResponse.json({ error: "Safepay is not configured" }, { status: 503 });
  const raw = await request.text();
  if (raw.length > 1_000_000) return NextResponse.json({ error: "Too large" }, { status: 413 });
  if (!verifySafepaySignature(raw, request.headers.get("x-sfpy-signature"), config.webhookSecret)) {
    return NextResponse.json({ error: "Invalid signature" }, { status: 400 });
  }
  try {
    const result = await handleSafepayEvent(raw);
    return NextResponse.json({ received: true, result });
  } catch (error) {
    console.error("[safepay webhook]", error);
    return NextResponse.json({ error: "Processing failed" }, { status: 500 });
  }
}
