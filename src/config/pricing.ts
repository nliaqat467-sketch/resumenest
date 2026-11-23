import { resumeTemplates } from "@/config/templates";
import type { PlanTier, PricingPlan } from "@/types/plans";

/* ==================================================================
 * PLANS — the earning model.
 * The live values come from the database (public.plans), edited in
 * Admin → Subscriptions. The list below is only the fallback used before
 * the database is connected (it matches the seeded rows).
 * Limits are enforced in the database (resume_limit, pdf_download_limit,
 * ai_feature_plan); the app reads them for display. There are no AI credits
 * and no AI daily limits: AI access depends only on the plan.
 * ================================================================== */
export type { PlanId, PlanTier } from "@/types/plans";

// (computed lazily: config/templates imports this file too)
const freeTemplateCount = () => resumeTemplates.filter((t) => t.access === "free").length;

const ctaFor = (plan: Pick<PricingPlan, "id" | "tier" | "name">) => (plan.tier === "free" ? "Start for Free" : `Go ${plan.name}`);

export function planFromRow(row: {
  id: string; name: string; tagline: string; tier: string; price_monthly: number | string; price_yearly: number | string; currency: string;
  features: unknown; resume_limit: number | null; pdf_monthly_limit: number | null; is_public: boolean;
  price_pkr_monthly?: number | string; price_pkr_yearly?: number | string;
  highlighted: boolean; badge: string; sort_order: number;
}): PricingPlan {
  const tier = (["free", "premium", "pro"].includes(row.tier) ? row.tier : "free") as PlanTier;
  const plan = {
    id: row.id,
    name: row.name,
    tagline: row.tagline,
    tier,
    price: { monthly: Number(row.price_monthly), yearly: Number(row.price_yearly) },
    pricePkr: { monthly: Number(row.price_pkr_monthly ?? 0), yearly: Number(row.price_pkr_yearly ?? 0) },
    currency: row.currency,
    features: Array.isArray(row.features) ? row.features.filter((f): f is string => typeof f === "string") : [],
    limits: { resumes: row.resume_limit, pdfPerMonth: row.pdf_monthly_limit },
    isPublic: row.is_public,
    cta: "",
    href: tier === "free" ? "/register" : `/checkout?plan=${row.id}`,
    highlighted: row.highlighted,
    badge: row.badge || undefined,
    sortOrder: row.sort_order,
  };
  plan.cta = ctaFor(plan);
  return plan;
}

const defaultPlans: PricingPlan[] = [
  {
    id: "free", name: "Free", tagline: "Make your first CV.", tier: "free", price: { monthly: 0, yearly: 0 }, pricePkr: { monthly: 0, yearly: 0 }, currency: "USD",
    features: ["14 free templates", "1 CV saved to your account", "Basic customization", "3 PDF downloads a month", "ATS score and job keyword check"],
    limits: { resumes: 1, pdfPerMonth: 3 }, isPublic: true, cta: "Start for Free", href: "/register", sortOrder: 1,
  },
  {
    id: "premium", name: "Premium", tagline: "Everything you need to get hired.", tier: "premium", price: { monthly: 7, yearly: 5 }, pricePkr: { monthly: 1999, yearly: 1499 }, currency: "USD",
    features: ["All templates, including premium", "Unlimited CVs", "Unlimited PDF downloads", "Advanced customization", "AI writing tools: summary, achievements, skills, improve text"],
    limits: { resumes: null, pdfPerMonth: null }, isPublic: true, cta: "Go Premium", href: "/checkout?plan=premium", highlighted: true, badge: "Most Popular", sortOrder: 2,
  },
  {
    id: "pro", name: "Pro", tagline: "For serious career moves.", tier: "pro", price: { monthly: 15, yearly: 12 }, pricePkr: { monthly: 3999, yearly: 2999 }, currency: "USD",
    features: ["Everything in Premium", "AI Resume Generator", "AI cover letters", "AI recruiter review for each job", "Priority support"],
    limits: { resumes: null, pdfPerMonth: null }, isPublic: true, cta: "Go Pro", href: "/checkout?plan=pro", sortOrder: 3,
  },
];

/** Every active plan (including private ones admins can assign). Updated in place from the database. */
export const allPlans: PricingPlan[] = [...defaultPlans];
/** Plans shown on the pricing page. Updated in place from the database. */
export const pricingPlans: PricingPlan[] = defaultPlans.filter((p) => p.isPublic);

/** Replace the plan list (called with database rows on the server and in the browser). */
export function setPlans(plans: PricingPlan[]) {
  if (!plans.length || !plans.some((p) => p.id === "free")) return;
  const sorted = [...plans].sort((a, b) => a.sortOrder - b.sortOrder);
  allPlans.splice(0, allPlans.length, ...sorted);
  pricingPlans.splice(0, pricingPlans.length, ...sorted.filter((p) => p.isPublic));
}

export const planById = (id: string | null | undefined) => allPlans.find((p) => p.id === id);
/** The tier a plan id belongs to (unknown → free). Tier names also work. */
export const tierOf = (plan: string | null | undefined): PlanTier =>
  planById(plan)?.tier ?? ((plan === "premium" || plan === "pro" ? plan : "free") as PlanTier);
export const planName = (plan: string | null | undefined) => planById(plan)?.name ?? (tierOf(plan) === "free" ? "Free" : tierOf(plan) === "pro" ? "Pro" : "Premium");
export const resumeLimitFor = (plan: string | null | undefined) => (planById(plan) ?? planById("free"))?.limits.resumes ?? 1;
export const pdfLimitFor = (plan: string | null | undefined) => {
  const found = planById(plan) ?? planById("free");
  return found ? found.limits.pdfPerMonth : 3;
};

/** Which tier each AI tool needs. Free has no AI. (DB: public.ai_feature_plan) */
export const aiFeaturePlan = {
  summary: "premium",
  experience: "premium",
  skills: "premium",
  improve: "premium",
  cover_letter: "pro",
  ats_review: "pro",
  resume_draft: "pro",
} as const satisfies Record<string, "premium" | "pro">;
export type AiFeature = keyof typeof aiFeaturePlan;

/** Accepts a plan id or a tier. */
export function canUseAiFeature(plan: string | null | undefined, feature: AiFeature) {
  const tier = tierOf(plan);
  const needed = aiFeaturePlan[feature];
  return tier === "pro" || (needed === "premium" && tier === "premium");
}

export const currencySymbol = (currency = "USD") => ({ USD: "$", EUR: "€", GBP: "£", PKR: "Rs " } as Record<string, string>)[currency] ?? `${currency} `;
export const pricingCurrency = "$";

export const pricingNote = "Pay by card in US dollars (Stripe) or in Pakistani rupees with local cards and wallets (Safepay). Cancel renewal anytime.";

/** Amount charged once per period. */
export const chargeFor = (plan: PricingPlan, interval: "monthly" | "yearly", currency: "USD" | "PKR") => {
  const perMonth = currency === "PKR" ? plan.pricePkr[interval] : plan.price[interval];
  return interval === "yearly" ? perMonth * 12 : perMonth;
};
export const formatMoney = (amount: number, currency: string) =>
  currency === "PKR" ? `Rs ${Math.round(amount).toLocaleString("en-US")}` : `${currencySymbol(currency)}${Number.isInteger(amount) ? amount : amount.toFixed(2)}`;

/** Feature comparison table, built from the plans (so admin edits show up). */
export interface ComparisonRow {
  feature: string;
  value: (plan: PricingPlan) => boolean | string;
}

export interface ComparisonGroup {
  group: string;
  rows: ComparisonRow[];
}

const paid = (plan: PricingPlan) => plan.tier !== "free";
const limit = (value: number | null, unit = "") => (value === null ? "Unlimited" : `${value}${unit}`);

export function pricingComparison(): ComparisonGroup[] {
  return [
    {
      group: "CVs & templates",
      rows: [
        { feature: "Templates", value: (p) => (paid(p) ? `All ${resumeTemplates.length}` : `${freeTemplateCount()} free`) },
        { feature: "CVs saved", value: (p) => limit(p.limits.resumes) },
        { feature: "PDF downloads", value: (p) => limit(p.limits.pdfPerMonth, " a month") },
        { feature: "Colors, fonts, text size and photo styles", value: (p) => (paid(p) ? true : "Basic") },
      ],
    },
    {
      group: "AI tools",
      rows: [
        { feature: "AI summary writer", value: (p) => canUseAiFeature(p.id, "summary") },
        { feature: "AI achievements and skills", value: (p) => canUseAiFeature(p.id, "experience") },
        { feature: "Improve text with AI", value: (p) => canUseAiFeature(p.id, "improve") },
        { feature: "AI Resume Generator", value: (p) => canUseAiFeature(p.id, "resume_draft") },
        { feature: "AI cover letters", value: (p) => canUseAiFeature(p.id, "cover_letter") },
        { feature: "AI recruiter review for a job", value: (p) => canUseAiFeature(p.id, "ats_review") },
      ],
    },
    {
      group: "ATS & support",
      rows: [
        { feature: "ATS score and job keyword check", value: () => true },
        { feature: "Priority support", value: (p) => p.tier === "pro" },
      ],
    },
  ];
}
