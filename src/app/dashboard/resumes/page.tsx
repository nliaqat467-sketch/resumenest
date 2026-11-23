import { Suspense } from "react";
import { DashboardPageHeader } from "@/components/dashboard/DashboardPageHeader";
import { ResumeLibrary } from "@/components/dashboard/ResumeLibrary";
import { getResumeQuota, getResumes } from "@/lib/data/resumes";
import { getLibraryViewer } from "@/lib/data/templates";

export const metadata = { title: "My CVs" };

export default async function ResumesPage() {
  const [resumes, quota, viewer] = await Promise.all([getResumes(), getResumeQuota(), getLibraryViewer()]);
  return (
    <div className="mx-auto max-w-6xl">
      <DashboardPageHeader eyebrow="Workspace" title="My CVs" description="Every CV is saved to your account, so you can edit it on any device." />
      <Suspense>
        <ResumeLibrary resumes={resumes} quota={quota} selection={viewer.selection} />
      </Suspense>
    </div>
  );
}
