// Browser stand-in for src/app/billing/actions.ts (the real ones are tested in servertest with fake gateways).
import { wait } from "./nav";
const g = globalThis as unknown as { __BILLING_CALLS?: unknown[] };
const log = (x: unknown) => { (g.__BILLING_CALLS ??= []).push(x); sessionStorage.setItem("__billing_calls", JSON.stringify([...JSON.parse(sessionStorage.getItem("__billing_calls") ?? "[]"), x])); };
export async function startCheckoutAction(input: { plan: string; interval: string; provider: string }) {
  log(input);
  await wait(150);
  if (input.plan === "pro" && input.interval === "yearly" && input.provider === "stripe" && localStorage.getItem("__fail_checkout")) return { ok: false, message: "The payment service didn't respond. Please try again in a minute." };
  return { ok: true, url: `index.html?page=${encodeURIComponent("/__gateway")}&q=${encodeURIComponent(`provider=${input.provider}`)}` };
}
export async function setRenewalAction(cancel: boolean) {
  log({ cancel });
  await wait(100);
  return { ok: true, message: cancel ? "Renewal turned off. You keep your plan until the end of the paid period." : "Renewal turned back on." };
}
export async function cardPortalAction() {
  log({ portal: true });
  await wait(100);
  return { ok: true, url: `index.html?page=${encodeURIComponent("/__gateway")}&q=portal=1` };
}
