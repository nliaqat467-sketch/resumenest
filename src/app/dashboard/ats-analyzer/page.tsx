import { AtsAnalyzer } from "@/components/ai/AtsAnalyzer";
import { DashboardPageHeader } from "@/components/dashboard/DashboardPageHeader";
import { getAiStatus } from "@/lib/data/ai";
import { getResumes } from "@/lib/data/resumes";

export const metadata = { title: "ATS Analyzer" };

export default async function AtsAnalyzerPage() {
  const [status, resumes] = await Promise.all([getAiStatus(), getResumes()]);
  return (
    <div className="mx-auto max-w-6xl">
      <DashboardPageHeader eyebrow="AI tools" title="ATS Analyzer" description="See how applicant tracking systems read your CV, and how well it matches a job." />
      <AtsAnalyzer status={status} resumes={resumes} />
    </div>
  );
}
