import Link from "next/link";
import { ArrowRight, ArrowUpRight, Bookmark, CircleCheck, CreditCard, FilePlus2, FileText, KeyRound, LayoutTemplate, LogIn, Mail, MailCheck, PartyPopper, Settings2, Sparkles, UserRound, Wand2, type LucideIcon, CircleAlert, CalendarX, RefreshCw } from "lucide-react";
import { ImportResumeCard } from "@/components/dashboard/ImportResumeCard";
import { Button } from "@/components/ui/Button";
import { IconBadge } from "@/components/ui/IconBadge";
import { allPlans, currencySymbol, pdfLimitFor, pricingPlans } from "@/config/pricing";
import { getAnyTemplateBySlug, getTemplateBySlug, resumeTemplates } from "@/config/templates";
import { analyzeResume } from "@/lib/ats/analyze";
import { cn, timeAgo } from "@/lib/utils";
import type { ActivityItem, CloudResume, DashboardUser } from "@/types/dashboard";
import type { ActivityType } from "@/types/database";

/* ------------------------------------------------------------------ */
/* Welcome                                                            */
/* ------------------------------------------------------------------ */
export function WelcomeBanner({ user }: { user: DashboardUser }) {
  return (
    <section className="relative overflow-hidden rounded-4xl bg-aurora p-6 text-white shadow-lift sm:p-8">
      <div aria-hidden="true" className="absolute inset-0 bg-grid-dark opacity-50" />
      <div aria-hidden="true" className="absolute -right-12 -top-20 size-64 rounded-full bg-brand-pink/30 blur-3xl" />
      <div aria-hidden="true" className="absolute -bottom-24 left-1/3 size-64 rounded-full bg-brand-blue/30 blur-3xl" />
      <div className="relative">
        <h1 className="type-h2">
          Welcome back, <span className="text-gradient-light">{user.firstName}</span>!
        </h1>
        <p className="mt-2 max-w-xl text-white/75">Your next career opportunity starts here. Let&apos;s build something amazing.</p>
        <div className="mt-6 flex flex-col gap-2.5 sm:flex-row sm:flex-wrap">
          <Button href="/dashboard/resumes?new=1" variant="white">
            <FilePlus2 className="size-4" aria-hidden="true" />
            Create New CV
          </Button>
          <Button href="/dashboard/ai-generator" variant="outline-light">
            <Wand2 className="size-4" aria-hidden="true" />
            Generate with AI
          </Button>
          <Button href="/templates" variant="outline-light">
            <LayoutTemplate className="size-4" aria-hidden="true" />
            Browse Templates
          </Button>
        </div>
      </div>
    </section>
  );
}

/* ------------------------------------------------------------------ */
/* Stats — real values only; upcoming features say so                 */
/* ------------------------------------------------------------------ */
export function StatsGrid({ user, resumes, coverLetterCount }: { user: DashboardUser; resumes: CloudResume[]; coverLetterCount: number }) {
  const resumeCount = resumes.length;
  const strong = resumes.filter((r) => analyzeResume(r.doc.data, getAnyTemplateBySlug(r.doc.design.templateSlug)).score >= 75).length;
  const stats: { label: string; value: string; note: string; icon: LucideIcon; tone: "purple" | "blue" | "pink" | "navy"; upcoming?: boolean }[] = [
    { label: "My CVs", value: String(resumeCount), note: resumeCount === 1 ? "Saved to your account" : "Saved to your account", icon: FileText, tone: "purple" },
    { label: "Strong CVs", value: String(strong), note: "ATS score 75 or higher", icon: CircleCheck, tone: "blue" },
    { label: "Cover Letters", value: String(coverLetterCount), note: "Saved to your account", icon: Mail, tone: "pink" },
    { label: "Your Plan", value: user.planName, note: user.plan === "free" ? "Upgrade for AI tools" : user.plan === "premium" ? "AI writing included" : "All AI tools included", icon: Sparkles, tone: "navy" },
  ];
  return (
    <section aria-label="Statistics" className="grid grid-cols-2 gap-3 sm:gap-4 xl:grid-cols-4">
      {stats.map((stat) => (
        <div key={stat.label} className="rounded-3xl bg-white p-4 shadow-card ring-1 ring-ink/5 sm:p-5">
          <div className="flex items-start justify-between gap-2">
            <IconBadge icon={stat.icon} tone={stat.tone} size="sm" />
            {stat.upcoming ? <span className="rounded-full bg-ink/5 px-2 py-0.5 text-[0.6rem] font-bold uppercase text-ink-soft">Soon</span> : null}
          </div>
          <p className={cn("mt-4 font-display text-3xl font-extrabold", stat.upcoming ? "text-ink/30" : "text-ink")}>{stat.value}</p>
          <p className="mt-0.5 text-sm font-semibold text-ink">{stat.label}</p>
          <p className="mt-0.5 text-xs text-ink-soft">{stat.note}</p>
        </div>
      ))}
    </section>
  );
}

/* ------------------------------------------------------------------ */
/* Quick actions                                                      */
/* ------------------------------------------------------------------ */
export function QuickActions() {
  const actions: { title: string; description: string; href: string; icon: LucideIcon; tone: "purple" | "pink" | "blue"; soon?: boolean }[] = [
    { title: "Create a New CV", description: "Saved to your account as you type.", href: "/dashboard/resumes?new=1", icon: FilePlus2, tone: "purple" as const },
    { title: "Generate Resume with AI", description: "Write about yourself, get a full CV draft.", href: "/dashboard/ai-generator", icon: Wand2, tone: "pink" as const },
    { title: "Browse Templates", description: `${resumeTemplates.length} designs in 10 categories, free and premium.`, href: "/templates", icon: LayoutTemplate, tone: "blue" as const },
  ];
  return (
    <section aria-labelledby="quick-actions">
      <h2 id="quick-actions" className="type-h3 text-ink">
        Quick actions
      </h2>
      <div className="mt-4 grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
        {actions.map((action) => (
          <Link
            key={action.title}
            href={action.href}
            className="group relative flex flex-col rounded-3xl bg-white p-5 shadow-card ring-1 ring-ink/5 transition duration-300 ease-(--ease-premium) hover:-translate-y-1 hover:shadow-lift hover:ring-brand-purple/25"
          >
            <div className="flex items-start justify-between">
              <IconBadge icon={action.icon} tone={action.tone} className="transition duration-300 group-hover:scale-110" />
              {action.soon ? (
                <span className="rounded-full bg-ink/5 px-2 py-0.5 text-[0.6rem] font-bold uppercase text-ink-soft">Soon</span>
              ) : (
                <ArrowUpRight className="size-5 text-ink-soft transition group-hover:-translate-y-0.5 group-hover:translate-x-0.5 group-hover:text-brand-purple" aria-hidden="true" />
              )}
            </div>
            <p className="mt-4 font-semibold text-ink">{action.title}</p>
            <p className="mt-1 text-sm text-ink-soft">{action.description}</p>
          </Link>
        ))}
        <ImportResumeCard />
      </div>
    </section>
  );
}

/* ------------------------------------------------------------------ */
/* Activity feed — real rows from user_activity                        */
/* ------------------------------------------------------------------ */
const activityIcons: Record<ActivityType, LucideIcon> = {
  account_created: PartyPopper,
  signed_in: LogIn,
  email_verified: MailCheck,
  profile_updated: UserRound,
  avatar_updated: UserRound,
  email_change_requested: Mail,
  password_changed: KeyRound,
  preferences_updated: Settings2,
  onboarding_completed: CircleCheck,
  template_saved: Bookmark,
  template_removed: Bookmark,
  template_selected: Bookmark,
  data_exported: FileText,
  resume_created: FilePlus2,
  resume_updated: FileText,
  resume_deleted: FileText,
  payment: CreditCard,
  payment_failed: CircleAlert,
  subscription_canceled: CalendarX,
  subscription_resumed: RefreshCw,
};

export function ActivityFeed({ items }: { items: ActivityItem[] }) {
  return (
    <section aria-labelledby="recent-activity" className="rounded-4xl bg-white p-5 shadow-card ring-1 ring-ink/5 sm:p-6">
      <h2 id="recent-activity" className="type-h3 text-ink">
        Recent activity
      </h2>
      {items.length === 0 ? (
        <p className="mt-4 rounded-2xl bg-mist/70 p-4 text-sm text-ink-soft">No activity yet. Your actions will show up here.</p>
      ) : (
        <ol className="relative mt-5 space-y-4 before:absolute before:bottom-2 before:left-[1.1rem] before:top-2 before:w-px before:bg-ink/8">
          {items.map((item) => {
            const Icon = activityIcons[item.type] ?? FileText;
            return (
              <li key={item.id} className="relative flex gap-3">
                <span className="relative flex size-9 shrink-0 items-center justify-center rounded-full bg-brand-purple/10 text-brand-purple ring-4 ring-white">
                  <Icon className="size-4" aria-hidden="true" />
                </span>
                <div className="min-w-0 pt-1">
                  <p className="text-sm font-medium text-ink">{item.description}</p>
                  <time dateTime={item.createdAt} className="text-xs text-ink-soft">
                    {timeAgo(item.createdAt)}
                  </time>
                </div>
              </li>
            );
          })}
        </ol>
      )}
    </section>
  );
}

/* ------------------------------------------------------------------ */
/* Subscription                                                       */
/* ------------------------------------------------------------------ */
export function SubscriptionCard({ user }: { user: DashboardUser }) {
  const plan = allPlans.find((p) => p.id === user.planId) ?? pricingPlans.find((p) => p.tier === user.plan) ?? pricingPlans[0];
  const pdfLimit = pdfLimitFor(user.planId);
  const left = pdfLimit === null ? null : user.pdfDownloadsLeft ?? pdfLimit;
  return (
    <section id="subscription" aria-labelledby="subscription-title" className="scroll-mt-24 rounded-4xl bg-white p-5 shadow-card ring-1 ring-ink/5 sm:p-6">
      <div className="flex items-start justify-between gap-3">
        <div>
          <p className="type-eyebrow text-ink-soft">Current plan</p>
          <h2 id="subscription-title" className="mt-1 font-display text-2xl font-extrabold text-ink">
            {user.planName}
            <span className="ml-2 text-base font-semibold text-ink-soft">
              {plan.price.monthly === 0 ? `${currencySymbol(plan.currency)}0` : `${currencySymbol(plan.currency)}${plan.price.monthly}/month`}
            </span>
          </h2>
        </div>
        <IconBadge icon={CreditCard} tone="purple" look="soft" />
      </div>
      <ul className="mt-4 space-y-1.5">
        {plan.features.slice(0, 5).map((feature) => (
          <li key={feature} className="flex items-start gap-2 text-sm text-ink">
            <CircleCheck className="mt-0.5 size-4 shrink-0 text-success" aria-hidden="true" />
            {feature}
          </li>
        ))}
      </ul>
      {left !== null && pdfLimit !== null ? (
        <div className="mt-4">
          <div className="flex justify-between text-sm">
            <span className="font-medium text-ink">PDF downloads this month</span>
            <span className="text-ink-soft" data-testid="downloads-left">
              {left} of {pdfLimit} left
            </span>
          </div>
          <div className="mt-2 h-2.5 overflow-hidden rounded-full bg-ink/8" role="progressbar" aria-valuenow={left} aria-valuemin={0} aria-valuemax={pdfLimit} aria-label="PDF downloads left">
            <div className="h-full rounded-full bg-brand-gradient" style={{ width: `${Math.round((left / pdfLimit) * 100)}%` }} />
          </div>
        </div>
      ) : null}
      <div className="mt-5 flex flex-wrap gap-2 [&>*]:min-w-[11rem] [&>*]:flex-1">
        {user.plan !== "pro" ? (
          <Button href={user.plan === "free" ? "/checkout?plan=premium" : "/checkout?plan=pro"}>
            {user.plan === "free" ? "Upgrade to Premium" : "Upgrade to Pro"}
            <ArrowRight className="size-4" aria-hidden="true" />
          </Button>
        ) : null}
        <Button href="/dashboard/billing" variant="secondary">
          Manage Subscription
        </Button>
      </div>
    </section>
  );
}
