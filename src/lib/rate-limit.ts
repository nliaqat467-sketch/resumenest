/**
 * Simple sliding-window rate limiter kept in server memory.
 *
 * It slows down brute-force and spam on sensitive actions (login, sign-up, password reset…).
 * Supabase Auth also applies its own rate limits on top of this.
 * Note: memory is per server instance. For multiple instances, swap the Map for Redis/Upstash
 * behind the same `rateLimit()` function.
 */

const buckets = new Map<string, number[]>();
const MAX_KEYS = 10_000;

export interface RateLimitResult {
  ok: boolean;
  retryAfterSeconds: number;
}

export function rateLimit(key: string, limit: number, windowMs: number, now = Date.now()): RateLimitResult {
  const hits = (buckets.get(key) ?? []).filter((time) => now - time < windowMs);
  if (hits.length >= limit) {
    buckets.set(key, hits);
    return { ok: false, retryAfterSeconds: Math.ceil((windowMs - (now - hits[0])) / 1000) };
  }
  hits.push(now);
  buckets.set(key, hits);
  if (buckets.size > MAX_KEYS) {
    // Drop the oldest keys so memory stays bounded.
    for (const oldKey of [...buckets.keys()].slice(0, buckets.size - MAX_KEYS)) buckets.delete(oldKey);
  }
  return { ok: true, retryAfterSeconds: 0 };
}

export const LIMITS = {
  login: { limit: 8, windowMs: 10 * 60_000 },
  register: { limit: 5, windowMs: 60 * 60_000 },
  passwordReset: { limit: 5, windowMs: 60 * 60_000 },
  resendVerification: { limit: 3, windowMs: 10 * 60_000 },
  changePassword: { limit: 5, windowMs: 15 * 60_000 },
  deleteAccount: { limit: 3, windowMs: 60 * 60_000 },
  avatar: { limit: 10, windowMs: 10 * 60_000 },
  export: { limit: 5, windowMs: 60 * 60_000 },
  profile: { limit: 30, windowMs: 10 * 60_000 },
} as const;

export function rateLimitMessage(seconds: number) {
  const minutes = Math.ceil(seconds / 60);
  return `Too many attempts. Please wait ${minutes > 1 ? `${minutes} minutes` : "a minute"} and try again.`;
}

/** Testing helper. */
export function resetRateLimits() {
  buckets.clear();
}
