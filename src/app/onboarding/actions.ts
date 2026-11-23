"use server";

import { redirect } from "next/navigation";
import { logActivity } from "@/lib/activity";
import { setFlash } from "@/lib/flash";
import type { ActionState } from "@/lib/flash-shared";
import { SETUP_MESSAGE, isSupabaseConfigured } from "@/lib/supabase/config";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import { getTemplateBySlug } from "@/config/templates";
import { formText, validateOptionalText } from "@/lib/validation";
import type { CareerLevel, CvStyle } from "@/types/database";

const CAREER_LEVELS: CareerLevel[] = ["student", "fresh_graduate", "experienced", "freelancer", "career_changer"];
const CV_STYLES: CvStyle[] = ["modern", "minimalist", "creative", "corporate", "executive"];

/** Saves onboarding answers (all optional) and marks onboarding complete. */
export async function completeOnboardingAction(_prev: ActionState, formData: FormData): Promise<ActionState> {
  if (!isSupabaseConfigured) return { ok: false, message: SETUP_MESSAGE };

  const careerLevel = formText(formData, "careerLevel");
  const targetJobTitle = formText(formData, "targetJobTitle").trim();
  const style = formText(formData, "cvStyle");

  if (careerLevel && !CAREER_LEVELS.includes(careerLevel as CareerLevel)) return { ok: false, message: "Please choose a valid career level." };
  if (style && !CV_STYLES.includes(style as CvStyle)) return { ok: false, message: "Please choose a valid CV style." };
  const titleError = validateOptionalText(targetJobTitle, "Job title");
  if (titleError) return { ok: false, message: titleError };

  const supabase = await createSupabaseServerClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) redirect("/login?next=/onboarding");

  const { error } = await supabase
    .from("user_onboarding")
    .update({
      completed: true,
      career_level: (careerLevel || null) as CareerLevel | null,
      target_job_title: targetJobTitle || null,
      preferred_cv_style: (style || null) as CvStyle | null,
      completed_at: new Date().toISOString(),
    })
    .eq("user_id", user.id);

  if (error) return { ok: false, message: "We couldn't save your answers. Please try again." };

  await logActivity(supabase, user.id, "onboarding_completed", targetJobTitle ? `Set up profile for: ${targetJobTitle}` : "Finished account setup.");
  const pending = getTemplateBySlug(user.user_metadata?.pending_template as string | undefined);
  if (pending) {
    await setFlash({ type: "success", message: `You're all set. Confirm ${pending.name} as your template.` });
    redirect(`/templates/${pending.slug}?intent=select`);
  }
  await setFlash({ type: "success", message: "You're all set. Welcome to your dashboard!" });
  redirect("/dashboard");
}
