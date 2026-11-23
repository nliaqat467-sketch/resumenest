import type { ActionState } from "@/lib/flash-shared";
import { nav, wait } from "./nav";
const ok = (message: string): ActionState => ({ ok: true, message });
export async function updateProfileAction(_p: ActionState, _f: FormData) { await wait(); return ok("Profile saved."); }
export async function uploadAvatarAction(_p: ActionState, _f: FormData) { await wait(); return ok("Profile picture updated."); }
export async function removeAvatarAction() { await wait(); return ok("Profile picture removed."); }
export async function requestEmailChangeAction(_p: ActionState, f: FormData) { await wait(); return ok(`Check ${f.get("newEmail")} for a confirmation link.`); }
export async function changePasswordAction(_p: ActionState, f: FormData): Promise<ActionState> {
  await wait();
  if (f.get("currentPassword") !== "Str0ng!Pass") return { ok: false, fieldErrors: { currentPassword: "Current password is incorrect." } };
  return ok("Password changed successfully.");
}
export async function sendPasswordResetEmailAction() { await wait(); return ok("We've sent a password reset link."); }
export async function updatePreferencesAction(_p: ActionState, _f: FormData) { await wait(); return ok("Preferences saved."); }
export async function toggleSavedTemplateAction(slug: string, save: boolean) { await wait(200); return ok(save ? `${slug} saved.` : `${slug} removed.`); }
export async function deleteAccountAction(_p: ActionState, f: FormData): Promise<ActionState> {
  await wait();
  if (f.get("confirmation") !== "DELETE") return { ok: false, fieldErrors: { confirmation: "Type DELETE in capital letters to confirm." } };
  return nav("/");
}
