import { DashboardOverview } from "@/components/dashboard/DashboardOverview";
import { getDashboardUser, getRecentActivity } from "@/lib/data/dashboard";
import { getResumeQuota, getResumes } from "@/lib/data/resumes";
import { getCoverLetters } from "@/lib/data/ai";
import { getLibraryViewer } from "@/lib/data/templates";

export default async function DashboardPage() {
  const [user, activity, viewer, resumes, quota, letters] = await Promise.all([getDashboardUser(), getRecentActivity(6), getLibraryViewer(), getResumes(), getResumeQuota(), getCoverLetters()]);
  return <DashboardOverview user={user} activity={activity} selection={viewer.selection} resumes={resumes} quota={quota} coverLetterCount={letters.length} />;
}
