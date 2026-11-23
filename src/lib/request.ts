import "server-only";
import { headers } from "next/headers";
import { publicEnv } from "@/lib/env";

/** Best-effort client IP for rate limiting. */
export async function clientIp(): Promise<string> {
  const h = await headers();
  return h.get("x-forwarded-for")?.split(",")[0]?.trim() || h.get("x-real-ip") || "unknown";
}

/** Absolute site origin for email links and OAuth redirects. */
export async function siteOrigin(): Promise<string> {
  const h = await headers();
  const host = h.get("x-forwarded-host") ?? h.get("host");
  if (process.env.NEXT_PUBLIC_SITE_URL || !host) return publicEnv.siteUrl;
  const protocol = h.get("x-forwarded-proto") ?? (host.startsWith("localhost") ? "http" : "https");
  return `${protocol}://${host}`;
}
