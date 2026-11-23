import { ActivityFeed, QuickActions, StatsGrid, SubscriptionCard, WelcomeBanner } from "@/components/dashboard/Overview";
import { ResumeLibrary } from "@/components/dashboard/ResumeLibrary";
import { SelectedTemplateCard } from "@/components/dashboard/SelectedTemplateCard";
import type { ActivityItem, CloudResume, DashboardUser, ResumeQuota, TemplateSelection } from "@/types/dashboard";

/** Presentational dashboard overview (data is loaded by the page on the server). */
export function DashboardOverview({
  user,
  activity,
  selection,
  resumes,
  quota,
  coverLetterCount = 0,
}: {
  user: DashboardUser;
  activity: ActivityItem[];
  selection: TemplateSelection | null;
  resumes: CloudResume[];
  quota: ResumeQuota;
  coverLetterCount?: number;
}) {
  return (
    <div className="mx-auto max-w-7xl space-y-6 sm:space-y-8">
      <WelcomeBanner user={user} />
      <StatsGrid user={user} resumes={resumes} coverLetterCount={coverLetterCount} />
      <QuickActions />
      <div className="grid gap-6 xl:grid-cols-2">
        <SelectedTemplateCard selection={selection} />
        <SubscriptionCard user={user} />
      </div>
      <ResumeLibrary compact resumes={resumes} quota={quota} selection={selection} />
      <ActivityFeed items={activity} />
    </div>
  );
}
