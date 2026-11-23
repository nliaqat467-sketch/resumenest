import "server-only";
import { isAiConfigured } from "@/lib/ai/config";
import { getAuthUser, getDashboardUser, requireAuthUser } from "@/lib/data/dashboard";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import type { CoverLetterRow } from "@/types/database";
import type { CoverLetterTemplate } from "@/types/platform";
import type { AiStatus, EditorAiStatus } from "@/types/dashboard";

export type { AiStatus } from "@/types/dashboard";

export async function getAiStatus(): Promise<AiStatus> {
  const user = await getDashboardUser();
  return { configured: isAiConfigured(), plan: user.plan };
}

export async function getCoverLetters(): Promise<CoverLetterRow[]> {
  const user = await requireAuthUser("/dashboard/cover-letters");
  const supabase = await createSupabaseServerClient();
  const { data } = await supabase.from("cover_letters").select("*").eq("user_id", user.id).order("updated_at", { ascending: false });
  return (data ?? []) as CoverLetterRow[];
}

/** For the editor: works for visitors too (they're asked to log in before using AI). */
export async function getEditorAiStatus(): Promise<EditorAiStatus> {
  const configured = isAiConfigured();
  const user = await getAuthUser();
  if (!user) return { configured, signedIn: false, plan: "free" };
  const status = await getAiStatus();
  return { configured, signedIn: true, plan: status.plan };
}

/** Cover letter starting points managed in Admin → Templates. */
export async function getCoverLetterTemplates(): Promise<CoverLetterTemplate[]> {
  await requireAuthUser("/dashboard/cover-letters");
  const supabase = await createSupabaseServerClient();
  const { data } = await supabase.from("cover_letter_templates").select("*").eq("is_active", true).order("sort_order");
  return (data ?? []) as CoverLetterTemplate[];
}
