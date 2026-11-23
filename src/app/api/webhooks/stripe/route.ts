import { NextResponse } from "next/server";
import { stripeConfig } from "@/lib/payments/config";
import { verifyStripeSignature } from "@/lib/payments/crypto";
import { handleStripeEvent } from "@/lib/payments/service";

/**
 * POST /api/webhooks/stripe
 * 1. Verify the Stripe-Signature header against the raw body (rejects forged / replayed events).
 * 2. Skip events already processed (same event id).
 * 3. Re-fetch every object from Stripe before changing anything.
 * Errors return 500 so Stripe retries later.
 */
export const dynamic = "force-dynamic";

export async function POST(request: Request) {
  const config = stripeConfig();
  if (!config.configured) return NextResponse.json({ error: "Stripe is not configured" }, { status: 503 });
  const raw = await request.text();
  if (raw.length > 1_000_000) return NextResponse.json({ error: "Too large" }, { status: 413 });
  if (!verifyStripeSignature(raw, request.headers.get("stripe-signature"), config.webhookSecret)) {
    return NextResponse.json({ error: "Invalid signature" }, { status: 400 });
  }
  let event: { id?: string; type?: string; livemode?: boolean; data?: { object?: { id?: string } } };
  try {
    event = JSON.parse(raw);
  } catch {
    return NextResponse.json({ error: "Invalid JSON" }, { status: 400 });
  }
  if (!event.id || !event.type) return NextResponse.json({ error: "Invalid event" }, { status: 400 });
  // A test-mode event must never change anything in live mode, and the reverse.
  if (Boolean(event.livemode) !== (config.mode === "live")) return NextResponse.json({ received: true, result: "wrong_mode" });
  try {
    const result = await handleStripeEvent({ id: event.id, type: event.type, data: event.data });
    return NextResponse.json({ received: true, result });
  } catch (error) {
    console.error("[stripe webhook]", event.type, error);
    return NextResponse.json({ error: "Processing failed" }, { status: 500 });
  }
}
