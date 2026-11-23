import { Download, FileCheck2, Sparkles } from "lucide-react";
import type { ReactNode } from "react";
import { ResumePreview } from "@/components/resume/ResumePreview";
import { Container } from "@/components/ui/Container";
import { Reveal } from "@/components/ui/Reveal";
import { SectionHeading } from "@/components/ui/SectionHeading";

interface Step {
  title: string;
  description: string;
  visual: ReactNode;
}

const steps: Step[] = [
  {
    title: "Choose Your Template",
    description: "Browse professionally designed layouts and pick the one that matches your career story.",
    visual: <TemplateVisual />,
  },
  {
    title: "Add Your Information or Use AI",
    description: "Type your details yourself or let AI draft your summary, experience and skills for you.",
    visual: <FormVisual />,
  },
  {
    title: "Customize and Download Your Resume",
    description: "Fine-tune fonts, colors and layout, then export a polished, print-ready PDF.",
    visual: <DownloadVisual />,
  },
];

export function HowItWorks() {
  return (
    <section id="how-it-works" className="relative isolate scroll-mt-20 overflow-hidden section-y">
      <Container>
        <SectionHeading
          eyebrow="How It Works"
          title={
            <>
              Three Simple Steps to a <span className="text-gradient">Standout Resume</span>
            </>
          }
          description="No design skills needed. Go from blank page to finished resume in minutes."
        />

        <div className="relative mt-14 grid gap-6 lg:grid-cols-3 lg:gap-8">
          <div
            aria-hidden="true"
            className="absolute left-[16%] right-[16%] top-[7.2rem] hidden border-t-2 border-dashed border-brand-purple/25 lg:block"
          />
          {steps.map((step, index) => (
            <Reveal key={step.title} delay={index * 0.1} className="h-full">
              <div className="relative flex h-full flex-col rounded-[2rem] border border-white bg-white p-5 shadow-card transition duration-300 hover:-translate-y-1.5 hover:shadow-glow sm:p-6">
                <div className="relative flex h-44 items-center justify-center overflow-hidden rounded-3xl bg-linear-to-br from-brand-purple/10 via-brand-blue/10 to-brand-pink/15">
                  {step.visual}
                </div>
                <div className="mt-6 flex items-center gap-3">
                  <span className="flex size-10 shrink-0 items-center justify-center rounded-full bg-brand-gradient font-display text-base font-bold text-white shadow-glow">
                    {index + 1}
                  </span>
                  <h3 className="font-display text-lg font-bold leading-snug text-ink">{step.title}</h3>
                </div>
                <p className="mt-3 text-sm leading-relaxed text-ink-soft sm:text-base">{step.description}</p>
              </div>
            </Reveal>
          ))}
        </div>
      </Container>
    </section>
  );
}

function TemplateVisual() {
  return (
    <div className="flex items-end gap-2.5">
      <div className="w-16 -rotate-6 opacity-90">
        <ResumePreview variant="minimalist" accent="#7c3aed" className="rounded shadow-md ring-1 ring-ink/5" />
      </div>
      <div className="relative w-24">
        <ResumePreview variant="creative" accent="#ec4899" className="rounded shadow-xl ring-2 ring-brand-purple" />
        <span className="absolute -right-2 -top-2 flex size-6 items-center justify-center rounded-full bg-brand-purple text-white shadow-md">
          <FileCheck2 className="size-3.5" aria-hidden="true" />
        </span>
      </div>
      <div className="w-16 rotate-6 opacity-90">
        <ResumePreview variant="modern" accent="#2563eb" className="rounded shadow-md ring-1 ring-ink/5" />
      </div>
    </div>
  );
}

function FormVisual() {
  return (
    <div className="w-[78%] space-y-2.5">
      <div className="rounded-xl bg-white p-2.5 shadow-sm ring-1 ring-ink/5">
        <p className="text-[0.6rem] font-semibold uppercase tracking-wider text-ink-soft">Job title</p>
        <p className="text-sm font-semibold text-ink">Product Designer</p>
      </div>
      <div className="rounded-xl bg-white p-2.5 shadow-sm ring-1 ring-ink/5">
        <p className="text-[0.6rem] font-semibold uppercase tracking-wider text-ink-soft">Summary</p>
        <div className="mt-1.5 space-y-1">
          <div className="h-1.5 w-full rounded-full bg-ink/10" />
          <div className="h-1.5 w-2/3 rounded-full bg-ink/10" />
        </div>
      </div>
      <div className="flex justify-end">
        <span className="inline-flex items-center gap-1.5 rounded-full bg-brand-gradient px-3.5 py-1.5 text-xs font-semibold text-white shadow-glow">
          <Sparkles className="size-3.5" aria-hidden="true" />
          Write with AI
        </span>
      </div>
    </div>
  );
}

function DownloadVisual() {
  return (
    <div className="flex items-center gap-4">
      <div className="w-20 rotate-[-4deg]">
        <ResumePreview variant="executive" accent="#c9a227" className="rounded shadow-xl ring-1 ring-ink/5" />
      </div>
      <div className="space-y-2.5">
        <div className="flex items-center gap-1.5 rounded-full bg-white px-3 py-1.5 shadow-sm ring-1 ring-ink/5">
          <span className="size-3.5 rounded-full bg-brand-purple" />
          <span className="size-3.5 rounded-full bg-brand-blue" />
          <span className="size-3.5 rounded-full bg-brand-pink" />
        </div>
        <span className="inline-flex items-center gap-1.5 rounded-full bg-ink px-3.5 py-2 text-xs font-semibold text-white shadow-md">
          <Download className="size-3.5" aria-hidden="true" />
          Download PDF
        </span>
      </div>
    </div>
  );
}
