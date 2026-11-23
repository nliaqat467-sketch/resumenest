import "server-only";
import { createHmac, timingSafeEqual } from "node:crypto";

/** Constant-time comparison of two hex/ASCII strings. */
export function safeEqual(a: string, b: string): boolean {
  const x = Buffer.from(a);
  const y = Buffer.from(b);
  return x.length === y.length && timingSafeEqual(x, y);
}

export const hmacHex = (algorithm: "sha256" | "sha512", secret: string, data: string) => createHmac(algorithm, secret).update(data, "utf8").digest("hex");

/**
 * Stripe-Signature: "t=TIMESTAMP,v1=SIGNATURE[,v1=...]". Signature = HMAC-SHA256(secret, `${t}.${rawBody}`).
 * Rejects old timestamps (replay protection, default 5 minutes).
 */
export function verifyStripeSignature(rawBody: string, header: string | null, secret: string, toleranceSeconds = 300, now = Date.now()): boolean {
  if (!header || !secret) return false;
  const parts = header.split(",").map((p) => p.trim().split("="));
  const t = parts.find(([k]) => k === "t")?.[1];
  const signatures = parts.filter(([k]) => k === "v1").map(([, v]) => v ?? "");
  if (!t || !/^\d+$/.test(t) || !signatures.length) return false;
  if (Math.abs(now / 1000 - Number(t)) > toleranceSeconds) return false;
  const expected = hmacHex("sha256", secret, `${t}.${rawBody}`);
  return signatures.some((s) => safeEqual(s, expected));
}

/**
 * Safepay X-SFPY-SIGNATURE: HMAC-SHA512 (hex) of the request payload with the endpoint's shared secret.
 * Safepay's docs sign the JSON payload; we accept the exact raw body or its JSON form.
 * (Either way, the payment is ALSO confirmed directly with Safepay's API before anything changes.)
 */
export function verifySafepaySignature(rawBody: string, header: string | null, secret: string): boolean {
  if (!header || !secret) return false;
  const received = header.trim().toLowerCase();
  const candidates = [rawBody];
  try {
    candidates.push(JSON.stringify(JSON.parse(rawBody)));
  } catch {
    return false;
  }
  return candidates.some((body) => safeEqual(received, hmacHex("sha512", secret, body)));
}
