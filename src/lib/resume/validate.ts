import { fontPairingKeys, type FontPairingKey } from "@/config/fonts";
import { tierOf } from "@/config/pricing";
import { getAnyTemplateBySlug, getTemplateBySlug } from "@/config/templates";
import type { ResumeDesign, ResumeDocument } from "@/lib/resume/document";
import type { PhotoShape, ResumeData } from "@/types/resume";

/**
 * Server-side cleaning of a CV sent by the browser. Nothing from the client is trusted:
 * unknown keys are dropped, text is trimmed to sensible lengths, lists are capped,
 * and only known template / font / colour / size values are accepted.
 */

export const LIMITS = {
  title: 80,
  short: 160,
  long: 3000,
  listItems: 40,
  bullets: 12,
  entries: 20,
} as const;

const shapes: PhotoShape[] = ["circle", "rounded", "square"];
const textScales = [0.9, 1, 1.1];

const text = (value: unknown, max: number = LIMITS.short) => (typeof value === "string" ? value.replace(/\u0000/g, "").slice(0, max) : "");
const list = (value: unknown, max: number = LIMITS.listItems, itemMax: number = LIMITS.short) =>
  Array.isArray(value) ? value.filter((item): item is string => typeof item === "string").slice(0, max).map((item) => text(item, itemMax)) : [];
const objects = (value: unknown) =>
  Array.isArray(value) ? value.filter((item): item is Record<string, unknown> => Boolean(item) && typeof item === "object" && !Array.isArray(item)).slice(0, LIMITS.entries) : [];

export function cleanTitle(value: unknown): string | null {
  const title = typeof value === "string" ? value.replace(/\s+/g, " ").trim().slice(0, LIMITS.title) : "";
  return title.length ? title : null;
}

export function cleanDesign(value: unknown): ResumeDesign | null {
  if (!value || typeof value !== "object") return null;
  const raw = value as Record<string, unknown>;
  const template = getAnyTemplateBySlug(typeof raw.templateSlug === "string" ? raw.templateSlug : null);
  if (!template) return null;
  const accent = typeof raw.accent === "string" && /^#[0-9a-fA-F]{6}$/.test(raw.accent) ? raw.accent : template.accents[0];
  const pairing = typeof raw.pairing === "string" && (fontPairingKeys as string[]).includes(raw.pairing) ? (raw.pairing as FontPairingKey) : template.pairing;
  const photoShape = shapes.includes(raw.photoShape as PhotoShape) ? (raw.photoShape as PhotoShape) : template.photoShape;
  const textScale = textScales.includes(Number(raw.textScale)) ? Number(raw.textScale) : 1;
  return { templateSlug: template.slug, accent, pairing, photoShape, showPhoto: raw.showPhoto !== false, textScale };
}

/** `photoPrefix`: the only URL prefix accepted for photos (the user's own storage folder). */
export function cleanData(value: unknown, photoPrefix: string | null): ResumeData | null {
  if (!value || typeof value !== "object" || Array.isArray(value)) return null;
  const raw = value as Record<string, unknown>;
  const photo = typeof raw.photo === "string" && photoPrefix && raw.photo.startsWith(photoPrefix) && raw.photo.length < 600 && !/[\s"'<>]/.test(raw.photo) ? raw.photo : "";
  return {
    photo,
    name: text(raw.name),
    title: text(raw.title),
    email: text(raw.email),
    phone: text(raw.phone),
    location: text(raw.location),
    summary: text(raw.summary, LIMITS.long),
    experience: objects(raw.experience).map((job) => ({
      role: text(job.role),
      company: text(job.company),
      period: text(job.period, 60),
      bullets: list(job.bullets, LIMITS.bullets, 500),
    })),
    education: objects(raw.education).map((item) => ({ school: text(item.school), degree: text(item.degree), period: text(item.period, 60) })),
    skills: list(raw.skills),
    languages: list(raw.languages),
    certifications: list(raw.certifications, LIMITS.listItems, 240),
    projects: objects(raw.projects).map((item) => ({ name: text(item.name), description: text(item.description, 500) })),
  };
}

export function cleanDocument(value: unknown, photoPrefix: string | null): ResumeDocument | null {
  if (!value || typeof value !== "object") return null;
  const raw = value as Record<string, unknown>;
  const design = cleanDesign(raw.design);
  const data = cleanData(raw.data, photoPrefix);
  return design && data ? { version: 1, design, data } : null;
}

/** Public URL prefix of a user's CV-photo folder (e.g. https://x.supabase.co/storage/v1/object/public/resume-photos/<uid>/). */
export function photoPrefixFor(supabaseUrl: string, userId: string) {
  return `${supabaseUrl.replace(/\/$/, "")}/storage/v1/object/public/resume-photos/${userId}/`;
}

/**
 * Free plan = basic customization: the template's own colours and font, standard text size.
 * Premium/Pro = advanced customization: any colour, all font pairings, text size.
 */
export function basicDesign(design: ResumeDesign): ResumeDesign {
  const template = getAnyTemplateBySlug(design.templateSlug);
  if (!template) return design;
  return {
    ...design,
    accent: template.accents.includes(design.accent) ? design.accent : template.accents[0],
    pairing: template.pairing,
    textScale: 1,
  };
}

/** `plan` may be a plan id or a tier. */
export const hasAdvancedCustomization = (plan: string | null | undefined) => tierOf(plan) !== "free";
