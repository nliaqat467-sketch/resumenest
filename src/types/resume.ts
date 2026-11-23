import type { FontPairingKey } from "@/config/fonts";

export type TemplateVariant =
  | "scholarly"
  | "faculty"
  | "terminal"
  | "chronicle"
  | "zenith"
  | "pulse"
  | "galaxy"
  | "canvas"
  | "mosaic"
  | "sunrise"
  | "paper"
  | "swiss"
  | "line"
  | "regent"
  | "capital"
  | "summit"
  | "slate"
  | "metro"
  | "axis"
  | "ledger"
  | "charter"
  | "scholar"
  | "spark"
  | "standard"
  | "noir"
  | "bloom"
  | "vertex"
  | "atelier"
  | "modern"
  | "minimalist"
  | "creative"
  | "executive"
  | "corporate"
  | "professional"
  | "ats"
  | "student";

/** Built-in categories; admins can add more (Admin → Templates), so any string is allowed. */
export type TemplateCategory =
  | (string & {})
  | "Professional"
  | "Modern"
  | "Minimal"
  | "Executive"
  | "Creative"
  | "Corporate"
  | "Student & Graduate"
  | "Experienced Professional"
  | "Technology & IT"
  | "Academic";

export type TemplateLayout = "one-column" | "two-column";
export type TemplateStyle = "modern" | "traditional";
export type TemplateAccess = "free" | "premium";
export type ColorFamily = "purple" | "blue" | "green" | "red" | "gold" | "neutral";
/** Which fictional demo CV a template previews with. */
export type SampleDataset = "professional" | "student" | "tech" | "academic" | "senior";

export interface ResumeExperience {
  role: string;
  company: string;
  period: string;
  bullets: string[];
}

export interface ResumeEducation {
  school: string;
  degree: string;
  period: string;
}

export interface ResumeProject {
  name: string;
  description: string;
}

export type PhotoShape = "circle" | "rounded" | "square";

export interface ResumeData {
  /** Profile picture as a URL or data URL. Empty string = no photo yet. */
  photo: string;
  name: string;
  title: string;
  email: string;
  phone: string;
  location: string;
  summary: string;
  experience: ResumeExperience[];
  education: ResumeEducation[];
  skills: string[];
  languages: string[];
  certifications: string[];
  projects: ResumeProject[];
}

/**
 * Template catalog entry. The visual design lives in a layout component
 * (src/components/resume/layouts/*); everything users filter, sort or unlock by lives here.
 */
export interface ResumeTemplate {
  slug: string;
  name: string;
  category: TemplateCategory;
  /** Layout component key. */
  variant: TemplateVariant;
  description: string;
  /** Color themes. The first one is the default. */
  accents: readonly string[];
  dataset: SampleDataset;
  /** Default font pairing for this template. */
  pairing: FontPairingKey;
  photoShape: PhotoShape;
  /** False for templates that stay photo-free (ATS-focused designs). */
  supportsPhoto: boolean;
  layout: TemplateLayout;
  style: TemplateStyle;
  access: TemplateAccess;
  atsFriendly: boolean;
  features: string[];
  /** ISO date the template was added (used by "Newest"). */
  addedAt: string;
  /** Lower = shown earlier in "Recommended". */
  editorialRank: number;
  /** Set to false to hide a template without deleting it. */
  isActive?: boolean;
  badge?: string;
}
