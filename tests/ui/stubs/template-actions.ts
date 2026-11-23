import { canUseTemplate, getTemplateBySlug } from "@/config/templates";
import { wait } from "./nav";
export type TemplateChoice = { slug: string; accent?: string; fontPairing?: string; textScale?: number; showPhoto?: boolean };
type Result = { ok: boolean; message?: string; code?: "setup" | "auth_required" | "premium_required" };
const g = globalThis as unknown as { __VIEWER_PLAN?: string; __SELECTED?: TemplateChoice[] };
export async function selectTemplateAction(choice: TemplateChoice): Promise<Result> {
  await wait(250);
  const template = getTemplateBySlug(choice.slug);
  if (!template) return { ok: false, message: "That template isn't available." };
  if (!canUseTemplate(template, g.__VIEWER_PLAN ?? "free")) return { ok: false, code: "premium_required", message: "Premium plan required." };
  (g.__SELECTED ??= []).push(choice);
  return { ok: true, message: `${template.name} selected. It's saved to your account.` };
}
export async function clearTemplateSelectionAction(): Promise<Result> {
  await wait(100);
  return { ok: true };
}
