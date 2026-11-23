import type { Metadata } from "next";
import Link from "next/link";
import { InfoPage } from "@/components/layout/InfoPage";
import { brand } from "@/config/brand";
import { legalInfo } from "@/lib/legal";

export const metadata: Metadata = {
  title: "Refund Policy",
  description: `When you can get a refund for a ${brand.name} plan, how to ask, and how long it takes.`,
  alternates: { canonical: "/refunds" },
};

const a = "font-semibold text-brand-purple hover:underline";

export default async function RefundsPage() {
  const l = await legalInfo();
  return (
    <InfoPage
      eyebrow="Legal"
      title="Refund Policy"
      description={`Last updated ${l.updated}. We want you to be happy with ${l.app}. Here is exactly when refunds apply.`}
      sections={[
        {
          heading: "7-day refund on your first payment",
          body: <p>If you are not happy, you can ask for a full refund within 7 days of your <strong>first</strong> payment for a paid plan (monthly or yearly). Your account then moves back to the Free plan and your CVs are kept.</p>,
        },
        {
          heading: "Renewals",
          body: <p>Automatic card renewals and later Safepay renewals are not refunded, except where the law requires it. You can turn renewal off at any time in <Link className={a} href="/dashboard/billing">Billing</Link> so you are not charged again; your plan stays active until the end of the period you paid for.</p>,
        },
        {
          heading: "Always refunded",
          body: (
            <ul className="list-disc space-y-1.5 pl-5">
              <li>Duplicate charges or charges made in error.</li>
              <li>Payments taken for a plan that was never activated on your account.</li>
              <li>If we close your account without a good reason under our <Link className={a} href="/terms">Terms</Link>, the unused part of your current period.</li>
            </ul>
          ),
        },
        {
          heading: "How to ask",
          body: <p>Email <a className={a} href={`mailto:${l.email}`}>{l.email}</a> from the email address on your account and include your invoice number (for example INV-2026-000123), which you can find in Billing.</p>,
        },
        {
          heading: "How refunds are paid",
          body: <p>Refunds go back to the original payment method: card payments through Stripe, and PKR payments through Safepay. We aim to process approved refunds within 5 business days; your bank or wallet may take another 5–10 business days to show the money.</p>,
        },
      ]}
    />
  );
}
