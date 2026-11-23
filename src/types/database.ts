/**
 * Database types matching supabase/migrations. Keep in sync with the SQL
 * (or regenerate with: npx supabase gen types typescript --project-id <ref> > src/types/database.ts).
 */

export type CareerLevel = "student" | "fresh_graduate" | "experienced" | "freelancer" | "career_changer";
export type CvStyle = "modern" | "minimalist" | "creative" | "corporate" | "executive";
export type PlanName = "free" | "premium" | "pro";
export type ThemePreference = "light" | "dark" | "system";
export type LanguageCode = "en" | "ur" | "ar" | "hi" | "es" | "fr" | "de";
export type ActivityType =
  | "account_created"
  | "signed_in"
  | "email_verified"
  | "profile_updated"
  | "avatar_updated"
  | "email_change_requested"
  | "password_changed"
  | "preferences_updated"
  | "onboarding_completed"
  | "template_saved"
  | "template_removed"
  | "template_selected"
  | "data_exported"
  | "resume_created"
  | "resume_updated"
  | "resume_deleted"
  | "payment"
  | "payment_failed"
  | "subscription_canceled"
  | "subscription_resumed";

type Timestamps = { created_at: string; updated_at: string };

export interface ProfileRow extends Timestamps {
  id: string;
  full_name: string;
  email: string;
  avatar_url: string | null;
  country: string | null;
  account_status: "active" | "suspended";
  suspended_at: string | null;
  suspended_reason: string | null;
}

export interface PreferencesRow extends Timestamps {
  id: string;
  user_id: string;
  preferred_language: LanguageCode;
  preferred_theme: ThemePreference;
  preferred_currency: string;
}

export interface ActivityRow {
  id: string;
  user_id: string;
  activity_type: ActivityType;
  description: string;
  created_at: string;
}

export interface OnboardingRow extends Timestamps {
  id: string;
  user_id: string;
  completed: boolean;
  career_level: CareerLevel | null;
  target_job_title: string | null;
  preferred_cv_style: CvStyle | null;
  completed_at: string | null;
}

export interface SubscriptionRow extends Timestamps {
  id: string;
  user_id: string;
  /** A plan id (public.plans). The built-in ones are free / premium / pro. */
  plan: string;
  status: "active" | "trialing" | "past_due" | "canceled" | "expired";
  billing_interval: "monthly" | "yearly";
  canceled_at: string | null;
  current_period_end: string | null;
  current_period_start?: string | null;
  provider?: "" | "manual" | "stripe" | "safepay";
  cancel_at_period_end?: boolean;
  scheduled_plan?: string | null;
  scheduled_interval?: "monthly" | "yearly" | null;
  scheduled_period_end?: string | null;
  last_payment_failed_at?: string | null;
  payment_failure_message?: string | null;
  provider_customer_id: string | null;
  provider_subscription_id: string | null;
}

export interface SavedTemplateRow {
  id: string;
  user_id: string;
  template_slug: string;
  created_at: string;
}

export interface TemplateRow {
  id: string;
  slug: string;
  name: string;
  category: string;
  description: string;
  thumbnail: string | null;
  layout_component: string;
  layout_type: "one-column" | "two-column";
  style: "modern" | "traditional";
  color_options: string[];
  font_options: string[];
  preview_config: Record<string, unknown>;
  is_premium: boolean;
  is_active: boolean;
  sort_order: number;
  created_at: string;
  updated_at: string;
}

export interface TemplateSelectionRow {
  user_id: string;
  template_slug: string;
  accent: string | null;
  font_pairing: string | null;
  text_scale: number;
  show_photo: boolean;
  selected_at: string;
  updated_at: string;
}

export interface ResumeRow {
  id: string;
  user_id: string;
  title: string;
  template_slug: string;
  design: Record<string, unknown>;
  data: Record<string, unknown>;
  version: number;
  created_at: string;
  updated_at: string;
}

export interface CoverLetterRow {
  id: string;
  user_id: string;
  resume_id: string | null;
  title: string;
  company: string;
  job_title: string;
  body: string;
  created_at: string;
  updated_at: string;
}

export interface AiUsageRow {
  id: string;
  user_id: string;
  feature: string;
  status: "pending" | "completed" | "refunded";
  created_at: string;
  finished_at: string | null;
}

type Table<Row, Insert, Update> = { Row: Row; Insert: Insert; Update: Update; Relationships: [] };

export interface Database {
  public: {
    Tables: {
      profiles: Table<ProfileRow, Pick<ProfileRow, "id" | "email"> & Partial<ProfileRow>, Partial<Pick<ProfileRow, "full_name" | "avatar_url" | "country">>>;
      user_preferences: Table<PreferencesRow, Pick<PreferencesRow, "user_id"> & Partial<PreferencesRow>, Partial<Pick<PreferencesRow, "preferred_language" | "preferred_theme" | "preferred_currency">>>;
      user_activity: Table<ActivityRow, Pick<ActivityRow, "user_id" | "activity_type"> & Partial<Pick<ActivityRow, "description">>, never>;
      user_onboarding: Table<
        OnboardingRow,
        Pick<OnboardingRow, "user_id"> & Partial<OnboardingRow>,
        Partial<Pick<OnboardingRow, "completed" | "career_level" | "target_job_title" | "preferred_cv_style" | "completed_at">>
      >;
      subscriptions: Table<SubscriptionRow, Pick<SubscriptionRow, "user_id"> & Partial<SubscriptionRow>, Partial<SubscriptionRow>>;
      saved_templates: Table<SavedTemplateRow, Pick<SavedTemplateRow, "user_id" | "template_slug">, never>;
      templates: Table<TemplateRow, never, never>;
      user_template_selections: Table<
        TemplateSelectionRow,
        Pick<TemplateSelectionRow, "user_id" | "template_slug"> & Partial<Pick<TemplateSelectionRow, "accent" | "font_pairing" | "text_scale" | "show_photo">>,
        Partial<Pick<TemplateSelectionRow, "template_slug" | "accent" | "font_pairing" | "text_scale" | "show_photo">>
      >;
      cover_letters: Table<
        CoverLetterRow,
        Pick<CoverLetterRow, "title" | "body"> & Partial<Pick<CoverLetterRow, "user_id" | "resume_id" | "company" | "job_title">>,
        Partial<Pick<CoverLetterRow, "resume_id" | "title" | "company" | "job_title" | "body">>
      >;
      ai_usage: Table<AiUsageRow, never, never>;
      pdf_downloads: Table<{ id: string; user_id: string; resume_id: string | null; created_at: string }, never, never>;
      plans: Table<import("@/types/admin").AdminPlanRow & { created_at: string; updated_at: string }, never, never>;
      platform_settings: Table<import("@/types/platform").PlatformSettings & { id: number; updated_by: string | null }, never, never>;
      template_categories: Table<{ name: string; sort_order: number; is_active: boolean; created_at: string }, never, never>;
      cover_letter_templates: Table<import("@/types/platform").CoverLetterTemplate & { created_at: string; updated_at: string }, never, never>;
      admin_audit_log: Table<import("@/types/admin").AuditEntry, never, never>;
      user_roles: Table<{ user_id: string; role: import("@/types/admin").AdminRole; granted_by: string | null; created_at: string }, never, never>;
      payments: Table<{ id: string; user_id: string | null; plan: string | null; amount: number; currency: string; status: string; provider: string; provider_payment_id: string | null; failure_reason: string | null; created_at: string }, never, never>;
      resumes: Table<
        ResumeRow,
        Pick<ResumeRow, "title" | "template_slug" | "design" | "data"> & Partial<Pick<ResumeRow, "user_id">>,
        Partial<Pick<ResumeRow, "title" | "template_slug" | "design" | "data">>
      >;
    };
    Views: Record<string, never>;
    Functions: {
      template_popularity: { Args: Record<string, never>; Returns: { template_slug: string; score: number }[] };
      resume_limit: { Args: { plan: string }; Returns: number | null };
      start_ai_request: { Args: { p_feature: string }; Returns: string };
      record_pdf_download: { Args: { p_resume?: string | null }; Returns: number | null };
      pdf_downloads_left: { Args: Record<string, never>; Returns: number | null };
      complete_ai_usage: { Args: { p_usage: string; p_input?: number | null; p_output?: number | null; p_model?: string | null }; Returns: boolean };
      my_access: { Args: Record<string, never>; Returns: Record<string, unknown> };
      admin_role: { Args: { p_user?: string }; Returns: string | null };
      is_admin: { Args: { p_min?: string }; Returns: boolean };
      admin_log: { Args: { p_action: string; p_target_type: string; p_target_id: string; p_details?: Record<string, unknown> }; Returns: undefined };
      admin_set_account_status: { Args: { p_user: string; p_status: string; p_reason?: string | null }; Returns: undefined };
      admin_set_role: { Args: { p_user: string; p_role: string | null }; Returns: undefined };
      admin_update_subscription: { Args: { p_user: string; p_plan: string; p_status: string; p_interval?: string; p_period_end?: string | null }; Returns: undefined };
      admin_upsert_plan: { Args: { p_plan: Record<string, unknown> }; Returns: string };
      admin_upsert_template: { Args: { p_template: Record<string, unknown> }; Returns: string };
      admin_upsert_category: { Args: { p_name: string; p_new_name?: string | null; p_sort?: number | null; p_active?: boolean | null }; Returns: undefined };
      admin_delete_category: { Args: { p_name: string }; Returns: undefined };
      admin_upsert_cover_letter_template: { Args: { p_template: Record<string, unknown> }; Returns: string };
      admin_update_settings: { Args: { p_settings: Record<string, unknown> }; Returns: undefined };
      release_ai_usage: { Args: { p_usage: string }; Returns: boolean };
    };
    Enums: Record<string, never>;
    CompositeTypes: Record<string, never>;
  };
}
