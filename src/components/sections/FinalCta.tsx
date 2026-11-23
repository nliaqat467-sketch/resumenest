import { ArrowRight, Sparkles } from "lucide-react";
import { ResumePreview } from "@/components/resume/ResumePreview";
import { Button } from "@/components/ui/Button";
import { Container } from "@/components/ui/Container";
import { Reveal } from "@/components/ui/Reveal";

export function FinalCta() {
  return (
    <section className="relative isolate overflow-hidden pb-20 pt-4 sm:pb-28">
      <Container>
        <Reveal y={32}>
          <div className="relative overflow-hidden rounded-[2.2rem] bg-brand-gradient-animated px-6 py-14 text-center text-white shadow-glow sm:rounded-[3rem] sm:px-12 sm:py-20">
            <div aria-hidden="true" className="pointer-events-none absolute -left-16 -top-16 size-64 rounded-full bg-white/15 blur-2xl" />
            <div aria-hidden="true" className="pointer-events-none absolute -bottom-20 -right-10 size-72 rounded-full bg-night/25 blur-3xl" />
            <div aria-hidden="true" className="bg-grid-dark pointer-events-none absolute inset-0 opacity-70" />

            {/* Decorative floating previews (large screens only) */}
            <div aria-hidden="true" className="pointer-events-none absolute -left-6 bottom-[-18%] hidden w-40 -rotate-12 opacity-90 lg:block xl:left-10 xl:w-48">
              <ResumePreview variant="creative" accent="#ec4899" className="rounded-md shadow-2xl" />
            </div>
            <div aria-hidden="true" className="pointer-events-none absolute -right-6 bottom-[-18%] hidden w-40 rotate-12 opacity-90 lg:block xl:right-10 xl:w-48">
              <ResumePreview variant="modern" accent="#6d28d9" className="rounded-md shadow-2xl" />
            </div>

            <div className="relative mx-auto max-w-2xl">
              <span className="inline-flex items-center gap-2 rounded-full bg-white/20 px-4 py-1.5 text-sm font-semibold backdrop-blur">
                <Sparkles className="size-4" aria-hidden="true" />
                Free to get started
              </span>
              <h2 className="mt-6 type-h1">
                Your Next Opportunity Starts With a Better Resume.
              </h2>
              <div className="mt-9">
                <Button href="/builder" variant="white" size="lg">
                  Create Your Free Resume
                  <ArrowRight className="size-5" aria-hidden="true" />
                </Button>
              </div>
            </div>
          </div>
        </Reveal>
      </Container>
    </section>
  );
}
