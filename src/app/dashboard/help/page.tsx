import { BookOpen, Mail, MessageCircleQuestion } from "lucide-react";
import { DashboardPageHeader } from "@/components/dashboard/DashboardPageHeader";
import { IconBadge } from "@/components/ui/IconBadge";
import { brand } from "@/config/brand";
import { faqItems } from "@/config/faq";

export const metadata = { title: "Help & Support" };

const accountFaq = [
  { question: "How do I change my password?", answer: "Go to Account Settings → Security. Enter your current password and choose a new one, or send yourself a reset link." },
  { question: "Where are my resumes saved?", answer: "Right now the editor saves your resume in this browser. Cloud saving, so you can open resumes on any device, arrives in the next phase." },
  { question: "How do I delete my account?", answer: "Account Settings → Account management → Delete account. You'll be asked to confirm, and everything is permanently removed." },
];

export default function HelpPage() {
  return (
    <div className="mx-auto max-w-5xl">
      <DashboardPageHeader eyebrow="Support" title="Help & Support" description="Answers to common questions, and how to reach us." />
      <div className="grid gap-4 sm:grid-cols-2">
        <a href={`mailto:${brand.supportEmail}`} className="flex items-center gap-4 rounded-3xl bg-white p-5 shadow-card ring-1 ring-ink/5 transition hover:-translate-y-0.5 hover:shadow-lift">
          <IconBadge icon={Mail} tone="purple" />
          <span>
            <span className="block font-semibold text-ink">Email support</span>
            <span className="block text-sm text-ink-soft">{brand.supportEmail}</span>
          </span>
        </a>
        <a href="/features" className="flex items-center gap-4 rounded-3xl bg-white p-5 shadow-card ring-1 ring-ink/5 transition hover:-translate-y-0.5 hover:shadow-lift">
          <IconBadge icon={BookOpen} tone="blue" />
          <span>
            <span className="block font-semibold text-ink">Product guide</span>
            <span className="block text-sm text-ink-soft">See every feature explained</span>
          </span>
        </a>
      </div>
      <section className="mt-8 rounded-4xl bg-white p-5 shadow-card ring-1 ring-ink/5 sm:p-6">
        <h2 className="type-h3 flex items-center gap-2 text-ink">
          <MessageCircleQuestion className="size-5 text-brand-purple" aria-hidden="true" />
          Frequently asked questions
        </h2>
        <div className="mt-4 divide-y divide-ink/8">
          {[...accountFaq, ...faqItems].map((item) => (
            <details key={item.question} className="group py-1">
              <summary className="flex min-h-12 cursor-pointer list-none items-center justify-between gap-3 text-sm font-semibold text-ink">
                {item.question}
                <span className="text-brand-purple transition group-open:rotate-45" aria-hidden="true">
                  +
                </span>
              </summary>
              <p className="pb-4 text-sm leading-relaxed text-ink-soft">{item.answer}</p>
            </details>
          ))}
        </div>
      </section>
    </div>
  );
}
