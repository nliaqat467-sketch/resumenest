import type { Metadata } from "next";
import { Suspense } from "react";
import { ResumeBuilder } from "@/components/builder/ResumeBuilder";
import Loading from "@/app/loading";
import { getEditorAiStatus } from "@/lib/data/ai";
import { getLibraryViewer } from "@/lib/data/templates";

export const metadata: Metadata = {
  title: "Resume Editor",
  description: "Choose a template, add your photo and skills, edit anything directly on the resume and download it as a PDF.",
};

export default async function BuilderPage() {
  const [viewer, ai] = await Promise.all([getLibraryViewer(), getEditorAiStatus()]);
  return (
    <Suspense fallback={<Loading />}>
      <ResumeBuilder plan={viewer.plan} signedIn={viewer.signedIn} ai={ai} />
    </Suspense>
  );
}
