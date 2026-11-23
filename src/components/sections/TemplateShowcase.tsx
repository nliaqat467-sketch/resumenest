import { ArrowRight } from "lucide-react";
import { TemplateGallery } from "@/components/resume/TemplateGallery";
import { Button } from "@/components/ui/Button";
import { Container } from "@/components/ui/Container";
import { Reveal } from "@/components/ui/Reveal";
import { SectionHeading } from "@/components/ui/SectionHeading";
import { resumeTemplates } from "@/config/templates";

export function TemplateShowcase() {
  return (
    <section id="templates" className="section-y relative isolate scroll-mt-20 overflow-hidden bg-mist/60">
      <Container>
        <SectionHeading
          eyebrow="Resume Templates"
          title={
            <>
              Beautiful Resumes. <span className="text-gradient">Endless Possibilities.</span>
            </>
          }
          description="Every template has its own layout, fonts and photo style, not the same design in different colors. Pick a category, switch colors and preview before you start."
        />

        <div className="mt-12 sm:mt-14">
          <TemplateGallery showTabs limit={8} />
        </div>

        <Reveal>
          <div className="mt-12 text-center">
            <Button href="/templates" variant="dark" size="lg">
              View All {resumeTemplates.length} Templates
              <ArrowRight className="size-5" aria-hidden="true" />
            </Button>
          </div>
        </Reveal>
      </Container>
    </section>
  );
}
