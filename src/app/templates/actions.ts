"use server";

import { currentPlanId } from "@/lib/data/plan";
import { revalidatePath } from "next/cache";
import { fontPairingKeys } from "@/config/fonts";
import { canUseTemplate, getTemplateBySlug } from "@/config/templates";
import { logActivity } from "@/lib/activity";
import type { ActionState } from "@/lib/flash-shared";
import { rateLimit, rateLimitMessage } from "@/lib/rate-limit";
import { SETUP_MESSAGE, isSupabaseConfigured } from "@/lib/supabase/config";
import { createSupabaseServerClient } from "@/lib/supabase/server";

export interface TemplateChoice {
  slug: string;
  accent?: string;
  fontPairing?: string;
  textScale?: number;
  showPhoto?: boolean;
}

const TEXT_SCALES = [0.9, 1, 1.1];

/**
 * Saves the template (and style choices) the user wants to build their CV with.
 * Result codes: "auth_required" (visitor), "premium_required" (free plan + premium template).
 * Premium access is checked here AND enforced by the database trigger.
 */
export async function selectTemplateAction(choice: TemplateChoice): Promise<ActionState> {
  const template = getTemplateBySlug(choice.slug);
  if (!template) return { ok: false, message: "This template isn't available." };
  if (!isSupabaseConfigured) return { ok: false, code: "setup", message: SETUP_MESSAGE };

  const supabase = await createSupabaseServerClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return { ok: false, code: "auth_required", message: "Create a free account or log in to save your template." };

  const limit = rateLimit(`select-template:${user.id}`, 30, 10 * 60_000);
  if (!limit.ok) return { ok: false, message: rateLimitMessage(limit.retryAfterSeconds) };

  const plan = await currentPlanId(supabase);
  if (!canUseTemplate(template, plan)) {
    return { ok: false, code: "premium_required", message: `${template.name} is a Premium template.` };
  }

  // Only accept known values for style choices.
  const accent = choice.accent && /^#[0-9a-fA-F]{6}$/.test(choice.accent) ? choice.accent : template.accents[0];
  const fontPairing = choice.fontPairing && (fontPairingKeys as string[]).includes(choice.fontPairing) ? choice.fontPairing : template.pairing;
  const textScale = TEXT_SCALES.includes(Number(choice.textScale)) ? Number(choice.textScale) : 1;
  const showPhoto = template.supportsPhoto ? choice.showPhoto !== false : false;

  const { error } = await supabase
    .from("user_template_selections")
    .upsert(
      { user_id: user.id, template_slug: template.slug, accent, font_pairing: fontPairing, text_scale: textScale, show_photo: showPhoto },
      { onConflict: "user_id" },
    );
  if (error) {
    if (/premium_required/.test(error.message)) return { ok: false, code: "premium_required", message: `${template.name} is a Premium template.` };
    return { ok: false, message: "We couldn't save your template. Please try again." };
  }

  // A template chosen before sign-up has now been saved: clear the reminder.
  if (user.user_metadata?.pending_template) await supabase.auth.updateUser({ data: { pending_template: null } });

  await logActivity(supabase, user.id, "template_selected", `Selected the ${template.name} template.`);
  revalidatePath("/dashboard", "layout");
  revalidatePath("/templates", "layout");
  return { ok: true, message: `${template.name} is now your template.` };
}

/** Removes the user's current template choice. */
export async function clearTemplateSelectionAction(): Promise<ActionState> {
  if (!isSupabaseConfigured) return { ok: false, code: "setup", message: SETUP_MESSAGE };
  const supabase = await createSupabaseServerClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return { ok: false, code: "auth_required" };
  await supabase.from("user_template_selections").delete().eq("user_id", user.id);
  revalidatePath("/dashboard", "layout");
  return { ok: true, message: "Template choice cleared." };
}
