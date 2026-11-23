"use server";

import { currentPlanId } from "@/lib/data/plan";
import { revalidatePath } from "next/cache";
import { aiFeaturePlan, canUseAiFeature, planName, type AiFeature } from "@/config/pricing";
import { getTemplateBySlug, resumeTemplates } from "@/config/templates";
import { AiError, extractJson, generateText, type AiUsage } from "@/lib/ai/client";
import { getPlatformSettings } from "@/lib/platform/load";
import { AI_SETUP_MESSAGE, isAiConfigured } from "@/lib/ai/config";
import {
  SYSTEM,
  atsPrompt,
  coverLetterPrompt,
  draftPrompt,
  experiencePrompt,
  improvePrompt,
  parseAts,
  parseBullets,
  parseCoverLetter,
  parseDraft,
  parseImproved,
  parseSkills,
  parseSummary,
  skillsPrompt,
  summaryPrompt,
} from "@/lib/ai/prompts";
import { logActivity } from "@/lib/activity";
import { isUuid } from "@/lib/data/resumes";
import { rateLimit, rateLimitMessage } from "@/lib/rate-limit";
import { designForTemplate } from "@/lib/resume/document";
import { cleanData } from "@/lib/resume/validate";
import { SETUP_MESSAGE, isSupabaseConfigured } from "@/lib/supabase/config";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import type { ResumeData } from "@/types/resume";

/**
 * AI actions. For every request:
 *  1. the signed-in user is re-checked on the server,
 *  2. the database checks the user's PLAN allows this tool (Premium: editor AI; Pro: all AI tools)
 *     (start_ai_request; no credits and no daily limits),
 *  3. the AI answer is checked against a strict shape,
 *  4. on success the request is COMPLETED; on any failure it is RELEASED (doesn't count).
 * The AI key lives only on the server (see lib/ai/config.ts).
 */

export type AiCode = "setup" | "ai_setup" | "auth_required" | "upgrade" | "rate_limited" | "invalid" | "ai_error" | "limit";
export interface AiResult<T> {
  ok: boolean;
  data?: T;
  message?: string;
  code?: AiCode;
  /** For code "upgrade": the plan this tool needs. */
  needs?: "premium" | "pro";
}

type Supabase = Awaited<ReturnType<typeof createSupabaseServerClient>>;
interface Ctx {
  supabase: Supabase;
  userId: string;
  /** Token usage of this request (stored for the admin cost report). */
  usage: AiUsage;
  modelOverride: string;
}

const upgradeMessage = (needs: "premium" | "pro") =>
  needs === "pro" ? "This AI tool is part of the Pro plan." : "AI writing is part of the Premium plan.";

async function withPlan<T>(feature: AiFeature, work: (ctx: Ctx) => Promise<T>): Promise<AiResult<T>> {
  if (!isSupabaseConfigured) return { ok: false, code: "setup", message: SETUP_MESSAGE };
  const supabase = await createSupabaseServerClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return { ok: false, code: "auth_required", message: "Please log in to use AI writing." };

  const limited = rateLimit(`ai:${user.id}`, 12, 60_000);
  if (!limited.ok) return { ok: false, code: "rate_limited", message: rateLimitMessage(limited.retryAfterSeconds) };

  // Quick plan check (the database checks again in start_ai_request).
  const plan = await currentPlanId(supabase);
  const needs = aiFeaturePlan[feature];
  if (!canUseAiFeature(plan, feature)) return { ok: false, code: "upgrade", needs, message: upgradeMessage(needs) };
  if (!isAiConfigured()) return { ok: false, code: "ai_setup", message: AI_SETUP_MESSAGE };
  const settings = await getPlatformSettings();
  if (settings && !settings.ai_enabled) return { ok: false, code: "ai_setup", message: "AI writing is switched off for maintenance. Please try again later." };

  const { data: usageId, error: startError } = await supabase.rpc("start_ai_request", { p_feature: feature });
  if (startError || !usageId) {
    if (/ai_disabled/.test(startError?.message ?? "")) return { ok: false, code: "ai_setup", message: "AI writing is switched off for maintenance. Please try again later." };
    if (/account_suspended/.test(startError?.message ?? "")) return { ok: false, code: "auth_required", message: "This account is suspended." };
    if (/ai_rate_limited/.test(startError?.message ?? "")) return { ok: false, code: "rate_limited", message: "You're using AI very fast. Please wait a minute and try again." };
    if (/ai_plan_required/.test(startError?.message ?? "")) return { ok: false, code: "upgrade", needs, message: upgradeMessage(needs) };
    return { ok: false, code: "ai_error", message: "Couldn't start the AI request. Please try again." };
  }

  try {
    const ctx: Ctx = { supabase, userId: user.id, usage: { inputTokens: 0, outputTokens: 0, model: "" }, modelOverride: settings?.ai_model_override ?? "" };
    const data = await work(ctx);
    const { data: completed } = await supabase.rpc("complete_ai_usage", {
      p_usage: usageId,
      p_input: ctx.usage.inputTokens,
      p_output: ctx.usage.outputTokens,
      p_model: ctx.usage.model || null,
    });
    if (!completed) return { ok: false, code: "ai_error", message: "This request was cancelled. Please try again." };
    return { ok: true, data };
  } catch (error) {
    await supabase.rpc("release_ai_usage", { p_usage: usageId });
    if (error instanceof AiError) return { ok: false, code: error.code === "refused" ? "invalid" : error.code === "not_configured" ? "ai_setup" : error.code === "rate_limited" ? "rate_limited" : "ai_error", message: error.message };
    console.error("[ai] unexpected error", error);
    return { ok: false, code: "ai_error", message: "Something went wrong. Please try again." };
  }
}

async function ask(ctx: Ctx, prompt: { prompt: string; maxTokens: number }) {
  const { text, usage } = await generateText({ system: SYSTEM, prompt: prompt.prompt, maxTokens: prompt.maxTokens, modelOverride: ctx.modelOverride });
  ctx.usage.inputTokens += usage.inputTokens;
  ctx.usage.outputTokens += usage.outputTokens;
  ctx.usage.model = usage.model;
  return extractJson(text);
}

const cvFrom = (raw: unknown): ResumeData => {
  const data = cleanData(raw, null);
  if (!data) throw new AiError("refused", "Your CV couldn't be read.");
  return data;
};

/* ---------------- Editor tools ---------------- */
export async function aiSummaryAction(input: { cv: unknown; tone?: string; jobDescription?: string }) {
  return withPlan("summary", async (ctx) => parseSummary(await ask(ctx, summaryPrompt(cvFrom(input.cv), input))));
}

export async function aiExperienceAction(input: { role?: string; company?: string; bullets?: string[]; notes?: string; targetTitle?: string }) {
  return withPlan("experience", async (ctx) => parseBullets(await ask(ctx, experiencePrompt(input))));
}

export async function aiSkillsAction(input: { cv: unknown; jobDescription?: string }) {
  return withPlan("skills", async (ctx) => {
    const cv = cvFrom(input.cv);
    return parseSkills(await ask(ctx, skillsPrompt(cv, input)), cv.skills);
  });
}

export async function aiImproveAction(input: { text: string; mode?: string; kind?: string }) {
  return withPlan("improve", async (ctx) => parseImproved(await ask(ctx, improvePrompt(input))));
}

/* ---------------- Dashboard tools ---------------- */
async function loadCv(supabase: Supabase, userId: string, resumeId: unknown): Promise<ResumeData> {
  if (!isUuid(resumeId)) throw new AiError("refused", "Choose one of your CVs first.");
  const { data } = await supabase.from("resumes").select("data").eq("id", resumeId).eq("user_id", userId).maybeSingle();
  if (!data) throw new AiError("refused", "That CV wasn't found.");
  return cvFrom(data.data);
}

export async function aiCoverLetterAction(input: { resumeId: string; company?: string; jobTitle?: string; jobDescription?: string; tone?: string; notes?: string }) {
  return withPlan("cover_letter", async (ctx) => parseCoverLetter(await ask(ctx, coverLetterPrompt(await loadCv(ctx.supabase, ctx.userId, input.resumeId), input))));
}

export async function aiAtsReviewAction(input: { resumeId: string; jobDescription?: string; missing?: string[] }) {
  return withPlan("ats_review", async (ctx) => parseAts(await ask(ctx, atsPrompt(await loadCv(ctx.supabase, ctx.userId, input.resumeId), input))));
}

/** AI Resume Generator: turns the user's own notes into a new CV in their account. */
export async function aiResumeDraftAction(input: { jobTitle?: string; level?: string; background?: string; templateSlug?: string }) {
  const result = await withPlan("resume_draft", async (ctx) => {
    const { supabase, userId } = ctx;
    const draft = parseDraft(await ask(ctx, draftPrompt(input)));
    const [{ data: profile }] = await Promise.all([supabase.from("profiles").select("full_name, email, country").eq("id", userId).maybeSingle()]);
    const template = getTemplateBySlug(input.templateSlug) ?? resumeTemplates[0];
    const data = cleanData({ ...draft, title: draft.title || input.jobTitle, name: profile?.full_name ?? "", email: profile?.email ?? "", location: profile?.country ?? "", phone: "", photo: "" }, null)!;
    const title = `${(draft.title || input.jobTitle || "AI").slice(0, 60)} CV (AI draft)`;
    const { data: row, error } = await supabase
      .from("resumes")
      .insert({ user_id: userId, title, template_slug: template.slug, design: { ...designForTemplate(template) }, data: { ...data } })
      .select("id")
      .maybeSingle();
    if (error || !row) throw new AiError("provider_error", "The draft was written but couldn't be saved. Please try again.");
    await logActivity(supabase, userId, "resume_created", `Created "${title}" with the AI Resume Generator.`);
    return { id: row.id as string };
  });
  return result;
}

/* ---------------- Cover letters (saving and editing are free on every plan) ---------------- */
interface LetterInput {
  id?: string;
  resumeId?: string | null;
  title: string;
  company?: string;
  jobTitle?: string;
  body: string;
}
export async function saveCoverLetterAction(input: LetterInput): Promise<AiResult<{ id: string }>> {
  if (!isSupabaseConfigured) return { ok: false, code: "setup", message: SETUP_MESSAGE };
  const supabase = await createSupabaseServerClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return { ok: false, code: "auth_required", message: "Please log in again." };
  const title = (input.title ?? "").replace(/\s+/g, " ").trim().slice(0, 120);
  const body = (input.body ?? "").trim().slice(0, 8000);
  if (!title || !body) return { ok: false, code: "invalid", message: !title ? "Give the letter a name." : "The letter is empty." };
  const values = {
    resume_id: isUuid(input.resumeId) ? input.resumeId : null,
    title,
    company: (input.company ?? "").trim().slice(0, 120),
    job_title: (input.jobTitle ?? "").trim().slice(0, 120),
    body,
  };
  const query = isUuid(input.id)
    ? supabase.from("cover_letters").update(values).eq("id", input.id).eq("user_id", user.id).select("id").maybeSingle()
    : supabase.from("cover_letters").insert({ ...values, user_id: user.id }).select("id").maybeSingle();
  const { data, error } = await query;
  if (error || !data) return { ok: false, code: "invalid", message: "Couldn't save the letter. Please try again." };
  revalidatePath("/dashboard/cover-letters");
  return { ok: true, data: { id: data.id as string } };
}

export async function deleteCoverLetterAction(id: string): Promise<AiResult<null>> {
  if (!isSupabaseConfigured) return { ok: false, code: "setup", message: SETUP_MESSAGE };
  const supabase = await createSupabaseServerClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return { ok: false, code: "auth_required" };
  if (!isUuid(id)) return { ok: false, code: "invalid" };
  await supabase.from("cover_letters").delete().eq("id", id).eq("user_id", user.id);
  revalidatePath("/dashboard/cover-letters");
  return { ok: true };
}
