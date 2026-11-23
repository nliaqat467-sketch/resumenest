import type { MetadataRoute } from "next";
import { resumeTemplates } from "@/config/templates";
import { publicRoutes } from "@/config/site";
import { publicEnv } from "@/lib/env";
import { ensureRuntime } from "@/lib/platform/load";

export const revalidate = 3600;

const priority: Record<string, number> = { "/": 1, "/templates": 0.9, "/pricing": 0.9, "/builder": 0.8, "/features": 0.8 };

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  await ensureRuntime(); // current template list from the database (hidden templates are left out)
  const pages = publicRoutes
    .filter((route) => !["/design-system", "/forgot-password", "/verify-email", "/login"].includes(route))
    .map((route) => ({ url: `${publicEnv.siteUrl}${route}`, changeFrequency: "weekly" as const, priority: priority[route] ?? 0.5 }));
  const templates = resumeTemplates.map((t) => ({ url: `${publicEnv.siteUrl}/templates/${t.slug}`, changeFrequency: "monthly" as const, priority: 0.7 }));
  return [...pages, ...templates];
}
