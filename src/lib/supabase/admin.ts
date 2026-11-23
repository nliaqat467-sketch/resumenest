import "server-only";
import { createClient } from "@supabase/supabase-js";
import { supabaseConfig } from "@/lib/supabase/config";
import type { Database } from "@/types/database";

/**
 * Service-role client. BYPASSES Row Level Security — server use only, and only for
 * operations a user cannot do themselves (permanently deleting their auth account).
 * The key is read from SUPABASE_SERVICE_ROLE_KEY and is never sent to the browser.
 */
export function createSupabaseAdminClient() {
  const serviceKey = process.env.SUPABASE_SERVICE_ROLE_KEY;
  if (!supabaseConfig.url || !serviceKey) return null;
  return createClient<Database>(supabaseConfig.url, serviceKey, {
    auth: { persistSession: false, autoRefreshToken: false },
  });
}
