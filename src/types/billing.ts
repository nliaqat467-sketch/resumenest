export type Gateway = "stripe" | "safepay";

export interface BillingSubscription {
  plan: string;
  status: "active" | "trialing" | "past_due" | "canceled" | "expired";
  billing_interval: "monthly" | "yearly";
  provider: "" | "manual" | "stripe" | "safepay";
  current_period_start: string | null;
  current_period_end: string | null;
  cancel_at_period_end: boolean;
  scheduled_plan: string | null;
  scheduled_interval: "monthly" | "yearly" | null;
  scheduled_period_end: string | null;
  last_payment_failed_at: string | null;
  payment_failure_message: string | null;
}

export interface BillingUsage {
  resumes: number;
  cover_letters: number;
  pdf_downloads_month: number;
  ai_requests_month: number;
}

export interface PaymentItem {
  id: string;
  created_at: string;
  plan: string | null;
  amount: number;
  currency: string;
  status: "succeeded" | "failed" | "refunded" | "pending";
  provider: string;
  billing_interval: string | null;
  failure_reason: string | null;
  invoice_number: string | null;
}

export interface InvoiceItem {
  id: string;
  number: string;
  plan: string | null;
  plan_name: string;
  billing_interval: "monthly" | "yearly";
  period_start: string;
  period_end: string;
  amount: number;
  currency: string;
  status: "paid" | "refunded";
  provider: string;
  customer_name: string;
  customer_email: string;
  seller: { name?: string; address?: string; tax_id?: string; email?: string; footer?: string; app?: string };
  issued_at: string;
}

export interface BillingOverview {
  /** Plan that counts right now (after expiry, grace period and scheduled changes). */
  effectivePlan: string;
  subscription: BillingSubscription | null;
  usage: BillingUsage;
  payments: PaymentItem[];
  reminderDays: number;
  graceDays: number;
}

/** What the payment page may know (no secrets). */
export interface PaymentsAvailability {
  mode: "test" | "live";
  stripe: boolean;
  safepay: boolean;
  ready: boolean;
}
