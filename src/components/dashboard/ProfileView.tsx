import { BriefcaseBusiness, CalendarDays, GraduationCap, LayoutTemplate, MapPin, PenLine } from "lucide-react";
import { DashboardPageHeader } from "@/components/dashboard/DashboardPageHeader";
import { PlanBadge, UserAvatar } from "@/components/dashboard/UserAvatar";
import { Button } from "@/components/ui/Button";
import type { DashboardUser, OnboardingInfo } from "@/types/dashboard";
import { formatDate } from "@/lib/utils";

const careerLabels: Record<string, string> = {
  student: "Student",
  fresh_graduate: "Fresh Graduate",
  experienced: "Experienced Professional",
  freelancer: "Freelancer",
  career_changer: "Career Changer",
};

/** Profile summary (data is loaded by the page on the server). */
export function ProfileView({ user, onboarding }: { user: DashboardUser; onboarding: OnboardingInfo }) {
  const details = [
    { icon: MapPin, label: "Country", value: user.country ?? "Not set" },
    { icon: CalendarDays, label: "Member since", value: formatDate(user.createdAt) },
    { icon: GraduationCap, label: "Career level", value: onboarding.careerLevel ? careerLabels[onboarding.careerLevel] : "Not set" },
    { icon: BriefcaseBusiness, label: "Target job", value: onboarding.targetJobTitle ?? "Not set" },
    { icon: LayoutTemplate, label: "Preferred CV style", value: onboarding.preferredCvStyle ? onboarding.preferredCvStyle[0].toUpperCase() + onboarding.preferredCvStyle.slice(1) : "Not set" },
  ];

  return (
    <div className="mx-auto max-w-4xl">
      <DashboardPageHeader eyebrow="Profile" title="My Profile" />
      <div className="overflow-hidden rounded-4xl bg-white shadow-card ring-1 ring-ink/5">
        <div className="h-28 bg-aurora sm:h-36" />
        <div className="px-5 pb-6 sm:px-8">
          <div className="-mt-12 flex flex-col items-center gap-4 sm:flex-row sm:items-end">
            <UserAvatar name={user.fullName} src={user.avatarUrl} className="size-24 text-3xl ring-4 ring-white" />
            <div className="flex-1 text-center sm:pb-1 sm:text-left">
              <h2 className="type-h3 text-ink">{user.fullName}</h2>
              <p className="text-sm text-ink-soft">{user.email}</p>
            </div>
            <div className="flex items-center gap-2 sm:pb-1">
              <PlanBadge plan={user.plan} />
              <Button href="/dashboard/settings" size="sm" variant="secondary">
                <PenLine className="size-4" aria-hidden="true" />
                Edit Profile
              </Button>
            </div>
          </div>
          <dl className="mt-8 grid gap-3 sm:grid-cols-2">
            {details.map(({ icon: Icon, label, value }) => (
              <div key={label} className="flex items-center gap-3 rounded-2xl bg-mist/60 px-4 py-3">
                <Icon className="size-5 shrink-0 text-brand-purple" aria-hidden="true" />
                <div className="min-w-0">
                  <dt className="text-xs text-ink-soft">{label}</dt>
                  <dd className="truncate text-sm font-semibold text-ink">{value}</dd>
                </div>
              </div>
            ))}
          </dl>
        </div>
      </div>
    </div>
  );
}
