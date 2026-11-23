import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import Loading from "@/app/loading";
import { ResumeBuilder } from "@/components/builder/ResumeBuilder";
import { requireAuthUser } from "@/lib/data/dashboard";
import { getResume } from "@/lib/data/resumes";
import { getEditorAiStatus } from "@/lib/data/ai";
import { getLibraryViewer } from "@/lib/data/templates";

export const metadata: Metadata = { title: "Edit CV", robots: { index: false } };

type Params = Promise<{ id: string }>;

/** Full-screen editor for a CV saved in the account. Checked on the server; RLS limits it to the owner. */
export default async function EditCvPage({ params }: { params: Params }) {
  const { id } = await params;
  await requireAuthUser(`/editor/${id}`);
  const [resume, viewer, ai] = await Promise.all([getResume(id), getLibraryViewer(), getEditorAiStatus()]);
  if (!resume) notFound();
  return (
    <Suspense fallback={<Loading />}>
      <ResumeBuilder key={resume.id} cloud={resume} plan={viewer.plan} signedIn ai={ai} />
    </Suspense>
  );
}
