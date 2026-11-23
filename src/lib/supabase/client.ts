"use client";

import { createBrowserClient } from "@supabase/ssr";
import { isSupabaseConfigured, supabaseConfig } from "@/lib/supabase/config";
import type { Database } from "@/types/database";

let client: ReturnType<typeof createBrowserClient<Database>> | null = null;

/** Browser Supabase client (anon key only). Returns null when Supabase is not configured. */
export function getBrowserSupabase() {
  if (!isSupabaseConfigured) return null;
  client ??= createBrowserClient<Database>(supabaseConfig.url, supabaseConfig.anonKey);
  return client;
}
