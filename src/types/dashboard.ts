import type { ActivityType, CareerLevel, CvStyle, LanguageCode, PlanName, ThemePreference } from "@/types/database";

/** Signed-in user as the dashboard needs it (built on the server from auth + profiles + subscriptions). */
export interface DashboardUser {
  id: string;
  email: string;
  fullName: string;
  firstName: string;
  avatarUrl: string | null;
  country: string | null;
  emailVerified: boolean;
  /** "email" or "google" */
  providers: string[];
  hasPassword: boolean;
  createdAt: string;
  lastSignInAt: string | null;
  /** Tier: what the plan unlocks. */
  plan: PlanName;
  /** The exact plan (may be a custom plan made in the admin panel). */
  planId: string;
  planName: string;
  /** PDF downloads left this month (null = unlimited). */
  pdfDownloadsLeft: number | null;
  /** Has an admin role (shows the Admin Panel link). The admin panel checks the role again on the server. */
  isAdmin?: boolean;
  pendingEmail: string | null;
}

export interface ActivityItem {
  id: string;
  type: ActivityType;
  description: string;
  createdAt: string;
}

export interface UserPreferences {
  language: LanguageCode;
  theme: ThemePreference;
  currency: string;
}

export interface OnboardingInfo {
  completed: boolean;
  careerLevel: CareerLevel | null;
  targetJobTitle: string | null;
  preferredCvStyle: CvStyle | null;
}

/** Resume summary shape prepared for Phase 4 (database resumes). */
export interface ResumeSummary {
  id: string;
  title: string;
  templateSlug: string;
  status: "draft" | "completed";
  updatedAt: string;
  /** "browser" = saved locally by the editor today; "cloud" = database (Phase 4). */
  storage: "browser" | "cloud";
}

/** The user's chosen template and style choices (user_template_selections). */
export interface TemplateSelection {
  templateSlug: string;
  accent: string | null;
  fontPairing: string | null;
  textScale: number;
  showPhoto: boolean;
  selectedAt: string;
}

/** Who is looking at the template library (null = signed-out visitor). */
export interface LibraryViewer {
  signedIn: boolean;
  plan: "free" | "premium" | "pro";
  selection: TemplateSelection | null;
  preferredCategory: string | null;
}

/** A CV saved to the account (public.resumes), already cleaned for rendering. */
export interface CloudResume {
  id: string;
  title: string;
  version: number;
  createdAt: string;
  updatedAt: string;
  doc: import("@/lib/resume/document").ResumeDocument;
}

export interface ResumeQuota {
  used: number;
  /** null = unlimited */
  limit: number | null;
  plan: string;
}

/** What the editor needs to know about AI (never includes the key). */
export interface EditorAiStatus {
  configured: boolean;
  signedIn: boolean;
  /** "free" for visitors. AI needs Premium (editor tools) or Pro (advanced tools). */
  plan: string;
}

export interface AiStatus {
  /** Is an AI provider key set on the server? (The key itself never leaves the server.) */
  configured: boolean;
  plan: string;
}
