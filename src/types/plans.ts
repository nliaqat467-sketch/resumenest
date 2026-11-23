/** A plan id (e.g. "free", "premium", "pro" or one created in the admin panel). */
export type PlanId = string;
/** What a plan unlocks. Every plan belongs to one tier. */
export type PlanTier = "free" | "premium" | "pro";
export type BillingInterval = "monthly" | "yearly";

export interface PricingPlan {
  id: PlanId;
  name: string;
  tagline: string;
  tier: PlanTier;
  /** Price per month in USD (Stripe), for each billing interval. Yearly = charged 12 × this once a year. */
  price: Record<BillingInterval, number>;
  /** Price per month in PKR (Safepay). 0 = not sold in PKR. */
  pricePkr: Record<BillingInterval, number>;
  currency: string;
  features: string[];
  /** null = unlimited */
  limits: { resumes: number | null; pdfPerMonth: number | null };
  isPublic: boolean;
  cta: string;
  href: string;
  highlighted?: boolean;
  badge?: string;
  sortOrder: number;
}
