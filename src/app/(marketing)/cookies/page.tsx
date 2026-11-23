import type { Metadata } from "next";
import { InfoPage } from "@/components/layout/InfoPage";
import { brand } from "@/config/brand";
import { legalInfo } from "@/lib/legal";

export const metadata: Metadata = {
  title: "Cookie Policy",
  description: `The few cookies and browser storage ${brand.name} uses — only what's needed to keep you signed in and remember your choices.`,
  alternates: { canonical: "/cookies" },
};

const a = "font-semibold text-brand-purple hover:underline";

export default async function CookiesPage() {
  const l = await legalInfo();
  return (
    <InfoPage
      eyebrow="Legal"
      title="Cookie Policy"
      description={`Last updated ${l.updated}. ${l.app} uses only essential cookies. We do not use advertising or tracking cookies.`}
      sections={[
        {
          heading: "Essential cookies",
          body: (
            <ul className="list-disc space-y-1.5 pl-5">
              <li><strong>Sign-in cookies</strong> (names starting with <code>sb-</code>): keep you securely signed in. Without them you cannot use your account.</li>
              <li><strong>Remember me</strong> (<code>cs-remember</code>): remembers whether you chose to stay signed in after closing the browser.</li>
              <li><strong>Messages</strong> (<code>cs-flash</code>): shows a one-time message after an action (for example &quot;Password changed&quot;), then is deleted.</li>
              <li><strong>Payment pages:</strong> when you pay, Stripe or Safepay may set their own cookies on their secure pages to process the payment and prevent fraud.</li>
            </ul>
          ),
        },
        {
          heading: "Storage in your browser",
          body: <p>Your browser may also keep small items in local storage, such as a CV you started before creating an account, and small choices like a closed announcement banner. These stay on your device and you can clear them at any time in your browser settings.</p>,
        },
        {
          heading: "No advertising or tracking",
          body: <p>We do not use advertising cookies, third-party analytics trackers or social media tracking pixels. Because we only use essential cookies, we do not show a cookie consent banner.</p>,
        },
        {
          heading: "Managing cookies",
          body: <p>You can block or delete cookies in your browser settings. If you block the sign-in cookies, you will not be able to sign in. Questions: <a className={a} href={`mailto:${l.email}`}>{l.email}</a>.</p>,
        },
      ]}
    />
  );
}
