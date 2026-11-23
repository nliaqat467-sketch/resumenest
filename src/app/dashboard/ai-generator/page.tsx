import { ResumeGenerator } from "@/components/ai/ResumeGenerator";
import { DashboardPageHeader } from "@/components/dashboard/DashboardPageHeader";
import { getAiStatus } from "@/lib/data/ai";
import { getLibraryViewer } from "@/lib/data/templates";

export const metadata = { title: "AI Resume Generator" };

export default async function AiGeneratorPage() {
  const [status, viewer] = await Promise.all([getAiStatus(), getLibraryViewer()]);
  return (
    <div className="mx-auto max-w-6xl">
      <DashboardPageHeader eyebrow="AI tools" title="AI Resume Generator" description="Write about your experience in your own words. AI turns it into a clear, complete CV draft." />
      <ResumeGenerator status={status} templateSlug={viewer.selection?.templateSlug} />
    </div>
  );
}
