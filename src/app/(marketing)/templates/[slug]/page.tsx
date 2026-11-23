import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { TemplateDetail } from "@/components/templates/TemplateDetail";
import { Container } from "@/components/ui/Container";
import { GradientBlobs } from "@/components/ui/GradientBlobs";
import { getTemplateBySlug } from "@/config/templates";
import { getLibraryViewer } from "@/lib/data/templates";

type Params = Promise<{ slug: string }>;
type Search = Promise<Record<string, string | undefined>>;

export async function generateMetadata({ params }: { params: Params }): Promise<Metadata> {
  const template = getTemplateBySlug((await params).slug);
  if (!template) return { title: "Template not found" };
  return {
    title: `${template.name} CV Template`,
    description: `${template.description} ${template.access === "premium" ? "Premium" : "Free"} ${template.category} template.`,
  };
}

export default async function TemplateDetailPage({ params, searchParams }: { params: Params; searchParams: Search }) {
  const [{ slug }, search, viewer] = await Promise.all([params, searchParams, getLibraryViewer()]);
  const template = getTemplateBySlug(slug);
  if (!template) notFound();
  const accent = search.accent && /^#[0-9a-fA-F]{6}$/.test(search.accent) ? search.accent : undefined;

  return (
    <section className="relative isolate overflow-hidden pb-16 pt-28 sm:pt-32">
      <GradientBlobs grid={false} className="opacity-70" />
      <Container>
        <TemplateDetail template={template} viewer={viewer} initialAccent={accent} intent={search.intent} />
      </Container>
    </section>
  );
}
