import { DashboardPageHeader } from "@/components/dashboard/DashboardPageHeader";
import { DashboardTemplates } from "@/components/dashboard/DashboardTemplates";
import { getOnboarding, getSavedTemplateSlugs } from "@/lib/data/dashboard";
import { getLibraryViewer } from "@/lib/data/templates";
import type { TemplateCategory } from "@/types/resume";

export const metadata = { title: "Resume Templates" };

const styleToCategory: Record<string, TemplateCategory> = {
  modern: "Modern",
  minimalist: "Minimal",
  creative: "Creative",
  corporate: "Corporate",
  executive: "Executive",
};

export default async function DashboardTemplatesPage({ searchParams }: { searchParams: Promise<{ view?: string }> }) {
  const [{ view }, savedSlugs, onboarding, viewer] = await Promise.all([searchParams, getSavedTemplateSlugs(), getOnboarding(), getLibraryViewer()]);
  return (
    <div className="mx-auto max-w-7xl">
      <DashboardPageHeader
        eyebrow="Templates"
        title={view === "saved" ? "Saved Templates" : "Resume Templates"}
        description="Bookmark designs you like and select the one for your CV. Both are saved to your account."
      />
      <DashboardTemplates
        key={view ?? "all"}
        savedSlugs={savedSlugs}
        viewer={viewer}
        initialView={view === "saved" ? "saved" : "all"}
        recommendedStyle={onboarding.preferredCvStyle ? styleToCategory[onboarding.preferredCvStyle] : null}
      />
    </div>
  );
}
