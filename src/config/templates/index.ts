import type { ResumeTemplate, TemplateCategory } from "@/types/resume";
import { templateCatalog } from "./catalog";
import { tierOf } from "@/config/pricing";

/** Library categories, in display order. Updated in place from the database (Admin → Templates). */
export const templateCategories: TemplateCategory[] = [
  "Professional",
  "Modern",
  "Minimal",
  "Executive",
  "Creative",
  "Corporate",
  "Student & Graduate",
  "Experienced Professional",
  "Technology & IT",
  "Academic",
];

/** Every known template, active or not (code catalog + versions added in the admin panel). */
export const allTemplates: ResumeTemplate[] = [...templateCatalog];
/** All active templates. Updated in place from the database. */
export const resumeTemplates: ResumeTemplate[] = templateCatalog.filter((template) => template.isActive !== false);

/** Template row as stored in public.templates. */
export interface TemplateRow {
  slug: string;
  name: string;
  category: string;
  description: string;
  layout_component: string;
  layout_type: string;
  style: string;
  color_options: unknown;
  preview_config: Record<string, unknown> | null;
  is_premium: boolean;
  is_active: boolean;
  sort_order: number;
}

const knownVariants = new Set(templateCatalog.map((t) => t.variant));

/** Builds a template from its database row, filling gaps from the code catalog. Returns null for unknown layouts. */
export function templateFromRow(row: TemplateRow): ResumeTemplate | null {
  if (!knownVariants.has(row.layout_component as ResumeTemplate["variant"])) return null;
  const preview = (row.preview_config ?? {}) as Record<string, unknown>;
  const code = templateCatalog.find((t) => t.slug === row.slug) ?? templateCatalog.find((t) => t.slug === preview.base) ?? templateCatalog.find((t) => t.variant === row.layout_component)!;
  const accents = Array.isArray(row.color_options) ? row.color_options.filter((c): c is string => typeof c === "string" && /^#[0-9a-fA-F]{6}$/.test(c)) : [];
  return {
    ...code,
    slug: row.slug,
    name: row.name,
    category: row.category as TemplateCategory,
    description: row.description || code.description,
    variant: row.layout_component as ResumeTemplate["variant"],
    accents: accents.length ? accents : code.accents,
    pairing: (typeof preview.default_font === "string" ? preview.default_font : code.pairing) as ResumeTemplate["pairing"],
    access: row.is_premium ? "premium" : "free",
    isActive: row.is_active,
    editorialRank: row.sort_order,
    addedAt: typeof preview.added_at === "string" ? preview.added_at : code.addedAt,
  };
}

/** Replace the catalog with the database version (server and browser). */
export function setTemplateCatalog(rows: TemplateRow[], categories: string[]) {
  const built = rows.map(templateFromRow).filter((t): t is ResumeTemplate => t !== null);
  if (!built.length) return;
  const extra = templateCatalog.filter((t) => !built.some((b) => b.slug === t.slug)).map((t) => ({ ...t, isActive: false }));
  allTemplates.splice(0, allTemplates.length, ...built, ...extra);
  resumeTemplates.splice(0, resumeTemplates.length, ...built.filter((t) => t.isActive !== false).sort((a, b) => a.editorialRank - b.editorialRank));
  if (categories.length) templateCategories.splice(0, templateCategories.length, ...categories);
  newest.value = resumeTemplates.reduce((latest, template) => (template.addedAt > latest ? template.addedAt : latest), "");
}

export function getTemplateBySlug(slug: string | null | undefined): ResumeTemplate | undefined {
  if (!slug) return undefined;
  return resumeTemplates.find((template) => template.slug === slug);
}

export function getTemplateByVariant(variant: string): ResumeTemplate | undefined {
  return templateCatalog.find((template) => template.variant === variant);
}

/** Any template, including inactive ones (existing CVs keep working when a template is hidden). */
export const getAnyTemplateBySlug = (slug: string | null | undefined) => (slug ? allTemplates.find((t) => t.slug === slug) : undefined);

export const isPremiumTemplate = (template: ResumeTemplate) => template.access === "premium";

/** Plans that unlock premium templates (subscriptions arrive in a later phase). */
export const PREMIUM_PLANS = ["premium", "pro"] as const;

/** `plan` may be a plan id or a tier. */
export function canUseTemplate(template: ResumeTemplate, plan: string | null | undefined): boolean {
  return !isPremiumTemplate(template) || (PREMIUM_PLANS as readonly string[]).includes(tierOf(plan));
}

/** Templates added most recently get a "New" label. */
const newest = { value: resumeTemplates.reduce((latest, template) => (template.addedAt > latest ? template.addedAt : latest), "") };
export const newestAddedAt = () => newest.value;
export const isNewTemplate = (template: ResumeTemplate) => template.addedAt === newest.value;
