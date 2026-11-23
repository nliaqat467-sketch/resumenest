import "server-only";
import { currentPlanId } from "@/lib/data/plan";
import { tierOf } from "@/config/pricing";
import { cache } from "react";
import { isSupabaseConfigured } from "@/lib/supabase/config";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import type { LibraryViewer, TemplateSelection } from "@/types/dashboard";
import type { CvStyle } from "@/types/database";

const styleToCategory: Record<CvStyle, string> = {
  modern: "Modern",
  minimalist: "Minimal",
  creative: "Creative",
  corporate: "Corporate",
  executive: "Executive",
};

/** Anonymous popularity counts (selections + saves). Empty when Supabase isn't configured. */
export const getTemplatePopularity = cache(async (): Promise<Record<string, number>> => {
  if (!isSupabaseConfigured) return {};
  try {
    const supabase = await createSupabaseServerClient();
    const { data } = await supabase.rpc("template_popularity");
    return Object.fromEntries((data ?? []).map((row) => [row.template_slug, Number(row.score)]));
  } catch {
    return {};
  }
});

/** Signed-in state, plan, current selection and onboarding style. Works for visitors too. */
export const getLibraryViewer = cache(async (): Promise<LibraryViewer> => {
  const guest: LibraryViewer = { signedIn: false, plan: "free", selection: null, preferredCategory: null };
  if (!isSupabaseConfigured) return guest;
  const supabase = await createSupabaseServerClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return guest;

  const [paid, { data: selection }, { data: onboarding }] = await Promise.all([
    currentPlanId(supabase),
    supabase.from("user_template_selections").select("*").eq("user_id", user.id).maybeSingle(),
    supabase.from("user_onboarding").select("preferred_cv_style").eq("user_id", user.id).maybeSingle(),
  ]);

  return {
    signedIn: true,
    plan: tierOf(paid),
    selection: selection ? toSelection(selection) : null,
    preferredCategory: onboarding?.preferred_cv_style ? styleToCategory[onboarding.preferred_cv_style] : null,
  };
});

function toSelection(row: { template_slug: string; accent: string | null; font_pairing: string | null; text_scale: number; show_photo: boolean; selected_at: string }): TemplateSelection {
  return {
    templateSlug: row.template_slug,
    accent: row.accent,
    fontPairing: row.font_pairing,
    textScale: Number(row.text_scale),
    showPhoto: row.show_photo,
    selectedAt: row.selected_at,
  };
}
