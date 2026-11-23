import { setBranding } from "@/config/brand";
import { planFromRow, setPlans } from "@/config/pricing";
import { setTemplateCatalog, type TemplateRow } from "@/config/templates";
import type { PlatformSettings } from "@/types/platform";

/**
 * Live platform data managed in the admin panel: plans, template catalog, categories and settings.
 * Loaded from the database on the server (lib/platform/load.ts) and handed to the browser,
 * then applied to the shared config modules so every page uses the same values.
 */
export interface RuntimeData {
  plans: Parameters<typeof planFromRow>[0][];
  templates: TemplateRow[];
  categories: string[];
  settings: PlatformSettings | null;
}

let appliedKey = "";

export function applyRuntime(data: RuntimeData | null) {
  if (!data) return;
  const key = JSON.stringify([data.plans.length, data.templates.length, data.settings?.updated_at, data.categories.join("|"), data.plans.map((p) => p.id + p.price_monthly + p.name).join(), data.templates.map((t) => t.slug + t.is_active + t.is_premium + t.name + t.category).join()]);
  if (key === appliedKey) return;
  appliedKey = key;
  if (data.plans.length) setPlans(data.plans.map(planFromRow));
  if (data.templates.length) setTemplateCatalog(data.templates, data.categories);
  if (data.settings) setBranding(data.settings);
}
