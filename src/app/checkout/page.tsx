import type { Metadata } from "next";
import Link from "next/link";
import { ArrowLeft } from "lucide-react";
import { CheckoutPanel } from "@/components/billing/CheckoutPanel";
import { GradientBlobs } from "@/components/ui/GradientBlobs";
import { Logo } from "@/components/ui/Logo";
import { planById, pricingPlans } from "@/config/pricing";
import { getBilling } from "@/lib/data/billing";
import { getDashboardUser, requireAuthUser } from "@/lib/data/dashboard";
import { paymentsStatus } from "@/lib/payments/config";
import { getPlatformSettings } from "@/lib/platform/load";

export const metadata: Metadata = { title: "Choose your plan", robots: { index: false, follow: false } };
export const dynamic = "force-dynamic";

type Search = Promise<Record<string, string | undefined>>;

export default async function CheckoutPage({ searchParams }: { searchParams: Search }) {
  const params = await searchParams;
  const query = new URLSearchParams(Object.entries(params).filter((e): e is [string, string] => typeof e[1] === "string")).toString();
  await requireAuthUser(`/checkout${query ? `?${query}` : ""}`);
  const settings = await getPlatformSettings();
  const [billing, user] = await Promise.all([getBilling(), getDashboardUser()]);
  const manual =
    settings?.manual_payments_enabled && settings.manual_account_number
      ? {
          method: settings.manual_method || "JazzCash",
          accountNumber: settings.manual_account_number,
          accountName: settings.manual_account_name,
          whatsapp: settings.manual_whatsapp,
          instructions: settings.manual_instructions,
        }
      : null;
  const plans = pricingPlans.filter((p) => p.tier !== "free");
  const country = user.country;
  const gateway = params.pay === "stripe" || params.pay === "safepay" ? params.pay : country === "Pakistan" ? "safepay" : "stripe";

  return (
    <div className="relative isolate min-h-screen overflow-hidden px-4 py-6 sm:px-6">
      <GradientBlobs />
      <header className="mx-auto flex w-full max-w-5xl items-center justify-between gap-3">
        <Link href="/" aria-label="Go to homepage" className="rounded-lg">
          <Logo size={34} />
        </Link>
        <Link href="/dashboard/billing" className="inline-flex min-h-11 items-center gap-1.5 rounded-full px-3 text-sm font-semibold text-ink-soft hover:text-ink">
          <ArrowLeft className="size-4" aria-hidden="true" />
          Billing
        </Link>
      </header>
      <main className="mx-auto mt-8 max-w-5xl pb-12">
        <h1 className="font-display text-3xl font-extrabold tracking-tight text-ink sm:text-4xl">Upgrade your plan</h1>
        <p className="mt-2 max-w-2xl text-ink-soft">Pick a plan and how you&apos;d like to pay. You can turn off renewal anytime from Billing.</p>
        <div className="mt-8">
          {plans.length ? (
            <CheckoutPanel
              plans={plans}
              initialPlan={params.plan ?? plans.find((p) => p.highlighted)?.id ?? plans[0].id}
              initialInterval={params.interval === "yearly" ? "yearly" : "monthly"}
              initialGateway={gateway}
              effectivePlan={planById(billing.effectivePlan)}
              subscription={billing.subscription}
              availability={paymentsStatus()}
              manual={manual}
              customerEmail={user.email}
            />
          ) : (
            <p className="rounded-3xl bg-white p-6 text-ink-soft shadow-card">No paid plans are available right now.</p>
          )}
        </div>
      </main>
    </div>
  );
}
