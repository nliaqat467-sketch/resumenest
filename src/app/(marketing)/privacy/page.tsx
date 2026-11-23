import type { Metadata } from "next";
import Link from "next/link";
import { InfoPage } from "@/components/layout/InfoPage";
import { brand } from "@/config/brand";
import { legalInfo } from "@/lib/legal";

export const metadata: Metadata = {
  title: "Privacy Policy",
  description: `What information ${brand.name} collects, why, who processes it, and how to access, export or delete your data.`,
  alternates: { canonical: "/privacy" },
};

const a = "font-semibold text-brand-purple hover:underline";

export default async function PrivacyPage() {
  const l = await legalInfo();
  return (
    <InfoPage
      eyebrow="Legal"
      title="Privacy Policy"
      description={`Last updated ${l.updated}. This policy explains how ${l.business} ("we") handles your information when you use ${l.app}.`}
      sections={[
        {
          heading: "Information we collect",
          body: (
            <ul className="list-disc space-y-1.5 pl-5">
              <li><strong>Account details:</strong> your name, email address, country and password (stored only as a secure hash by our sign-in provider). If you sign in with Google we receive your name and email from Google.</li>
              <li><strong>Your CV content:</strong> everything you type into your CVs and cover letters, your chosen templates and designs, and any photo you upload.</li>
              <li><strong>Career preferences:</strong> answers you give during onboarding (for example your target job and experience level).</li>
              <li><strong>Billing records:</strong> your plan, payment amounts, dates and invoice details. We never see or store your full card number — payments are handled by our payment providers.</li>
              <li><strong>Usage and security information:</strong> sign-in times, actions such as creating or downloading a CV, the number of AI requests, and technical logs (such as IP address) used to protect the service from abuse.</li>
            </ul>
          ),
        },
        {
          heading: "How we use your information",
          body: (
            <ul className="list-disc space-y-1.5 pl-5">
              <li>To provide the service: save your CVs, generate PDFs, run the AI and ATS tools you ask for, and manage your plan.</li>
              <li>To send account emails you need (email verification, password reset, important account or billing notices).</li>
              <li>To keep the service secure, prevent fraud and abuse, and fix problems.</li>
              <li>To understand overall usage (for example how many CVs are created) so we can improve the product.</li>
            </ul>
          ),
        },
        {
          heading: "AI processing",
          body: (
            <>
              <p>When you use an AI tool, the text needed for that request (for example a CV section, a job description, or your notes) is sent to our AI provider to produce the answer. Only the content of that request is sent — not your password or payment details.</p>
              <p>We use AI providers through their business APIs, which do not use your requests to train their models under their API terms. AI results can contain mistakes: please check everything before you use it.</p>
            </>
          ),
        },
        {
          heading: "Who processes your data",
          body: (
            <>
              <p>We share information only with service providers that help us run {l.app}, and only what they need:</p>
              <ul className="list-disc space-y-1.5 pl-5">
                <li><strong>Supabase</strong> — database, file storage and sign-in.</li>
                <li><strong>Our AI provider</strong> (such as Anthropic, OpenAI or Google) — AI writing and review requests.</li>
                <li><strong>Stripe</strong> (card payments in USD) and <strong>Safepay</strong> (payments in PKR) — payment processing. They receive your payment details directly on their secure pages.</li>
                <li><strong>Our hosting provider</strong> — runs the website and keeps technical logs.</li>
              </ul>
              <p>We do not sell your personal information and we do not show third-party advertising.</p>
            </>
          ),
        },
        {
          heading: "Who can see your CVs",
          body: <p>Your CVs and cover letters are private to your account. Our administrators can see account details, plan and usage counts to provide support, but the admin tools do not show the content of your CVs or cover letters. Uploaded photos are stored with long random file names and are only shown where you place them.</p>,
        },
        {
          heading: "How long we keep data",
          body: <p>We keep your account and CVs while your account is open. When you delete your account, your profile, CVs, cover letters and photos are deleted. We keep billing records (payments and invoices) as long as needed for accounting and legal obligations, and security logs for a limited time.</p>,
        },
        {
          heading: "Your rights and choices",
          body: (
            <ul className="list-disc space-y-1.5 pl-5">
              <li><strong>Access and export:</strong> download a copy of your data from Account Settings.</li>
              <li><strong>Correct:</strong> edit your profile and CVs at any time.</li>
              <li><strong>Delete:</strong> delete individual CVs, or your whole account, from Account Settings.</li>
              <li><strong>Questions or requests:</strong> email <a className={a} href={`mailto:${l.email}`}>{l.email}</a>.</li>
            </ul>
          ),
        },
        {
          heading: "Security",
          body: <p>Connections are encrypted (HTTPS). Each user can only access their own data, enforced in the database itself. Passwords are hashed, payments run on the payment providers&apos; secure pages, and secret keys stay on our servers. No system is perfectly secure, so please use a strong, unique password.</p>,
        },
        {
          heading: "Cookies",
          body: <p>We use only the cookies needed to keep you signed in and remember basic choices. See our <Link className={a} href="/cookies">Cookie Policy</Link>.</p>,
        },
        {
          heading: "Children",
          body: <p>{l.app} is not intended for children under 13, and we do not knowingly collect their information.</p>,
        },
        {
          heading: "Changes and contact",
          body: <p>If we make important changes to this policy, we will update the date above and, where appropriate, tell you by email. Contact: {l.business}{l.address ? `, ${l.address}` : ""} — <a className={a} href={`mailto:${l.email}`}>{l.email}</a>.</p>,
        },
      ]}
    />
  );
}
