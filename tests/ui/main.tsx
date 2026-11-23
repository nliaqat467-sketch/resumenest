import { StrictMode, type ReactNode } from "react";
import { createRoot } from "react-dom/client";
import AdminLayout from "@/app/admin/(panel)/layout";
import AdminOverviewPage from "@/app/admin/(panel)/page";
import AdminUsersPage from "@/app/admin/(panel)/users/page";
import AdminUserPage from "@/app/admin/(panel)/users/[id]/page";
import AdminSubscriptionsPage from "@/app/admin/(panel)/subscriptions/page";
import AdminAiPage from "@/app/admin/(panel)/ai/page";
import AdminTemplatesPage from "@/app/admin/(panel)/templates/page";
import AdminAnalyticsPage from "@/app/admin/(panel)/analytics/page";
import AdminSettingsPage from "@/app/admin/(panel)/settings/page";
import AdminLogsPage from "@/app/admin/(panel)/logs/page";
import { AdminLoginForm } from "@/components/admin/AdminLoginForm";
import { MarketingShell } from "@/components/layout/MarketingShell";
import HomePage from "@/app/(marketing)/page";
import { PageHeader } from "@/components/layout/PageHeader";
import { TemplateLibrary } from "@/components/templates/TemplateLibrary";
import { TemplateDetail } from "@/components/templates/TemplateDetail";
import { getTemplateBySlug } from "@/config/templates";
import { Container } from "@/components/ui/Container";
import FeaturesPage from "@/app/(marketing)/features/page";
import PricingPage from "@/app/(marketing)/pricing/page";
import AboutPage from "@/app/(marketing)/about/page";
import ContactPage from "@/app/(marketing)/contact/page";
import PrivacyPage from "@/app/(marketing)/privacy/page";
import TermsPage from "@/app/(marketing)/terms/page";
import RefundsPage from "@/app/(marketing)/refunds/page";
import CookiesPage from "@/app/(marketing)/cookies/page";
import DesignSystemPage from "@/app/(marketing)/design-system/page";
import NotFound from "@/app/not-found";
import ErrorPage from "@/app/error";
import Loading from "@/app/loading";
import { ResumeBuilder } from "@/components/builder/ResumeBuilder";
import { AuthShell } from "@/components/auth/AuthShell";
import { ForgotPasswordForm, LoginForm, RegisterForm, ResetPasswordForm } from "@/components/auth/forms";
import { VerifyEmailView } from "@/components/auth/VerifyEmailView";
import { OnboardingFlow } from "@/components/onboarding/OnboardingFlow";
import { DashboardShell } from "@/components/layout/DashboardShell";
import { DashboardOverview } from "@/components/dashboard/DashboardOverview";
import { DashboardPageHeader } from "@/components/dashboard/DashboardPageHeader";
import { DashboardTemplates } from "@/components/dashboard/DashboardTemplates";
import { SettingsView } from "@/components/dashboard/SettingsView";
import { ProfileView } from "@/components/dashboard/ProfileView";
import { ResumeLibrary } from "@/components/dashboard/ResumeLibrary";
import { ResumeGenerator } from "@/components/ai/ResumeGenerator";
import { CoverLetters } from "@/components/ai/CoverLetters";
import { AtsAnalyzer } from "@/components/ai/AtsAnalyzer";
import { readLetters } from "./stubs/ai-actions";
import { readRows } from "./stubs/resume-actions";
import HelpPage from "@/app/dashboard/help/page";
import { Toaster } from "@/components/ui/Toaster";
import { CheckoutPanel } from "@/components/billing/CheckoutPanel";
import { BillingOverview } from "@/components/billing/BillingOverview";
import { ReturnStatus } from "@/components/billing/ReturnStatus";
import { InvoiceView } from "@/components/billing/InvoiceView";
import { planById, pricingPlans } from "@/config/pricing";
import type { BillingOverview as BillingData, BillingSubscription } from "@/types/billing";
import type { ActivityItem, DashboardUser, LibraryViewer } from "@/types/dashboard";

const params = new URLSearchParams(window.location.search);
const page = params.get("page") ?? (window as unknown as { __P?: string }).__P ?? "/";
const search = new URLSearchParams(params.get("q") ?? "");
const g = globalThis as unknown as { __PATHNAME: string; __SEARCH: string };
g.__PATHNAME = page;
g.__SEARCH = params.get("q") ?? "";
const realReplace = history.replaceState.bind(history);
history.replaceState = (d, u, url) => realReplace(d, u, url && String(url).startsWith("/") ? `?page=${encodeURIComponent(page)}` : url);

// Test data for signed-in screens (the real values come from Supabase on the server).
const user: DashboardUser = {
  id: "user-1",
  email: "ayesha@example.com",
  fullName: "Ayesha Khan",
  firstName: "Ayesha",
  avatarUrl: null,
  country: "Pakistan",
  emailVerified: true,
  providers: ["email"],
  hasPassword: true,
  createdAt: "2026-11-20T09:00:00Z",
  lastSignInAt: "2026-11-22T06:00:00Z",
  plan: "free",
  pdfDownloadsLeft: Math.max(0, 3 - Number(localStorage.getItem("__harness_pdf_used") ?? 0)),
  pendingEmail: null,
};
const minutesAgo = (m: number) => new Date(Date.now() - m * 60_000).toISOString();
const activity: ActivityItem[] = [
  { id: "a3", type: "onboarding_completed", description: "Set up profile for: Frontend Developer", createdAt: minutesAgo(3) },
  { id: "a2", type: "email_verified", description: "Email address verified.", createdAt: minutesAgo(5) },
  { id: "a1", type: "account_created", description: "Your ResumeNest account was created.", createdAt: minutesAgo(6) },
];
const onboarding = { completed: true, careerLevel: "fresh_graduate" as const, targetJobTitle: "Frontend Developer", preferredCvStyle: "modern" as const };

// Who is browsing the template library: ?as=visitor | free | premium (default visitor).
const as = search.get("as") ?? params.get("as") ?? (page.startsWith("/dashboard") || page.startsWith("/editor") ? "free" : "visitor");
const viewerPlan = as === "pro" ? "pro" : as === "premium" ? "premium" : "free";
(globalThis as unknown as { __VIEWER_PLAN: string }).__VIEWER_PLAN = viewerPlan;
user.plan = viewerPlan as typeof user.plan;
if (viewerPlan !== "free") user.pdfDownloadsLeft = null;
const selection = { templateSlug: "aurora", accent: "#7c3aed", fontPairing: "modern", textScale: 1, showPhoto: true, selectedAt: minutesAgo(10) };
const viewer: LibraryViewer = {
  signedIn: as !== "visitor",
  plan: viewerPlan,
  selection: as === "visitor" || search.get("noselection") ? null : selection,
  preferredCategory: as === "visitor" ? null : "Modern",
};
const popularity: Record<string, number> = { galaxy: 9, aurora: 7, noir: 5, heritage: 3 };

// "Account" CVs for the harness (kept in localStorage by the stubbed server actions).
const cloudRows = readRows();
// AI: ?ai=on simulates a server with an AI key (canned answers); default = no key configured.
const aiOn = (search.get("ai") ?? params.get("ai")) === "on";
(globalThis as unknown as { __AI_ON: boolean }).__AI_ON = aiOn;
(globalThis as unknown as { __SIGNED_IN: boolean }).__SIGNED_IN = as !== "visitor";
const aiStatus = { configured: aiOn, plan: viewerPlan };
const editorAi = { configured: aiOn, signedIn: as !== "visitor", plan: viewerPlan };
const quota = { used: cloudRows.length, limit: viewerPlan === "free" ? 1 : null, plan: viewerPlan };

const marketing = (node: ReactNode) => <MarketingShell>{node}</MarketingShell>;
// ---- Billing fixtures: ?billing=free|safepay|stripe|past_due|expiring|scheduled|cancelled, ?gw=none|stripe|safepay|both ----
function billingFixture(): BillingData {
  const kind = search.get("billing") ?? params.get("billing") ?? "free";
  const base: BillingSubscription = { plan: "free", status: "active", billing_interval: "monthly", provider: "", current_period_start: null, current_period_end: null, cancel_at_period_end: false, scheduled_plan: null, scheduled_interval: null, scheduled_period_end: null, last_payment_failed_at: null, payment_failure_message: null };
  const at = (days: number) => new Date(Date.parse("2026-11-22T10:00:00Z") + days * 864e5).toISOString();
  const subs: Record<string, Partial<BillingSubscription>> = {
    free: {},
    safepay: { plan: "premium", provider: "safepay", current_period_start: at(-5), current_period_end: at(25) },
    expiring: { plan: "premium", provider: "safepay", current_period_start: at(-27), current_period_end: at(3) },
    stripe: { plan: "pro", provider: "stripe", current_period_start: at(-5), current_period_end: at(25) },
    cancelled: { plan: "pro", provider: "stripe", current_period_end: at(25), cancel_at_period_end: true },
    past_due: { plan: "pro", provider: "stripe", status: "past_due", current_period_end: at(-1), payment_failure_message: "Your card was declined." },
    scheduled: { plan: "pro", provider: "safepay", current_period_end: at(20), cancel_at_period_end: true, scheduled_plan: "premium", scheduled_interval: "monthly", scheduled_period_end: at(50) },
  };
  const sub = { ...base, ...(subs[kind] ?? {}) };
  const effective = sub.plan;
  return {
    effectivePlan: effective,
    subscription: sub,
    usage: { resumes: kind === "free" ? 1 : 4, cover_letters: 2, pdf_downloads_month: kind === "free" ? 2 : 9, ai_requests_month: kind === "free" ? 0 : 37 },
    payments: kind === "free" ? [] : [
      { id: "p2", created_at: at(-5), plan: sub.plan, amount: sub.provider === "safepay" ? 1999 : 15, currency: sub.provider === "safepay" ? "PKR" : "USD", status: "succeeded", provider: sub.provider, billing_interval: "monthly", failure_reason: null, invoice_number: "INV-2026-000002" },
      { id: "p1", created_at: at(-35), plan: sub.plan, amount: 15, currency: "USD", status: "failed", provider: "stripe", billing_interval: "monthly", failure_reason: "Card declined", invoice_number: null },
    ],
    reminderDays: 7,
    graceDays: 3,
  };
}
function payAvailability() {
  const gw = search.get("gw") ?? params.get("gw") ?? "both";
  return { mode: "test" as const, stripe: gw === "both" || gw === "stripe", safepay: gw === "both" || gw === "safepay", ready: gw !== "none" };
}
const dashboard = (node: ReactNode) => <DashboardShell user={user}>{node}</DashboardShell>;

const routes: Record<string, () => ReactNode> = {
  "/": () => marketing(resolved),
  "/templates": () =>
    marketing(
      <>
        <PageHeader title="Choose Your Perfect CV Design" description="Explore professionally designed templates and create a CV that gets noticed." />
        <section className="pb-20">
          <Container>
            <TemplateLibrary viewer={viewer} popularity={popularity} />
          </Container>
        </section>
      </>,
    ),
  "/templates/detail": () => {
    const template = getTemplateBySlug(search.get("slug") ?? page.slice("/templates/".length));
    return marketing(
      template ? (
        <section className="pb-16 pt-28">
          <Container>
            <TemplateDetail template={template} viewer={viewer} initialAccent={search.get("accent") ?? undefined} intent={search.get("intent") ?? undefined} />
          </Container>
        </section>
      ) : (
        <NotFound />
      ),
    );
  },
  "/features": () => marketing(<FeaturesPage />),
  "/pricing": () => marketing(<PricingPage />),
  "/about": () => marketing(<AboutPage />),
  "/contact": () => marketing(resolved),
  "/privacy": () => marketing(resolved),
  "/terms": () => marketing(resolved),
  "/refunds": () => marketing(resolved),
  "/cookies": () => marketing(resolved),
  "/design-system": () => marketing(<DesignSystemPage />),
  "/builder": () => <ResumeBuilder plan={viewerPlan} signedIn={as !== "visitor"} ai={editorAi} />,
  "/login": () => (
    <AuthShell title="Welcome back" subtitle="Log in to continue building your resume.">
      <LoginForm next={search.get("next") ?? undefined} />
    </AuthShell>
  ),
  "/register": () => (
    <AuthShell title="Create your free account" subtitle="Start building a resume that opens doors.">
      <RegisterForm templateSlug={search.get("template") ?? undefined} planId={search.get("plan") ?? undefined} />
    </AuthShell>
  ),
  "/forgot-password": () => (
    <AuthShell title="Forgot your password?" subtitle="Enter your email and we'll send you a secure link to choose a new one.">
      <ForgotPasswordForm expired={search.get("status") === "expired"} />
    </AuthShell>
  ),
  "/reset-password": () => (
    <AuthShell title="Choose a new password" subtitle="Make it strong. You'll use it to log in from now on.">
      <ResetPasswordForm />
    </AuthShell>
  ),
  "/verify-email": () => <VerifyEmailView status={search.get("status") ?? undefined} email={search.get("email") ?? undefined} next={search.get("next") ?? undefined} />,
  "/onboarding": () => (
    <div className="flex min-h-screen items-center px-4 py-8">
      <OnboardingFlow firstName="Ayesha" />
    </div>
  ),
  "/dashboard": () => dashboard(<DashboardOverview user={user} activity={activity} selection={viewer.selection} resumes={cloudRows} quota={quota} coverLetterCount={readLetters().length} />),
  "/dashboard/resumes": () =>
    dashboard(
      <div className="mx-auto max-w-6xl">
        <DashboardPageHeader eyebrow="Workspace" title="My CVs" description="Every CV is saved to your account, so you can edit it on any device." />
        <ResumeLibrary resumes={cloudRows} quota={quota} selection={viewer.selection} />
      </div>,
    ),
  "/editor": () => {
    const row = cloudRows.find((r) => r.id === (search.get("id") ?? page.slice("/editor/".length)));
    return row ? <ResumeBuilder key={row.id} cloud={row} plan={viewerPlan} signedIn ai={editorAi} /> : <NotFound />;
  },
  "/dashboard/templates": () =>
    dashboard(
      <div className="mx-auto max-w-7xl">
        <DashboardPageHeader eyebrow="Templates" title="Resume Templates" description="Bookmark the designs you like." />
        <DashboardTemplates savedSlugs={["noir"]} initialView={search.get("view") === "saved" ? "saved" : "all"} recommendedStyle="Modern" viewer={viewer} />
      </div>,
    ),
  "/dashboard/settings": () => dashboard(<SettingsView user={user} preferences={{ language: "en", theme: "system", currency: "USD" }} />),
  "/dashboard/profile": () => dashboard(<ProfileView user={user} onboarding={onboarding} />),
  "/dashboard/help": () => dashboard(<HelpPage />),
  "/dashboard/ai-generator": () =>
    dashboard(
      <div className="mx-auto max-w-6xl">
        <DashboardPageHeader eyebrow="AI tools" title="AI Resume Generator" description="Write about your experience in your own words. AI turns it into a clear, complete CV draft." />
        <ResumeGenerator status={aiStatus} templateSlug={viewer.selection?.templateSlug} />
      </div>,
    ),
  "/dashboard/cover-letters": () =>
    dashboard(
      <div className="mx-auto max-w-6xl">
        <DashboardPageHeader eyebrow="AI tools" title="Cover Letters" description="Write a letter for each job from your CV, then edit, save, copy or download it." />
        <CoverLetters status={aiStatus} resumes={cloudRows.map((r) => ({ id: r.id, title: r.title }))} letters={readLetters()} />
      </div>,
    ),
  "/dashboard/ats-analyzer": () =>
    dashboard(
      <div className="mx-auto max-w-6xl">
        <DashboardPageHeader eyebrow="AI tools" title="ATS Analyzer" description="See how applicant tracking systems read your CV, and how well it matches a job." />
        <AtsAnalyzer status={aiStatus} resumes={cloudRows} />
      </div>,
    ),
  "/checkout": () => (
    <div className="min-h-screen px-4 py-6 sm:px-6">
      <main className="mx-auto mt-8 max-w-5xl pb-12">
        <h1 className="font-display text-3xl font-extrabold text-ink">Upgrade your plan</h1>
        <div className="mt-8">
          <CheckoutPanel
            plans={pricingPlans.filter((p) => p.tier !== "free")}
            initialPlan={search.get("plan") ?? "premium"}
            initialInterval={search.get("interval") === "yearly" ? "yearly" : "monthly"}
            initialGateway={search.get("pay") === "safepay" ? "safepay" : "stripe"}
            effectivePlan={planById(billingFixture().effectivePlan)}
            subscription={billingFixture().subscription}
            availability={payAvailability()}
          />
        </div>
      </main>
    </div>
  ),
  "/dashboard/billing": () =>
    dashboard(
      <div className="mx-auto max-w-6xl">
        <DashboardPageHeader eyebrow="Account" title="Billing & Plan" description="Your plan, renewal date, usage, payments and invoices." />
        <BillingOverview billing={billingFixture()} now={Date.parse("2026-11-22T10:00:00Z")} />
      </div>,
    ),
  "/billing/return": () => (
    <main className="flex min-h-screen items-center justify-center px-4">
      <ReturnStatus state={(search.get("state") as "paid") ?? "paid"} invoiceNumber={search.get("state") === "paid" ? "INV-2026-000001" : undefined} />
    </main>
  ),
  "/invoices/detail": () => (
    <div className="mx-auto max-w-3xl px-4 py-6">
      <InvoiceView
        invoice={{ id: "i1", number: "INV-2026-000001", plan: "premium", plan_name: "Premium", billing_interval: "monthly", period_start: "2026-11-22T10:00:00Z", period_end: "2026-12-22T10:00:00Z", amount: 1999, currency: "PKR", status: "paid", provider: "safepay", customer_name: "Ayesha Khan", customer_email: "ayesha@example.com", seller: { name: "ResumeNest", address: "Lahore, Pakistan", tax_id: "1234567-8", email: "support@example.com", footer: "Thank you for your business.", app: "ResumeNest" }, issued_at: "2026-11-22T10:00:00Z" }}
      />
    </div>
  ),
  "/__gateway": () => <main className="p-8"><h1>Gateway page (test stand-in)</h1><p>{search.toString()}</p></main>,
  "/__error": () => <ErrorPage error={new Error("Test error")} reset={() => {}} />,
  "/__loading": () => <Loading />,
};

// ---- Admin panel: server pages are async functions; call them and render the result. ----
const adminPages: Record<string, (props: { searchParams: Promise<Record<string, string>>; params: Promise<Record<string, string>> }) => Promise<JSX.Element>> = {
  "/admin": AdminOverviewPage,
  "/admin/users": AdminUsersPage as never,
  "/admin/subscriptions": AdminSubscriptionsPage as never,
  "/admin/ai": AdminAiPage as never,
  "/admin/templates": AdminTemplatesPage as never,
  "/admin/analytics": AdminAnalyticsPage as never,
  "/admin/settings": AdminSettingsPage as never,
  "/admin/logs": AdminLogsPage as never,
};
const adminRole = (search.get("as") ?? params.get("as")) as string | null;
(globalThis as unknown as { __ADMIN_ROLE: string | null }).__ADMIN_ROLE = ["super_admin", "admin", "support"].includes(adminRole ?? "") ? adminRole : null;

async function renderAdmin(): Promise<JSX.Element | null> {
  if (page === "/admin/login") return <AdminLoginPageView />;
  const userPage = page.startsWith("/admin/users/") ? page.slice("/admin/users/".length) : null;
  const Page = userPage ? (AdminUserPage as never as (typeof adminPages)[string]) : adminPages[page];
  if (!Page) return null;
  try {
    const searchParams = Promise.resolve(Object.fromEntries(search.entries()));
    const routeParams = Promise.resolve(userPage ? { id: userPage } : {});
    const content = await Page({ searchParams, params: routeParams });
    return await AdminLayout({ children: content });
  } catch (error) {
    if ((error as Error).message.startsWith("/admin/login")) return <AdminLoginPageView notice="You're signed in with an account that doesn't have admin access. Sign in with an admin account." />;
    if ((error as Error).message === "NEXT_NOT_FOUND") return <NotFound />;
    throw error;
  }
}

function AdminLoginPageView({ notice }: { notice?: string }) {
  return (
    <div className="admin-theme flex min-h-screen items-center justify-center bg-[#0b0618] px-4 text-white">
      <div className="w-full max-w-sm rounded-3xl border border-white/10 bg-white/[0.05] p-6">
        <h1 className="mb-6 text-center font-display text-2xl font-bold">ResumeNest Admin</h1>
        <AdminLoginForm next="/admin" notice={notice} />
      </div>
    </div>
  );
}

let resolved: JSX.Element | null = null;
const render =
  routes[page] ?? (page.startsWith("/templates/") ? routes["/templates/detail"] : page.startsWith("/editor/") ? routes["/editor"] : () => <NotFound />);
(async () => {
  const asyncPages: Record<string, () => Promise<JSX.Element>> = { "/contact": ContactPage, "/privacy": PrivacyPage, "/terms": TermsPage, "/refunds": RefundsPage, "/cookies": CookiesPage, "/": HomePage as never };
  if (asyncPages[page]) resolved = await asyncPages[page]();
  const admin = page.startsWith("/admin") ? await renderAdmin() : null;
  createRoot(document.getElementById("root")!).render(
    <StrictMode>
      {admin ?? render()}
      <Toaster />
    </StrictMode>,
  );
})();
