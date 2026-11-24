/** public.platform_settings (one row). Nothing secret: the AI key stays in server env vars. */
export interface PlatformSettings {
  app_name: string;
  short_name: string;
  tagline: string;
  support_email: string;
  logo_url: string | null;
  maintenance_mode: boolean;
  maintenance_message: string;
  announcement_active: boolean;
  announcement_text: string;
  announcement_tone: "info" | "success" | "warning";
  announcement_link: string;
  ai_enabled: boolean;
  ai_model_override: string;
  ai_input_cost_per_million: number;
  ai_output_cost_per_million: number;
  ai_alert_daily_requests: number;
  /** Billing: seller details printed on invoices. */
  business_name: string;
  business_address: string;
  business_tax_id: string;
  invoice_footer: string;
  /** PKR per 1 USD — only for revenue reports (customers are charged the plan's own PKR price). */
  usd_pkr_rate: number;
  renewal_reminder_days: number;
  past_due_grace_days: number;
  /** Manual payments (JazzCash/Easypaisa/bank): shown publicly on checkout. Admin switches the plan after checking the screenshot. */
  manual_payments_enabled: boolean;
  manual_method: string;
  manual_account_number: string;
  manual_account_name: string;
  /** WhatsApp number in international digits only, e.g. 923001234567. */
  manual_whatsapp: string;
  manual_instructions: string;
  updated_at: string;
}

export interface CoverLetterTemplate {
  id: string;
  name: string;
  description: string;
  body: string;
  is_active: boolean;
  sort_order: number;
}
