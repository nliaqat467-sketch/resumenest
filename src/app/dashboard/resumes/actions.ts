"use server";

import { currentPlanId } from "@/lib/data/plan";
import { revalidatePath } from "next/cache";
import { sampleFor } from "@/config/sample-resume";
import { getTemplateBySlug, resumeTemplates } from "@/config/templates";
import { logActivity } from "@/lib/activity";
import { isUuid, toCloudResume } from "@/lib/data/resumes";
import { rateLimit, rateLimitMessage } from "@/lib/rate-limit";
import { designForTemplate, type ResumeDocument } from "@/lib/resume/document";
import { basicDesign, cleanDesign, cleanDocument, cleanTitle, hasAdvancedCustomization, photoPrefixFor } from "@/lib/resume/validate";
import { tierOf, type PlanId } from "@/config/pricing";
import { SETUP_MESSAGE, isSupabaseConfigured, supabaseConfig } from "@/lib/supabase/config";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import type { CloudResume } from "@/types/dashboard";
import type { ResumeData } from "@/types/resume";

/**
 * CV actions. Every action:
 *  1. re-checks the signed-in user on the server (supabase.auth.getUser),
 *  2. runs as that user, so Row Level Security limits it to their own CVs,
 *  3. cleans everything the browser sends (see lib/resume/validate.ts).
 * The plan's CV limit and the version check are also enforced by the database.
 */

export interface ResumeResult {
  ok: boolean;
  message?: string;
  code?: "setup" | "auth_required" | "not_found" | "limit" | "conflict" | "invalid" | "rate_limited" | "download_limit";
  /** PDF downloads left this month (null = unlimited). */
  downloadsLeft?: number | null;
  id?: string;
  version?: number;
  updatedAt?: string;
  photoUrl?: string;
  resume?: CloudResume;
}

const BUCKET = "resume-photos";
const PHOTO_TYPES: Record<string, string> = { "image/jpeg": "jpg", "image/png": "png", "image/webp": "webp" };
const MAX_PHOTO = 2 * 1024 * 1024;

async function authed() {
  if (!isSupabaseConfigured) return { ready: false as const, error: { ok: false, code: "setup", message: SETUP_MESSAGE } as ResumeResult };
  const supabase = await createSupabaseServerClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return { ready: false as const, error: { ok: false, code: "auth_required", message: "Please log in again to keep saving." } as ResumeResult };
  return { ready: true as const, supabase, user };
}
type Ctx = Extract<Awaited<ReturnType<typeof authed>>, { ready: true }>;

/** The user's plan as it counts right now (canceled/unpaid = free). */
async function planOf(ctx: Ctx): Promise<PlanId> {
  return (await currentPlanId(ctx.supabase)) as PlanId;
}

function limited(key: string, limit: number, windowMs: number): ResumeResult | null {
  const result = rateLimit(key, limit, windowMs);
  return result.ok ? null : { ok: false, code: "rate_limited", message: rateLimitMessage(result.retryAfterSeconds) };
}

function limitMessage(error: { message?: string; hint?: string } | null) {
  if (!error || !/resume_limit/.test(error.message ?? "")) return null;
  const max = Number(error.hint) || 1;
  return {
    ok: false,
    code: "limit",
    message: `The Free plan keeps ${max} CV${max === 1 ? "" : "s"}. Delete it to start a new one, or upgrade to Premium for unlimited CVs.`,
  } satisfies ResumeResult;
}

const refresh = (id?: string) => {
  revalidatePath("/dashboard", "layout");
  if (id) revalidatePath(`/editor/${id}`);
};

/** Removes CV photos from storage. With `keep`, files at those paths survive. */
async function removePhotos(ctx: Ctx, resumeId: string, keep: string[] = []) {
  const folder = `${ctx.user.id}/${resumeId}`;
  const storage = ctx.supabase.storage.from(BUCKET);
  const { data } = await storage.list(folder);
  const paths = (data ?? []).map((file) => `${folder}/${file.name}`).filter((path) => !keep.includes(path));
  if (paths.length) await storage.remove(paths);
}

const pathFromUrl = (url: string) => {
  const marker = `/storage/v1/object/public/${BUCKET}/`;
  const at = url.indexOf(marker);
  return at === -1 ? null : decodeURIComponent(url.slice(at + marker.length));
};

/* ------------------------------------------------------------------ */
/* Create                                                             */
/* ------------------------------------------------------------------ */
export interface CreateResumeInput {
  templateSlug?: string;
  /** Style chosen on the template page or saved selection. */
  design?: Partial<ResumeDocument["design"]>;
  /** "example": fill with the template's example text (personal details replaced with yours). "blank": only your details. */
  start?: "example" | "blank";
  title?: string;
}

export async function createResumeAction(input: CreateResumeInput = {}): Promise<ResumeResult> {
  const ctx = await authed();
  if (!ctx.ready) return ctx.error;
  const blocked = limited(`resume-create:${ctx.user.id}`, 20, 10 * 60_000);
  if (blocked) return blocked;

  const template = getTemplateBySlug(input.templateSlug) ?? resumeTemplates[0];
  const chosen = cleanDesign({ ...designForTemplate(template), ...(input.design ?? {}), templateSlug: template.slug }) ?? designForTemplate(template);
  const design = hasAdvancedCustomization(await planOf(ctx)) ? chosen : basicDesign(chosen);

  const [{ data: profile }, { data: onboarding }] = await Promise.all([
    ctx.supabase.from("profiles").select("full_name, email, country").eq("id", ctx.user.id).maybeSingle(),
    ctx.supabase.from("user_onboarding").select("target_job_title").eq("user_id", ctx.user.id).maybeSingle(),
  ]);
  const personal = {
    photo: "",
    name: profile?.full_name?.trim() || "",
    title: onboarding?.target_job_title?.trim() || "",
    email: profile?.email || ctx.user.email || "",
    phone: "",
    location: profile?.country || "",
  };

  const example = structuredClone(sampleFor(template.dataset));
  const data: ResumeData =
    input.start === "blank"
      ? { ...personal, summary: "", experience: [], education: [], skills: [], languages: [], certifications: [], projects: [] }
      : { ...example, ...Object.fromEntries(Object.entries(personal).filter(([, value]) => value)), photo: "" };

  const title = cleanTitle(input.title) ?? (personal.title ? `${personal.title} CV` : `${template.name} CV`);
  const { data: row, error } = await ctx.supabase
    .from("resumes")
    .insert({ user_id: ctx.user.id, title, template_slug: template.slug, design: { ...design }, data: { ...data } })
    .select("id")
    .maybeSingle();

  const limit = limitMessage(error);
  if (limit) return limit;
  if (error || !row) return { ok: false, message: "We couldn't create your CV. Please try again." };

  await logActivity(ctx.supabase, ctx.user.id, "resume_created", `Created "${title}".`);
  refresh();
  return { ok: true, id: row.id, message: "CV created." };
}

/* ------------------------------------------------------------------ */
/* Save (autosave)                                                    */
/* ------------------------------------------------------------------ */
export interface SaveResumeInput {
  id: string;
  /** The version the editor last loaded/saved. A different server version means another tab/device saved first. */
  version: number;
  title: string;
  doc: unknown;
  /** Overwrite even if the CV changed elsewhere (user chose "Keep my version"). */
  force?: boolean;
}

export async function saveResumeAction(input: SaveResumeInput): Promise<ResumeResult> {
  const ctx = await authed();
  if (!ctx.ready) return ctx.error;
  if (!isUuid(input.id)) return { ok: false, code: "not_found", message: "This CV no longer exists." };
  const blocked = limited(`resume-save:${ctx.user.id}`, 300, 10 * 60_000);
  if (blocked) return blocked;

  const cleaned = cleanDocument(input.doc, photoPrefixFor(supabaseConfig.url, ctx.user.id));
  const doc = cleaned && !hasAdvancedCustomization(await planOf(ctx)) ? { ...cleaned, design: basicDesign(cleaned.design) } : cleaned;
  const title = cleanTitle(input.title);
  if (!doc || !title) return { ok: false, code: "invalid", message: !title ? "Please give your CV a name." : "Some CV content couldn't be read." };

  let expected = Number(input.version);
  if (input.force) {
    const { data: current } = await ctx.supabase.from("resumes").select("version").eq("id", input.id).eq("user_id", ctx.user.id).maybeSingle();
    if (!current) return { ok: false, code: "not_found", message: "This CV no longer exists." };
    expected = current.version;
  }

  const { data: saved, error } = await ctx.supabase
    .from("resumes")
    .update({ title, template_slug: doc.design.templateSlug, design: { ...doc.design }, data: { ...doc.data } })
    .eq("id", input.id)
    .eq("user_id", ctx.user.id)
    .eq("version", expected)
    .select("version, updated_at")
    .maybeSingle();
  if (error) return { ok: false, message: "Saving failed. We'll keep trying." };

  if (!saved) {
    const { data: current } = await ctx.supabase.from("resumes").select("version, updated_at").eq("id", input.id).eq("user_id", ctx.user.id).maybeSingle();
    if (!current) return { ok: false, code: "not_found", message: "This CV no longer exists." };
    return { ok: false, code: "conflict", version: current.version, updatedAt: current.updated_at, message: "This CV was changed in another tab or device." };
  }
  return { ok: true, version: saved.version, updatedAt: saved.updated_at };
}

/** Latest saved copy (used after a conflict when the user picks "Load latest"). */
export async function loadResumeAction(id: string): Promise<ResumeResult> {
  const ctx = await authed();
  if (!ctx.ready) return ctx.error;
  if (!isUuid(id)) return { ok: false, code: "not_found" };
  const { data } = await ctx.supabase
    .from("resumes")
    .select("id, user_id, title, template_slug, design, data, version, created_at, updated_at")
    .eq("id", id)
    .eq("user_id", ctx.user.id)
    .maybeSingle();
  const resume = data ? toCloudResume(data as never) : null;
  return resume ? { ok: true, resume } : { ok: false, code: "not_found", message: "This CV no longer exists." };
}

/* ------------------------------------------------------------------ */
/* Rename · duplicate · delete                                        */
/* ------------------------------------------------------------------ */
export async function renameResumeAction(id: string, rawTitle: string): Promise<ResumeResult> {
  const ctx = await authed();
  if (!ctx.ready) return ctx.error;
  const title = cleanTitle(rawTitle);
  if (!title) return { ok: false, code: "invalid", message: "Please enter a name (up to 80 characters)." };
  if (!isUuid(id)) return { ok: false, code: "not_found" };
  const { data, error } = await ctx.supabase.from("resumes").update({ title }).eq("id", id).eq("user_id", ctx.user.id).select("version, updated_at").maybeSingle();
  if (error || !data) return { ok: false, code: "not_found", message: "This CV no longer exists." };
  refresh(id);
  return { ok: true, message: "CV renamed.", version: data.version, updatedAt: data.updated_at };
}

export async function duplicateResumeAction(id: string): Promise<ResumeResult> {
  const ctx = await authed();
  if (!ctx.ready) return ctx.error;
  if (!isUuid(id)) return { ok: false, code: "not_found" };
  const blocked = limited(`resume-create:${ctx.user.id}`, 20, 10 * 60_000);
  if (blocked) return blocked;

  const { data: source } = await ctx.supabase.from("resumes").select("title, template_slug, design, data").eq("id", id).eq("user_id", ctx.user.id).maybeSingle();
  if (!source) return { ok: false, code: "not_found", message: "This CV no longer exists." };

  const title = cleanTitle(`Copy of ${source.title}`.slice(0, 80)) ?? "Copy";
  const data = { ...(source.data as Record<string, unknown>), photo: "" };
  const { data: copy, error } = await ctx.supabase
    .from("resumes")
    .insert({ user_id: ctx.user.id, title, template_slug: source.template_slug, design: source.design, data })
    .select("id")
    .maybeSingle();
  const limit = limitMessage(error);
  if (limit) return limit;
  if (error || !copy) return { ok: false, message: "We couldn't copy this CV. Please try again." };

  // Give the copy its own photo file, so deleting one CV never breaks the other.
  const photo = typeof (source.data as Record<string, unknown>).photo === "string" ? String((source.data as Record<string, unknown>).photo) : "";
  const from = photo ? pathFromUrl(photo) : null;
  if (from && from.startsWith(`${ctx.user.id}/${id}/`)) {
    const to = `${ctx.user.id}/${copy.id}/${from.split("/").pop()}`;
    const { error: copyError } = await ctx.supabase.storage.from(BUCKET).copy(from, to);
    if (!copyError) {
      const url = ctx.supabase.storage.from(BUCKET).getPublicUrl(to).data.publicUrl;
      await ctx.supabase.from("resumes").update({ data: { ...data, photo: url } }).eq("id", copy.id).eq("user_id", ctx.user.id);
    }
  }

  await logActivity(ctx.supabase, ctx.user.id, "resume_created", `Duplicated "${source.title}".`);
  refresh();
  return { ok: true, id: copy.id, message: "CV duplicated." };
}

export async function deleteResumeAction(id: string): Promise<ResumeResult> {
  const ctx = await authed();
  if (!ctx.ready) return ctx.error;
  if (!isUuid(id)) return { ok: false, code: "not_found" };
  const { data: row } = await ctx.supabase.from("resumes").select("title").eq("id", id).eq("user_id", ctx.user.id).maybeSingle();
  if (!row) return { ok: false, code: "not_found", message: "This CV was already deleted." };
  const { error } = await ctx.supabase.from("resumes").delete().eq("id", id).eq("user_id", ctx.user.id);
  if (error) return { ok: false, message: "We couldn't delete this CV. Please try again." };
  await removePhotos(ctx, id);
  await logActivity(ctx.supabase, ctx.user.id, "resume_deleted", `Deleted "${row.title}".`);
  refresh();
  return { ok: true, message: "CV deleted." };
}

/* ------------------------------------------------------------------ */
/* Photo                                                              */
/* ------------------------------------------------------------------ */
export async function uploadResumePhotoAction(id: string, formData: FormData): Promise<ResumeResult> {
  const ctx = await authed();
  if (!ctx.ready) return ctx.error;
  if (!isUuid(id)) return { ok: false, code: "not_found" };
  const file = formData.get("photo");
  if (!(file instanceof File) || file.size === 0) return { ok: false, code: "invalid", message: "Please choose an image." };
  if (!PHOTO_TYPES[file.type]) return { ok: false, code: "invalid", message: "Please use a JPG, PNG or WebP image." };
  if (file.size > MAX_PHOTO) return { ok: false, code: "invalid", message: "Image is larger than 2 MB." };
  const blocked = limited(`resume-photo:${ctx.user.id}`, 30, 10 * 60_000);
  if (blocked) return blocked;

  const { data: row } = await ctx.supabase.from("resumes").select("data").eq("id", id).eq("user_id", ctx.user.id).maybeSingle();
  if (!row) return { ok: false, code: "not_found", message: "This CV no longer exists." };

  const path = `${ctx.user.id}/${id}/photo-${Date.now()}.${PHOTO_TYPES[file.type]}`;
  const storage = ctx.supabase.storage.from(BUCKET);
  const { error } = await storage.upload(path, file, { contentType: file.type, upsert: false, cacheControl: "31536000" });
  if (error) return { ok: false, message: "Photo upload failed. Please try again." };

  // Keep the new photo and the one currently saved (so Undo still works); remove older files.
  const savedPhoto = typeof (row.data as Record<string, unknown>).photo === "string" ? pathFromUrl(String((row.data as Record<string, unknown>).photo)) : null;
  await removePhotos(ctx, id, [path, ...(savedPhoto ? [savedPhoto] : [])]);
  return { ok: true, photoUrl: storage.getPublicUrl(path).data.publicUrl };
}

/* ------------------------------------------------------------------ */
/* Move a CV made before sign-in (saved in this browser) to the account */
/* ------------------------------------------------------------------ */
export async function importBrowserResumeAction(rawDoc: unknown, rawPhoto?: string): Promise<ResumeResult> {
  const ctx = await authed();
  if (!ctx.ready) return ctx.error;
  const doc = cleanDocument(rawDoc, null);
  if (!doc) return { ok: false, code: "invalid", message: "The CV in this browser couldn't be read." };
  const blocked = limited(`resume-create:${ctx.user.id}`, 20, 10 * 60_000);
  if (blocked) return blocked;

  const template = getTemplateBySlug(doc.design.templateSlug)!;
  const title = cleanTitle(doc.data.name ? `${doc.data.name} CV` : `${template.name} CV`) ?? "My CV";
  const { data: row, error } = await ctx.supabase
    .from("resumes")
    .insert({ user_id: ctx.user.id, title, template_slug: template.slug, design: { ...doc.design }, data: { ...doc.data } })
    .select("id")
    .maybeSingle();
  const limit = limitMessage(error);
  if (limit) return limit;
  if (error || !row) return { ok: false, message: "We couldn't save this CV to your account. Please try again." };

  // Optional photo kept in the browser as a JPEG data URL → upload to storage.
  const match = typeof rawPhoto === "string" ? /^data:image\/(jpeg|png|webp);base64,([A-Za-z0-9+/=]+)$/.exec(rawPhoto) : null;
  if (match) {
    const bytes = Buffer.from(match[2], "base64");
    if (bytes.length <= MAX_PHOTO) {
      const type = `image/${match[1]}`;
      const path = `${ctx.user.id}/${row.id}/photo-${Date.now()}.${PHOTO_TYPES[type]}`;
      const storage = ctx.supabase.storage.from(BUCKET);
      const { error: uploadError } = await storage.upload(path, new Blob([bytes], { type }), { contentType: type, upsert: false });
      if (!uploadError) {
        await ctx.supabase.from("resumes").update({ data: { ...doc.data, photo: storage.getPublicUrl(path).data.publicUrl } }).eq("id", row.id).eq("user_id", ctx.user.id);
      }
    }
  }

  await logActivity(ctx.supabase, ctx.user.id, "resume_created", `Saved "${title}" from this browser to the account.`);
  refresh();
  return { ok: true, id: row.id, message: "CV saved to your account." };
}

/* ------------------------------------------------------------------ */
/* PDF downloads (Free: limited per month; Premium/Pro: unlimited)    */
/* ------------------------------------------------------------------ */
export async function recordDownloadAction(resumeId?: string | null, templateSlug?: string): Promise<ResumeResult> {
  const ctx = await authed();
  if (!ctx.ready) {
    return ctx.error.code === "auth_required" ? { ...ctx.error, message: "Create a free account (or log in) to download your CV as a PDF." } : ctx.error;
  }
  const plan = await planOf(ctx);
  const template = getTemplateBySlug(templateSlug);
  if (template && template.access === "premium" && tierOf(plan) === "free") {
    return { ok: false, code: "invalid", message: `${template.name} is a Premium template. Choose a free template to download, or upgrade to Premium.` };
  }
  const { data, error } = await ctx.supabase.rpc("record_pdf_download", { p_resume: isUuid(resumeId) ? resumeId : null });
  if (error) {
    if (/download_limit/.test(error.message ?? "")) {
      const max = Number(error.hint) || 3;
      return {
        ok: false,
        code: "download_limit",
        downloadsLeft: 0,
        message: `You've used your ${max} free PDF downloads for this month. They reset on the 1st, or upgrade to Premium for unlimited downloads.`,
      };
    }
    return { ok: false, message: "Couldn't start the download. Please try again." };
  }
  return { ok: true, downloadsLeft: typeof data === "number" ? data : null };
}
