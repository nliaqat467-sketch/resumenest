import "server-only";
import { createClient } from "@supabase/supabase-js";
import { applyRuntime, type RuntimeData } from "@/lib/platform/runtime";
import { isSupabaseConfigured, supabaseConfig } from "@/lib/supabase/config";
import type { PlatformSettings } from "@/types/platform";

/** Public platform data, cached in memory for a short time (admin changes show up within ~20 seconds). */
const TTL_MS = 20_000;
let cache: { at: number; data: RuntimeData | null } | null = null;
let inflight: Promise<RuntimeData | null> | null = null;

async function fetchRuntime(): Promise<RuntimeData | null> {
  if (!isSupabaseConfigured) return null;
  // Anonymous client: only public rows (active plans/templates, categories, settings) are readable.
  const supabase = createClient(supabaseConfig.url, supabaseConfig.anonKey, { auth: { persistSession: false, autoRefreshToken: false } });
  const [plans, templates, categories, settings] = await Promise.all([
    supabase.from("plans").select("*").eq("is_active", true).order("sort_order"),
    supabase.from("templates").select("slug, name, category, description, layout_component, layout_type, style, color_options, preview_config, is_premium, is_active, sort_order").order("sort_order"),
    supabase.from("template_categories").select("name, sort_order, is_active").eq("is_active", true).order("sort_order"),
    supabase.from("platform_settings").select("*").eq("id", 1).maybeSingle(),
  ]);
  if (plans.error && templates.error && settings.error) return null;
  return {
    plans: (plans.data ?? []) as RuntimeData["plans"],
    templates: (templates.data ?? []) as RuntimeData["templates"],
    categories: (categories.data ?? []).map((c: { name: string }) => c.name),
    settings: (settings.data as PlatformSettings | null) ?? null,
  };
}

/** Loads (or reuses) the live platform data and applies it to the shared config. */
export async function ensureRuntime(): Promise<RuntimeData | null> {
  if (cache && Date.now() - cache.at < TTL_MS) {
    applyRuntime(cache.data);
    return cache.data;
  }
  inflight ??= fetchRuntime()
    .catch(() => cache?.data ?? null)
    .then((data) => {
      cache = { at: Date.now(), data };
      inflight = null;
      return data;
    });
  const data = await inflight;
  applyRuntime(data);
  return data;
}

/** Called after an admin change so the next request reloads. */
export function invalidateRuntime() {
  cache = null;
}

export async function getPlatformSettings(): Promise<PlatformSettings | null> {
  return (await ensureRuntime())?.settings ?? null;
}
