import type { Metadata } from "next";
import { Mail } from "lucide-react";
import { InfoPage } from "@/components/layout/InfoPage";
import { brand } from "@/config/brand";
import { legalInfo } from "@/lib/legal";

export const metadata: Metadata = {
  title: "Contact",
  description: `Get in touch with the ${brand.name} team.`,
};

export default async function ContactPage() {
  const l = await legalInfo();
  return (
    <InfoPage
      eyebrow="Contact"
      title={
        <>
          We&apos;d Love to <span className="text-gradient">Hear From You</span>
        </>
      }
      description="Questions, feedback or partnership ideas? Reach out any time."
      notice={l.placeholderEmail ? "Site owner: set your real support email in Admin → Settings → Branding before launch." : undefined}
      sections={[
        {
          heading: "Email us",
          body: (
            <a
              href={`mailto:${l.email}`}
              className="inline-flex min-h-11 items-center gap-2 font-semibold text-brand-purple hover:underline"
            >
              <Mail className="size-5" aria-hidden="true" />
              {l.email}
            </a>
          ),
        },
        {
          heading: "Billing and refunds",
          body: (
            <p>
              For a payment question or refund request, email us from your account&apos;s email address with your invoice number (you&apos;ll find it in Billing). See our{" "}
              <a href="/refunds" className="font-semibold text-brand-purple hover:underline">
                Refund Policy
              </a>
              .
            </p>
          ),
        },
        {
          heading: "Business details",
          body: (
            <p>
              {l.business}
              {l.address ? <><br />{l.address}</> : null}
            </p>
          ),
        },
        {
          heading: "Follow along",
          body: <p>Find us on social media using the links in the footer below.</p>,
        },
      ]}
    />
  );
}
