import type { ActionState } from "@/lib/flash-shared";
import { nav, wait } from "./nav";
export async function completeOnboardingAction(_p: ActionState, f: FormData): Promise<ActionState> {
  await wait();
  (window as unknown as { __onboarding: Record<string, string> }).__onboarding = Object.fromEntries([...f.entries()].map(([k, v]) => [k, String(v)]));
  localStorage.setItem("__onboarding", JSON.stringify((window as unknown as { __onboarding: unknown }).__onboarding));
  return nav("/dashboard");
}
