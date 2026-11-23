import type { ColorFamily, ResumeTemplate, TemplateCategory } from "@/types/resume";

/* ------------------------------------------------------------------ */
/* Colors                                                             */
/* ------------------------------------------------------------------ */
export const colorFamilies: { key: ColorFamily; label: string; swatch: string }[] = [
  { key: "purple", label: "Purple", swatch: "#7c3aed" },
  { key: "blue", label: "Blue", swatch: "#2563eb" },
  { key: "green", label: "Green & teal", swatch: "#0f766e" },
  { key: "red", label: "Red & pink", swatch: "#db2777" },
  { key: "gold", label: "Gold & orange", swatch: "#c9a227" },
  { key: "neutral", label: "Black & grey", swatch: "#111827" },
];

/** Groups any hex color into one of six families (by hue / saturation). */
export function colorFamily(hex: string): ColorFamily {
  const n = parseInt(hex.replace("#", ""), 16);
  const r = ((n >> 16) & 255) / 255;
  const g = ((n >> 8) & 255) / 255;
  const b = (n & 255) / 255;
  const max = Math.max(r, g, b);
  const min = Math.min(r, g, b);
  const l = (max + min) / 2;
  const d = max - min;
  const s = d === 0 ? 0 : d / (1 - Math.abs(2 * l - 1));
  if (s < 0.25 || l < 0.12) return "neutral";
  let h = 0;
  if (max === r) h = ((g - b) / d) % 6;
  else if (max === g) h = (b - r) / d + 2;
  else h = (r - g) / d + 4;
  h = (h * 60 + 360) % 360;
  if (h < 20 || h >= 320) return "red";
  if (h < 65) return "gold";
  if (h < 185) return "green";
  if (h < 255) return "blue";
  return "purple";
}

/** First accent of a template in the requested family (used to tint thumbnails). */
export function accentForFamily(template: ResumeTemplate, family: ColorFamily | null): string {
  if (!family) return template.accents[0];
  return template.accents.find((accent) => colorFamily(accent) === family) ?? template.accents[0];
}

export const templateColorFamilies = (template: ResumeTemplate) => new Set(template.accents.map(colorFamily));

/* ------------------------------------------------------------------ */
/* Filters & sorting                                                  */
/* ------------------------------------------------------------------ */
export type SortKey = "recommended" | "newest" | "popular";

export interface LibraryFilters {
  query: string;
  category: TemplateCategory | null;
  style: "modern" | "traditional" | null;
  layout: "one-column" | "two-column" | null;
  photo: "with" | "without" | null;
  access: "free" | "premium" | null;
  color: ColorFamily | null;
}

export const emptyFilters: LibraryFilters = { query: "", category: null, style: null, layout: null, photo: null, access: null, color: null };

export function filterTemplates(templates: ResumeTemplate[], f: LibraryFilters): ResumeTemplate[] {
  const query = f.query.trim().toLowerCase();
  return templates.filter((t) => {
    if (query && !`${t.name} ${t.category} ${t.description}`.toLowerCase().includes(query)) return false;
    if (f.category && t.category !== f.category) return false;
    if (f.style && t.style !== f.style) return false;
    if (f.layout && t.layout !== f.layout) return false;
    if (f.photo === "with" && !t.supportsPhoto) return false;
    if (f.photo === "without" && t.supportsPhoto) return false;
    if (f.access && t.access !== f.access) return false;
    if (f.color && !templateColorFamilies(t).has(f.color)) return false;
    return true;
  });
}

export function sortTemplates(
  templates: ResumeTemplate[],
  sort: SortKey,
  options: { popularity?: Record<string, number>; preferredCategory?: string | null } = {},
): ResumeTemplate[] {
  const byRank = (a: ResumeTemplate, b: ResumeTemplate) => a.editorialRank - b.editorialRank;
  const list = [...templates];
  if (sort === "newest") return list.sort((a, b) => b.addedAt.localeCompare(a.addedAt) || byRank(a, b));
  if (sort === "popular") {
    const score = (t: ResumeTemplate) => options.popularity?.[t.slug] ?? 0;
    return list.sort((a, b) => score(b) - score(a) || byRank(a, b));
  }
  // Recommended: the user's preferred style first (from onboarding), then editorial order.
  const preferred = (t: ResumeTemplate) => (options.preferredCategory && t.category === options.preferredCategory ? 0 : 1);
  return list.sort((a, b) => preferred(a) - preferred(b) || byRank(a, b));
}

/** Filters ⇄ URL query string (so filtered views can be shared and survive navigation). */
export function filtersToParams(f: LibraryFilters, sort: SortKey): URLSearchParams {
  const params = new URLSearchParams();
  if (f.query) params.set("q", f.query);
  if (f.category) params.set("category", f.category);
  if (f.style) params.set("style", f.style);
  if (f.layout) params.set("layout", f.layout);
  if (f.photo) params.set("photo", f.photo);
  if (f.access) params.set("access", f.access);
  if (f.color) params.set("color", f.color);
  if (sort !== "recommended") params.set("sort", sort);
  return params;
}

export function filtersFromParams(params: URLSearchParams, categories: readonly string[]): { filters: LibraryFilters; sort: SortKey } {
  const pick = <T extends string>(key: string, allowed: readonly T[]): T | null => {
    const value = params.get(key);
    return value && (allowed as readonly string[]).includes(value) ? (value as T) : null;
  };
  return {
    filters: {
      query: (params.get("q") ?? "").slice(0, 60),
      category: pick("category", categories as TemplateCategory[]),
      style: pick("style", ["modern", "traditional"] as const),
      layout: pick("layout", ["one-column", "two-column"] as const),
      photo: pick("photo", ["with", "without"] as const),
      access: pick("access", ["free", "premium"] as const),
      color: pick("color", colorFamilies.map((c) => c.key)),
    },
    sort: pick("sort", ["recommended", "newest", "popular"] as const) ?? "recommended",
  };
}
