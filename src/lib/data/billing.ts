import "server-only";
import { cache } from "react";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import type { BillingOverview, InvoiceItem, PaymentItem } from "@/types/billing";

/** The signed-in user's billing (Row Level Security limits every query to their own rows). */
export const getBilling = cache(async (): Promise<BillingOverview> => {
  const supabase = await createSupabaseServerClient();
  const [{ data: summary }, { data: payments }, { data: invoices }] = await Promise.all([
    supabase.rpc("my_billing" as never),
    supabase.from("payments").select("id, created_at, plan, amount, currency, status, provider, billing_interval, failure_reason").order("created_at", { ascending: false }).limit(50),
    supabase.from("invoices" as never).select("number, payment_id"),
  ]);
  const b = (summary ?? {}) as { effective_plan?: string; subscription?: BillingOverview["subscription"]; usage?: BillingOverview["usage"]; reminder_days?: number; grace_days?: number };
  const invoiceByPayment = new Map(((invoices ?? []) as { number: string; payment_id: string }[]).map((i) => [i.payment_id, i.number]));
  return {
    effectivePlan: b.effective_plan ?? "free",
    subscription: b.subscription ?? null,
    usage: b.usage ?? { resumes: 0, cover_letters: 0, pdf_downloads_month: 0, ai_requests_month: 0 },
    payments: ((payments ?? []) as unknown as PaymentItem[]).map((p) => ({ ...p, amount: Number(p.amount), invoice_number: invoiceByPayment.get(p.id) ?? null })),
    reminderDays: b.reminder_days ?? 7,
    graceDays: b.grace_days ?? 3,
  };
});

export async function getInvoice(number: string): Promise<InvoiceItem | null> {
  if (!/^INV-\d{4}-\d{6}$/.test(number)) return null;
  const supabase = await createSupabaseServerClient();
  const { data } = await supabase.from("invoices" as never).select("*").eq("number", number).maybeSingle();
  return data ? ({ ...(data as InvoiceItem), amount: Number((data as InvoiceItem).amount) } as InvoiceItem) : null;
}
