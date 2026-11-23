import { NextResponse } from "next/server";
import { logActivity } from "@/lib/activity";
import { LIMITS, rateLimit } from "@/lib/rate-limit";
import { isSupabaseConfigured } from "@/lib/supabase/config";
import { createSupabaseServerClient } from "@/lib/supabase/server";

/** GET /api/account/export — downloads the signed-in user's own data as JSON (RLS-limited). */
export async function GET() {
  if (!isSupabaseConfigured) return NextResponse.json({ error: "Not configured" }, { status: 503 });
  const supabase = await createSupabaseServerClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const limit = rateLimit(`export:${user.id}`, LIMITS.export.limit, LIMITS.export.windowMs);
  if (!limit.ok) return NextResponse.json({ error: "Too many requests" }, { status: 429, headers: { "Retry-After": String(limit.retryAfterSeconds) } });

  const [profile, preferences, onboarding, subscription, activity, savedTemplates, resumes, selection] = await Promise.all([
    supabase.from("profiles").select("*").eq("id", user.id).maybeSingle(),
    supabase.from("user_preferences").select("*").eq("user_id", user.id).maybeSingle(),
    supabase.from("user_onboarding").select("*").eq("user_id", user.id).maybeSingle(),
    supabase.from("subscriptions").select("plan, status, current_period_end, created_at").eq("user_id", user.id).maybeSingle(),
    supabase.from("user_activity").select("activity_type, description, created_at").eq("user_id", user.id).order("created_at", { ascending: false }),
    supabase.from("saved_templates").select("template_slug, created_at").eq("user_id", user.id),
    supabase.from("resumes").select("id, title, template_slug, design, data, version, created_at, updated_at").eq("user_id", user.id).order("updated_at", { ascending: false }),
    supabase.from("user_template_selections").select("*").eq("user_id", user.id).maybeSingle(),
  ]);

  await logActivity(supabase, user.id, "data_exported", "Downloaded a copy of account data.");

  const body = {
    exported_at: new Date().toISOString(),
    account: { id: user.id, email: user.email, created_at: user.created_at, email_verified: Boolean(user.email_confirmed_at) },
    profile: profile.data,
    preferences: preferences.data,
    onboarding: onboarding.data,
    subscription: subscription.data,
    saved_templates: savedTemplates.data ?? [],
    template_selection: selection.data,
    resumes: resumes.data ?? [],
    activity: activity.data ?? [],
  };

  return new NextResponse(JSON.stringify(body, null, 2), {
    headers: {
      "Content-Type": "application/json; charset=utf-8",
      "Content-Disposition": `attachment; filename="resumenest-data-${new Date().toISOString().slice(0, 10)}.json"`,
      "Cache-Control": "no-store",
    },
  });
}
