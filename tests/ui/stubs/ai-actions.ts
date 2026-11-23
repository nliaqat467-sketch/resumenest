// Browser stand-in for src/app/ai/actions.ts. The real actions (plan checks, provider calls, validation)
// are tested in servertest with a mocked provider. Here answers are canned so the UI can be tested.
import { aiFeaturePlan, canUseAiFeature, type AiFeature } from "@/config/pricing";
import { createResumeAction } from "./resume-actions";
import { wait } from "./nav";

type R<T> = { ok: boolean; data?: T; message?: string; code?: string; needs?: "premium" | "pro" };
export type AiResult<T> = R<T>;
const g = globalThis as unknown as { __AI_ON?: boolean; __VIEWER_PLAN?: string };

async function spend<T>(feature: AiFeature, data: () => T): Promise<R<T>> {
  await wait(250);
  const plan = g.__VIEWER_PLAN ?? "free";
  if (!canUseAiFeature(plan, feature)) return { ok: false, code: "upgrade", needs: aiFeaturePlan[feature], message: "Upgrade needed." };
  if (!g.__AI_ON) return { ok: false, code: "ai_setup", message: "AI writing isn't switched on yet. The site owner needs to add an AI API key (see SETUP)." };
  return { ok: true, data: data() };
}

export const aiSummaryAction = async () => spend("summary", () => ({ options: ["Summary option A about building fast web apps.", "Summary option B focused on results.", "Summary option C, short and friendly."] }));
export const aiExperienceAction = async () => spend("experience", () => ({ bullets: ["Built a design system used by [number] teams", "Cut page load time by [X%]"] }));
export const aiSkillsAction = async () => spend("skills", () => ({ skills: ["Docker", "GraphQL", "Jest"] }));
export const aiImproveAction = async (input: { text: string; mode?: string }) => spend("improve", () => ({ text: input.mode === "shorter" ? "Shorter text." : "Improved: " + input.text }));
export const aiCoverLetterAction = async () => spend("cover_letter", () => ({ letter: "Dear Hiring Manager,\n\nI am excited to apply for this role.\n\nSincerely,\nAyesha Khan" }));
export const aiAtsReviewAction = async () => spend("ats_review", () => ({ suggestions: [{ title: "Add measurable results", detail: "Put numbers on your two latest jobs." }, { title: "Mention React Testing Library", detail: "Only if you have used it." }] }));
export async function aiResumeDraftAction(input: { jobTitle?: string }) {
  const r = await spend("resume_draft", () => null);
  if (!r.ok) return r;
  const made = await createResumeAction({ templateSlug: "aurora", start: "blank", title: `${input.jobTitle} CV (AI draft)` });
  return { ...r, data: { id: made.id! } };
}
const LKEY = "__harness_letters";
export const readLetters = () => JSON.parse(localStorage.getItem(LKEY) ?? "[]");
export async function saveCoverLetterAction(input: { id?: string; title: string; body: string; company?: string; jobTitle?: string; resumeId?: string | null }) {
  await wait(120);
  if (!input.title?.trim() || !input.body?.trim()) return { ok: false, code: "invalid", message: "The letter is empty." };
  const list = readLetters();
  const now = new Date().toISOString();
  const id = input.id ?? crypto.randomUUID();
  const row = { id, user_id: "u", resume_id: input.resumeId ?? null, title: input.title, company: input.company ?? "", job_title: input.jobTitle ?? "", body: input.body, created_at: now, updated_at: now };
  localStorage.setItem(LKEY, JSON.stringify([row, ...list.filter((l: { id: string }) => l.id !== id)]));
  return { ok: true, data: { id } };
}
export async function deleteCoverLetterAction(id: string) {
  await wait(80);
  localStorage.setItem(LKEY, JSON.stringify(readLetters().filter((l: { id: string }) => l.id !== id)));
  return { ok: true };
}
