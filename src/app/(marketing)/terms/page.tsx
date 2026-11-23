import type { Metadata } from "next";
import Link from "next/link";
import { InfoPage } from "@/components/layout/InfoPage";
import { brand } from "@/config/brand";
import { legalInfo } from "@/lib/legal";

export const metadata: Metadata = {
  title: "Terms and Conditions",
  description: `The terms for using ${brand.name}: accounts, acceptable use, subscriptions, renewals, AI content and your rights.`,
  alternates: { canonical: "/terms" },
};

const a = "font-semibold text-brand-purple hover:underline";

export default async function TermsPage() {
  const l = await legalInfo();
  return (
    <InfoPage
      eyebrow="Legal"
      title="Terms and Conditions"
      description={`Last updated ${l.updated}. By creating an account or using ${l.app} you agree to these terms.`}
      sections={[
        {
          heading: "1. The service",
          body: <p>{l.app} (provided by {l.business}) lets you create, edit and download CVs and cover letters, with optional AI writing and ATS tools. Features depend on your plan, as shown on the <Link className={a} href="/pricing">Pricing</Link> page.</p>,
        },
        {
          heading: "2. Your account",
          body: <p>You must give accurate information, keep your password safe, and be at least 13 years old (or the minimum age in your country). You are responsible for activity on your account. Tell us at once at <a className={a} href={`mailto:${l.email}`}>{l.email}</a> if you think someone else has accessed it.</p>,
        },
        {
          heading: "3. Your content",
          body: <p>You own the CVs, cover letters and photos you create or upload. You give us permission to store and process them only to run the service for you (for example to save them, create PDFs and process AI requests you make). You are responsible for making sure your content is truthful and that you have the right to use any photo you upload.</p>,
        },
        {
          heading: "4. AI-generated content",
          body: <p>AI suggestions are drafts. They can be wrong or incomplete, and may include placeholders like [X%] for you to fill in. Always check AI content before you use it, and never present untrue experience or qualifications. ATS scores are guidance, not a guarantee of interviews or jobs.</p>,
        },
        {
          heading: "5. Acceptable use",
          body: (
            <ul className="list-disc space-y-1.5 pl-5">
              <li>Do not use the service for anything illegal, fraudulent or harmful, or to create false documents.</li>
              <li>Do not try to access other users&apos; data, get around plan limits or security, or overload the service (including automated or scripted use of the AI tools).</li>
              <li>Do not copy, resell or redistribute the templates or software outside your own CVs.</li>
            </ul>
          ),
        },
        {
          heading: "6. Plans, payments and renewals",
          body: (
            <>
              <p>The Free plan costs nothing. Paid plans are billed monthly or yearly at the price shown at checkout.</p>
              <ul className="list-disc space-y-1.5 pl-5">
                <li><strong>Card payments (Stripe, USD)</strong> renew automatically at the end of each period until you turn renewal off in Billing. Turning it off keeps your plan until the end of the period you paid for.</li>
                <li><strong>Safepay payments (PKR)</strong> are paid in advance for one period and are never charged automatically. Renew before the end date to continue.</li>
                <li>Upgrades start immediately. Downgrades start at the end of your current paid period.</li>
                <li>If a renewal payment fails, your plan stays active for a short grace period while payment is retried; after that your account moves to the Free plan. Your CVs are kept.</li>
                <li>We may change prices for future periods. We will tell you before a new price applies to an automatic renewal.</li>
              </ul>
              <p>Refunds are covered by our <Link className={a} href="/refunds">Refund Policy</Link>.</p>
            </>
          ),
        },
        {
          heading: "7. Availability and changes",
          body: <p>We work to keep the service available and your data safe, but we cannot promise it will always be uninterrupted or error-free. We may improve, change or remove features. We will give reasonable notice of major changes that affect paid features.</p>,
        },
        {
          heading: "8. Ending your account",
          body: <p>You can delete your account at any time from Account Settings. We may suspend or close accounts that break these terms, after notice where reasonable. If we close your account without a good reason under these terms, we will refund the unused part of your current paid period.</p>,
        },
        {
          heading: "9. Liability",
          body: <p>To the extent the law allows, the service is provided &quot;as is&quot;, and our total liability for any claim is limited to the amount you paid us in the 12 months before the claim. Nothing in these terms limits rights you have under consumer protection law that cannot be excluded.</p>,
        },
        {
          heading: "10. Governing law and contact",
          body: <p>These terms are governed by the laws of Pakistan, without affecting any mandatory consumer rights in your country. Questions: {l.business}{l.address ? `, ${l.address}` : ""} — <a className={a} href={`mailto:${l.email}`}>{l.email}</a>.</p>,
        },
      ]}
    />
  );
}
