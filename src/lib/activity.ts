import "server-only";
import type { SupabaseClient } from "@supabase/supabase-js";
import type { ActivityType, Database } from "@/types/database";

/**
 * Adds a row to the user's activity log. Runs as the signed-in user (RLS checks user_id).
 * Logging never breaks the main action: failures are ignored.
 */
export async function logActivity(
  supabase: SupabaseClient<Database>,
  userId: string,
  type: Exclude<ActivityType, "account_created">,
  description: string,
) {
  try {
    await supabase.from("user_activity").insert({ user_id: userId, activity_type: type, description: description.slice(0, 500) });
  } catch {
    // ignore
  }
}
