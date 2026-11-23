import type { Metadata } from "next";
import { BillingOverview } from "@/components/billing/BillingOverview";
import { DashboardPageHeader } from "@/components/dashboard/DashboardPageHeader";
import { getBilling } from "@/lib/data/billing";
import { requireAuthUser } from "@/lib/data/dashboard";
import { ensureRuntime } from "@/lib/platform/load";

export const metadata: Metadata = { title: "Billing & Plan" };
export const dynamic = "force-dynamic";

export default async function BillingPage() {
  await requireAuthUser("/dashboard/billing");
  await ensureRuntime();
  const billing = await getBilling();
  return (
    <div className="mx-auto max-w-6xl">
      <DashboardPageHeader eyebrow="Account" title="Billing & Plan" description="Your plan, renewal date, usage, payments and invoices." />
      <BillingOverview billing={billing} now={Date.now()} />
    </div>
  );
}
