/**
 * The plan that counts RIGHT NOW for the signed-in user, decided by the database
 * (public.effective_plan via my_access): paid period end, grace period after a failed
 * renewal, scheduled downgrades and inactive plans are all taken into account.
 * Never decide the plan from subscriptions.status alone — an ended period can still say "active"
 * until the daily housekeeping runs.
 */
// eslint-disable-next-line @typescript-eslint/no-explicit-any
export async function currentPlanId(supabase: { rpc: (...args: any[]) => any }): Promise<string> {
  const { data, error } = await supabase.rpc("my_access");
  if (error || !data || typeof (data as { plan?: unknown }).plan !== "string") return "free";
  return (data as { plan: string }).plan;
}
