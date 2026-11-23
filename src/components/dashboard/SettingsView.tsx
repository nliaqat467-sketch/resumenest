import { CreditCard, Settings2, UserRoundX } from "lucide-react";
import { DashboardPageHeader } from "@/components/dashboard/DashboardPageHeader";
import { SubscriptionCard } from "@/components/dashboard/Overview";
import { AccountManagementSection, PersonalInfoSection, PreferencesSection, SecuritySection } from "@/components/dashboard/SettingsSections";
import type { DashboardUser, UserPreferences } from "@/types/dashboard";

const sections = [
  { id: "personal", label: "Personal info" },
  { id: "security", label: "Security" },
  { id: "preferences", label: "Preferences" },
  { id: "subscription", label: "Subscription" },
  { id: "account", label: "Account" },
];

/** Account settings layout (data is loaded by the page on the server). */
export function SettingsView({ user, preferences }: { user: DashboardUser; preferences: UserPreferences }) {
  return (
    <div className="mx-auto max-w-6xl">
      <DashboardPageHeader eyebrow="Account" title="Account Settings" description="Manage your profile, security and preferences." />
      <div className="lg:grid lg:grid-cols-[13rem_1fr] lg:gap-8">
        <nav aria-label="Settings sections" className="no-scrollbar -mx-4 mb-6 flex gap-2 overflow-x-auto px-4 lg:sticky lg:top-24 lg:mx-0 lg:mb-0 lg:h-fit lg:flex-col lg:px-0">
          {sections.map((section) => (
            <a key={section.id} href={`#${section.id}`} className="shrink-0 rounded-full bg-white px-4 py-2.5 text-sm font-semibold text-ink-soft ring-1 ring-ink/8 transition hover:text-brand-purple lg:rounded-2xl">
              {section.label}
            </a>
          ))}
        </nav>
        <div className="min-w-0 space-y-6">
          <PersonalInfoSection user={user} />
          <SecuritySection user={user} />
          <PreferencesSection preferences={preferences} icon={<Settings2 className="size-5" />} />
          <div>
            <SubscriptionCard user={user} />
            <p className="mt-3 flex items-center gap-2 px-2 text-xs text-ink-soft">
              <CreditCard className="size-4" aria-hidden="true" />
              Paid plans and billing management arrive with the payments phase. Every new account starts on Free.
            </p>
          </div>
          <AccountManagementSection user={user} icon={<UserRoundX className="size-5" />} />
        </div>
      </div>
    </div>
  );
}
