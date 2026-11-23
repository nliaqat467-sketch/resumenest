import { CoverLetters } from "@/components/ai/CoverLetters";
import { DashboardPageHeader } from "@/components/dashboard/DashboardPageHeader";
import { getAiStatus, getCoverLetterTemplates, getCoverLetters } from "@/lib/data/ai";
import { getDashboardUser } from "@/lib/data/dashboard";
import { getResumes } from "@/lib/data/resumes";

export const metadata = { title: "Cover Letters" };

export default async function CoverLettersPage() {
  const [status, resumes, letters, templates, user] = await Promise.all([getAiStatus(), getResumes(), getCoverLetters(), getCoverLetterTemplates(), getDashboardUser()]);
  return (
    <div className="mx-auto max-w-6xl">
      <DashboardPageHeader eyebrow="AI tools" title="Cover Letters" description="Write a letter for each job from your CV, then edit, save, copy or download it." />
      <CoverLetters status={status} resumes={resumes.map((r) => ({ id: r.id, title: r.title }))} letters={letters} templates={templates} userName={user.fullName} />
    </div>
  );
}
