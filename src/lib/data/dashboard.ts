import "server-only";
import { currentPlanId } from "@/lib/data/plan";
import { redirect } from "next/navigation";
import { planName, tierOf } from "@/config/pricing";
import { cache } from "react";
import { isSupabaseConfigured } from "@/lib/supabase/config";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import type { ActivityItem, DashboardUser, OnboardingInfo, UserPreferences } from "@/types/dashboard";

/**
 * Server-side data access for the dashboard. Every function re-checks the session
 * with supabase.auth.getUser() (verified by Supabase), and every query runs under RLS.
 */

export const getAuthUser = cache(async () => {
  if (!isSupabaseConfigured) return null;
  const supabase = await createSupabaseServerClient();
  const { data } = await supabase.auth.getUser();
  return data.user ?? null;
});

/** Suspended accounts (Admin → Users) can't use the app. */
export const getAccountStatus = cache(async (userId: string) => {
  const supabase = await createSupabaseServerClient();
  const { data } = await supabase.from("profiles").select("account_status").eq("id", userId).maybeSingle();
  return (data as { account_status?: string } | null)?.account_status ?? "active";
});

/** Use in every private page/layout: never rely on the middleware alone. */
export async function requireAuthUser(next = "/dashboard") {
  const user = await getAuthUser();
  if (!user) redirect(`/login?next=${encodeURIComponent(next)}`);
  if ((await getAccountStatus(user.id)) === "suspended") redirect("/auth/suspended");
  return user;
}

export const getDashboardUser = cache(async (): Promise<DashboardUser> => {
  const user = await requireAuthUser();
  const supabase = await createSupabaseServerClient();
  const [{ data: profile }, currentPlan, { data: downloadsLeft }, { data: adminRole }] = await Promise.all([
    supabase.from("profiles").select("full_name, email, avatar_url, country").eq("id", user.id).maybeSingle(),
    currentPlanId(supabase),
    supabase.rpc("pdf_downloads_left"),
    supabase.rpc("admin_role"),
  ]);

  const planId = currentPlan;
  const fullName = profile?.full_name?.trim() || (user.user_metadata?.full_name as string | undefined) || user.email?.split("@")[0] || "there";
  const providers = (user.app_metadata?.providers as string[] | undefined) ?? [user.app_metadata?.provider ?? "email"];

  return {
    id: user.id,
    email: user.email ?? profile?.email ?? "",
    fullName,
    firstName: fullName.split(" ")[0],
    avatarUrl: profile?.avatar_url ?? null,
    country: profile?.country ?? null,
    emailVerified: Boolean(user.email_confirmed_at),
    providers,
    hasPassword: providers.includes("email"),
    createdAt: user.created_at,
    lastSignInAt: user.last_sign_in_at ?? null,
    // A canceled / unpaid subscription counts as Free. `plan` is the tier; planId/planName the exact plan.
    plan: tierOf(planId),
    planId,
    planName: planName(planId),
    pdfDownloadsLeft: typeof downloadsLeft === "number" ? downloadsLeft : null,
    isAdmin: adminRole === "support" || adminRole === "admin" || adminRole === "super_admin",
    pendingEmail: user.new_email ?? null,
  };
});

export async function getRecentActivity(limit = 8): Promise<ActivityItem[]> {
  const user = await requireAuthUser();
  const supabase = await createSupabaseServerClient();
  const { data } = await supabase
    .from("user_activity")
    .select("id, activity_type, description, created_at")
    .eq("user_id", user.id)
    .order("created_at", { ascending: false })
    .limit(limit);
  return (data ?? []).map((row) => ({ id: row.id, type: row.activity_type, description: row.description, createdAt: row.created_at }));
}

export async function getPreferences(): Promise<UserPreferences> {
  const user = await requireAuthUser();
  const supabase = await createSupabaseServerClient();
  const { data } = await supabase.from("user_preferences").select("preferred_language, preferred_theme, preferred_currency").eq("user_id", user.id).maybeSingle();
  return {
    language: data?.preferred_language ?? "en",
    theme: data?.preferred_theme ?? "system",
    currency: data?.preferred_currency ?? "USD",
  };
}

export const getOnboarding = cache(async (): Promise<OnboardingInfo> => {
  const user = await requireAuthUser();
  const supabase = await createSupabaseServerClient();
  const { data } = await supabase
    .from("user_onboarding")
    .select("completed, career_level, target_job_title, preferred_cv_style")
    .eq("user_id", user.id)
    .maybeSingle();
  return {
    completed: data?.completed ?? false,
    careerLevel: data?.career_level ?? null,
    targetJobTitle: data?.target_job_title ?? null,
    preferredCvStyle: data?.preferred_cv_style ?? null,
  };
});

export async function getSavedTemplateSlugs(): Promise<string[]> {
  const user = await requireAuthUser();
  const supabase = await createSupabaseServerClient();
  const { data } = await supabase.from("saved_templates").select("template_slug").eq("user_id", user.id).order("created_at", { ascending: false });
  return (data ?? []).map((row) => row.template_slug);
}
