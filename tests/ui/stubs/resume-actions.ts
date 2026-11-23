// Browser stand-in for src/app/dashboard/resumes/actions.ts (the real server actions are tested in servertest).
// Keeps "account" CVs in localStorage so the UI can be exercised end to end.
import { sampleFor } from "@/config/sample-resume";
import { getTemplateBySlug, resumeTemplates } from "@/config/templates";
import { designForTemplate, type ResumeDocument } from "@/lib/resume/document";
import { cleanDocument, cleanTitle } from "@/lib/resume/validate";
import type { CloudResume } from "@/types/dashboard";
import { wait } from "./nav";

export interface ResumeResult { ok: boolean; message?: string; code?: string; id?: string; version?: number; updatedAt?: string; photoUrl?: string; resume?: CloudResume }
const KEY = "__harness_cloud_resumes";
type Row = { id: string; title: string; version: number; createdAt: string; updatedAt: string; doc: ResumeDocument };
export const readRows = (): Row[] => { try { return JSON.parse(localStorage.getItem(KEY) ?? "[]"); } catch { return []; } };
const write = (rows: Row[]) => localStorage.setItem(KEY, JSON.stringify(rows));
const g = globalThis as unknown as { __VIEWER_PLAN?: string; __SAVE_CALLS?: number };
const limit = () => (["premium", "pro"].includes(g.__VIEWER_PLAN ?? "free") ? Infinity : 1);
const PREFIX = "https://test.supabase.co/storage/v1/object/public/resume-photos/user-1/";
const now = () => new Date().toISOString();
const failNext = () => { const n = Number(localStorage.getItem("__harness_fail_saves") ?? 0); if (n > 0) { localStorage.setItem("__harness_fail_saves", String(n - 1)); return true; } return false; };

export async function createResumeAction(input: { templateSlug?: string; design?: Record<string, unknown>; start?: string; title?: string } = {}): Promise<ResumeResult> {
  await wait(150);
  const rows = readRows();
  if (rows.length >= limit()) return { ok: false, code: "limit", message: "The Free plan keeps 1 CV. Delete it to start a new one, or upgrade to Premium for unlimited CVs (launching soon)." };
  const template = getTemplateBySlug(input.templateSlug) ?? resumeTemplates[0];
  const design = { ...designForTemplate(template), ...(input.design ?? {}) };
  const example = structuredClone(sampleFor(template.dataset));
  const data = input.start === "blank"
    ? { photo: "", name: "Ayesha Khan", title: "Frontend Developer", email: "ayesha@example.com", phone: "", location: "Pakistan", summary: "", experience: [], education: [], skills: [], languages: [], certifications: [], projects: [] }
    : { ...example, name: "Ayesha Khan", title: "Frontend Developer", email: "ayesha@example.com", location: "Pakistan", photo: "" };
  const doc = cleanDocument({ design, data }, PREFIX)!;
  const row: Row = { id: crypto.randomUUID(), title: input.title ?? "Frontend Developer CV", version: 1, createdAt: now(), updatedAt: now(), doc };
  write([row, ...rows]);
  return { ok: true, id: row.id };
}
export async function saveResumeAction(input: { id: string; version: number; title: string; doc: unknown; force?: boolean }): Promise<ResumeResult> {
  await wait(120);
  g.__SAVE_CALLS = (g.__SAVE_CALLS ?? 0) + 1;
  if (failNext()) throw new Error("network");
  const rows = readRows();
  const row = rows.find((r) => r.id === input.id);
  if (!row) return { ok: false, code: "not_found", message: "This CV no longer exists." };
  const doc = cleanDocument(input.doc, PREFIX);
  const title = cleanTitle(input.title);
  if (!doc || !title) return { ok: false, code: "invalid", message: "Please give your CV a name." };
  if (!input.force && row.version !== input.version) return { ok: false, code: "conflict", version: row.version, updatedAt: row.updatedAt, message: "This CV was changed in another tab or device." };
  row.doc = doc; row.title = title; row.version += 1; row.updatedAt = now();
  write(rows);
  return { ok: true, version: row.version, updatedAt: row.updatedAt };
}
export async function loadResumeAction(id: string): Promise<ResumeResult> {
  await wait(100);
  const row = readRows().find((r) => r.id === id);
  return row ? { ok: true, resume: row } : { ok: false, code: "not_found" };
}
export async function renameResumeAction(id: string, title: string): Promise<ResumeResult> {
  await wait(100);
  const clean = cleanTitle(title);
  if (!clean) return { ok: false, code: "invalid", message: "Please enter a name (up to 80 characters)." };
  const rows = readRows(); const row = rows.find((r) => r.id === id); if (!row) return { ok: false, code: "not_found" };
  row.title = clean; row.version += 1; write(rows); return { ok: true };
}
export async function duplicateResumeAction(id: string): Promise<ResumeResult> {
  await wait(100);
  const rows = readRows(); const row = rows.find((r) => r.id === id);
  if (!row) return { ok: false, code: "not_found" };
  if (rows.length >= limit()) return { ok: false, code: "limit", message: "The Free plan keeps 1 CV." };
  const copy = { ...structuredClone(row), id: crypto.randomUUID(), title: `Copy of ${row.title}`, version: 1, updatedAt: now() };
  write([copy, ...rows]); return { ok: true, id: copy.id, message: "CV duplicated." };
}
export async function deleteResumeAction(id: string): Promise<ResumeResult> {
  await wait(100);
  write(readRows().filter((r) => r.id !== id)); return { ok: true, message: "CV deleted." };
}
export async function uploadResumePhotoAction(id: string, form: FormData): Promise<ResumeResult> {
  await wait(150);
  const file = form.get("photo");
  if (!(file instanceof File)) return { ok: false, code: "invalid" };
  // Real server stores the file in Supabase Storage; here a tiny inline image stands in for the public URL.
  return { ok: true, photoUrl: `${PREFIX}${id}/photo-${Date.now()}.jpg` };
}
export async function importBrowserResumeAction(raw: unknown): Promise<ResumeResult> {
  await wait(150);
  const rows = readRows();
  if (rows.length >= limit()) return { ok: false, code: "limit", message: "The Free plan keeps 1 CV." };
  const doc = cleanDocument(raw, null); if (!doc) return { ok: false, code: "invalid" };
  const row: Row = { id: crypto.randomUUID(), title: `${doc.data.name} CV`, version: 1, createdAt: now(), updatedAt: now(), doc };
  write([row, ...rows]); return { ok: true, id: row.id, message: "CV saved to your account." };
}

export async function recordDownloadAction(_resumeId?: string | null, templateSlug?: string): Promise<ResumeResult & { downloadsLeft?: number | null }> {
  await wait(100);
  const plan = g.__VIEWER_PLAN ?? "free";
  if ((globalThis as unknown as { __SIGNED_IN?: boolean }).__SIGNED_IN === false) return { ok: false, code: "auth_required", message: "Create a free account (or log in) to download your CV as a PDF." };
  const t = getTemplateBySlug(templateSlug);
  if (t?.access === "premium" && plan === "free") return { ok: false, code: "invalid", message: "Premium template." };
  if (plan !== "free") return { ok: true, downloadsLeft: null };
  const used = Number(localStorage.getItem("__harness_pdf_used") ?? 0);
  if (used >= 3) return { ok: false, code: "download_limit", downloadsLeft: 0, message: "You've used your 3 free PDF downloads for this month. They reset on the 1st, or upgrade to Premium for unlimited downloads (launching soon)." };
  localStorage.setItem("__harness_pdf_used", String(used + 1));
  return { ok: true, downloadsLeft: 3 - used - 1 };
}
