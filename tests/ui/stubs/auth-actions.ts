// UI-test stand-ins for the real server actions (the real ones are tested separately).
import type { ActionState } from "@/lib/flash-shared";
import { safeNextPath, validateConfirm, validateEmail, validateName, validateNewPassword } from "@/lib/validation";
import { nav, wait } from "./nav";
const t = (f: FormData, k: string) => String(f.get(k) ?? "");
export async function registerAction(_p: ActionState, f: FormData): Promise<ActionState> {
  await wait();
  const values = { fullName: t(f, "fullName"), email: t(f, "email"), country: t(f, "country") };
  const fieldErrors = { fullName: validateName(t(f, "fullName")), email: validateEmail(t(f, "email")), password: validateNewPassword(t(f, "password")), confirmPassword: validateConfirm(t(f, "password"), t(f, "confirmPassword")), terms: f.get("terms") === "on" ? undefined : "Please accept the terms to continue." };
  if (Object.values(fieldErrors).some(Boolean)) return { ok: false, fieldErrors, values };
  if (values.email === "taken@example.com") return { ok: false, code: "duplicate", fieldErrors: { email: "An account with this email already exists." }, message: "An account with this email already exists. Try logging in or resetting your password.", values };
  return nav(`/verify-email?email=${encodeURIComponent(values.email)}`);
}
export async function loginAction(_p: ActionState, f: FormData): Promise<ActionState> {
  await wait();
  const email = t(f, "email");
  if (email === "unverified@example.com") return { ok: false, code: "unverified", message: "Please verify your email first. We can send you a new link.", values: { email } };
  if (t(f, "password") !== "Str0ng!Pass") return { ok: false, code: "invalid", message: "Incorrect email or password.", values: { email } };
  return nav(safeNextPath(t(f, "next")));
}
export async function logoutAction() { return nav("/login"); }
export async function forgotPasswordAction(_p: ActionState, f: FormData): Promise<ActionState> {
  await wait();
  return { ok: true, message: "If an account exists for that email, we've sent a link to reset your password. Check your inbox and spam folder.", values: { email: t(f, "email") } };
}
export async function resetPasswordAction(_p: ActionState, f: FormData): Promise<ActionState> {
  await wait();
  const fieldErrors = { password: validateNewPassword(t(f, "password")), confirmPassword: validateConfirm(t(f, "password"), t(f, "confirmPassword")) };
  if (Object.values(fieldErrors).some(Boolean)) return { ok: false, fieldErrors };
  return nav("/dashboard");
}
export async function resendVerificationAction(_p: ActionState, f: FormData): Promise<ActionState> {
  await wait();
  return { ok: true, message: "If this email is waiting for verification, a new link is on its way.", values: { email: t(f, "email") } };
}
export async function googleSignInAction(): Promise<ActionState> {
  return { ok: false, message: "Google sign-in needs to be configured first (see SETUP-PHASE-3.md)." };
}
