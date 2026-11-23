import "server-only";
import { currentPlanId } from "@/lib/data/plan";
import { cache } from "react";
import { resumeLimitFor } from "@/config/pricing";
import { requireAuthUser } from "@/lib/data/dashboard";
import { cleanDocument, cleanTitle, photoPrefixFor } from "@/lib/resume/validate";
import { supabaseConfig } from "@/lib/supabase/config";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import type { CloudResume, ResumeQuota } from "@/types/dashboard";
import type { ResumeRow } from "@/types/database";

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
export const isUuid = (value: unknown): value is string => typeof value === "string" && UUID.test(value);

const COLUMNS = "id, user_id, title, template_slug, design, data, version, created_at, updated_at";

/** Turns a database row into a safe document for the editor (bad or old data is repaired, never trusted). */
export function toCloudResume(row: ResumeRow): CloudResume | null {
  const doc = cleanDocument({ design: { ...row.design, templateSlug: row.template_slug }, data: row.data }, photoPrefixFor(supabaseConfig.url, row.user_id));
  if (!doc) return null;
  return { id: row.id, title: cleanTitle(row.title) ?? "Untitled CV", version: row.version, createdAt: row.created_at, updatedAt: row.updated_at, doc };
}

/** All CVs of the signed-in user, newest first (RLS limits the query to their own rows). */
export const getResumes = cache(async (): Promise<CloudResume[]> => {
  const user = await requireAuthUser("/dashboard/resumes");
  const supabase = await createSupabaseServerClient();
  const { data, error } = await supabase.from("resumes").select(COLUMNS).eq("user_id", user.id).order("updated_at", { ascending: false });
  if (error) throw new Error("Could not load your CVs.");
  return (data ?? []).map((row) => toCloudResume(row as ResumeRow)).filter((item): item is CloudResume => item !== null);
});

/** One CV, or null if it doesn't exist or isn't the user's. */
export async function getResume(id: string): Promise<CloudResume | null> {
  if (!isUuid(id)) return null;
  const user = await requireAuthUser(`/editor/${id}`);
  const supabase = await createSupabaseServerClient();
  const { data } = await supabase.from("resumes").select(COLUMNS).eq("id", id).eq("user_id", user.id).maybeSingle();
  return data ? toCloudResume(data as ResumeRow) : null;
}

export const getResumeQuota = cache(async (): Promise<ResumeQuota> => {
  const user = await requireAuthUser("/dashboard/resumes");
  const supabase = await createSupabaseServerClient();
  const [plan, resumes] = await Promise.all([currentPlanId(supabase), getResumes()]);
  return { used: resumes.length, limit: resumeLimitFor(plan), plan };
});
