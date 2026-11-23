import type { Metadata } from "next";
import { LayoutTemplate } from "lucide-react";
import { Suspense } from "react";
import { PageHeader } from "@/components/layout/PageHeader";
import { FinalCta } from "@/components/sections/FinalCta";
import { TemplateLibrary } from "@/components/templates/TemplateLibrary";
import { Container } from "@/components/ui/Container";
import { Skeleton } from "@/components/ui/Spinner";
import { resumeTemplates } from "@/config/templates";
import { getLibraryViewer, getTemplatePopularity } from "@/lib/data/templates";

export const metadata: Metadata = {
  title: "Resume Templates — 36 Professional, ATS-Friendly CV Designs",
  description: `Explore ${resumeTemplates.length} professionally designed CV templates: professional, modern, minimal, executive, creative, corporate, student, technology and academic.`,
};

export default async function TemplatesPage() {
  const [viewer, popularity] = await Promise.all([getLibraryViewer(), getTemplatePopularity()]);
  return (
    <>
      <PageHeader
        eyebrow={
          <>
            <LayoutTemplate className="size-4" aria-hidden="true" />
            Template Library
          </>
        }
        title={
          <>
            Choose Your Perfect <span className="text-gradient">CV Design</span>
          </>
        }
        description="Explore professionally designed templates and create a CV that gets noticed."
      />
      <section className="pb-20 sm:pb-28">
        <Container>
          <Suspense fallback={<LibrarySkeleton />}>
            <TemplateLibrary viewer={viewer} popularity={popularity} />
          </Suspense>
        </Container>
      </section>
      <FinalCta />
    </>
  );
}

function LibrarySkeleton() {
  return (
    <div role="status" aria-label="Loading templates">
      <Skeleton className="h-12 w-full rounded-full" />
      <div className="mt-6 grid grid-cols-2 gap-4 lg:grid-cols-3 xl:grid-cols-4">
        {Array.from({ length: 8 }, (_, i) => (
          <Skeleton key={i} className="aspect-[3/4] w-full rounded-3xl" />
        ))}
      </div>
    </div>
  );
}
