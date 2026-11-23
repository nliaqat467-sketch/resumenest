import "server-only";
import { createServerClient } from "@supabase/ssr";
import { createClient as createPlainClient } from "@supabase/supabase-js";
import { cookies } from "next/headers";
import { REMEMBER_COOKIE, applyRememberPreference, isSupabaseConfigured, supabaseConfig } from "@/lib/supabase/config";
import type { Database } from "@/types/database";

/**
 * Supabase client for Server Components, Server Actions and Route Handlers.
 * It reads and writes the user's auth cookies, so every query runs as that user
 * and Row Level Security applies.
 */
export async function createSupabaseServerClient() {
  if (!isSupabaseConfigured) throw new Error("Supabase is not configured.");
  const cookieStore = await cookies();
  const remember = cookieStore.get(REMEMBER_COOKIE)?.value !== "0";

  return createServerClient<Database>(supabaseConfig.url, supabaseConfig.anonKey, {
    cookies: {
      getAll() {
        return cookieStore.getAll();
      },
      setAll(cookiesToSet) {
        try {
          for (const { name, value, options } of cookiesToSet) {
            cookieStore.set(name, value, applyRememberPreference(options, remember));
          }
        } catch {
          // Called from a Server Component (cookies are read-only there). The middleware refreshes them.
        }
      },
    },
  });
}

/**
 * A client that never touches cookies. Used to re-check a password
 * (e.g. before changing it or deleting the account) without changing the current session.
 */
export function createStatelessSupabaseClient() {
  return createPlainClient<Database>(supabaseConfig.url, supabaseConfig.anonKey, {
    auth: { persistSession: false, autoRefreshToken: false, detectSessionInUrl: false },
  });
}
