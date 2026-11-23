import { publicEnv } from "@/lib/env";

/** Supabase connection settings (public values only). */
export const supabaseConfig = {
  url: publicEnv.supabaseUrl,
  anonKey: publicEnv.supabaseAnonKey,
} as const;

/** False until NEXT_PUBLIC_SUPABASE_URL and NEXT_PUBLIC_SUPABASE_ANON_KEY are set. */
export const isSupabaseConfigured = Boolean(supabaseConfig.url && supabaseConfig.anonKey);

export const SETUP_MESSAGE =
  "Sign-in isn't set up yet. Add your Supabase keys to .env.local (see SETUP-PHASE-3.md) and restart the server.";

/**
 * "Remember me": when this cookie is "0", auth cookies are written as session cookies
 * (deleted when the browser closes) instead of long-lived cookies.
 */
export const REMEMBER_COOKIE = "cs-remember";

type CookieOptions = { maxAge?: number; expires?: Date; [key: string]: unknown };

export function applyRememberPreference<T extends CookieOptions>(options: T, remember: boolean): T {
  if (remember) return options;
  const { maxAge: _maxAge, expires: _expires, ...rest } = options;
  return rest as T;
}
