import Link from "next/link";
import { ArrowUpRight, Check, Sparkles, TriangleAlert } from "lucide-react";
import type { ReactNode } from "react";
import { Container } from "@/components/ui/Container";
import { IconBadge } from "@/components/ui/IconBadge";
import { Reveal } from "@/components/ui/Reveal";
import { SectionHeading } from "@/components/ui/SectionHeading";
import { aiFeatures, type AiFeature } from "@/config/features";
import { cn } from "@/lib/utils";

interface AiFeaturesProps {
  id?: string;
  title?: ReactNode;
  description?: string;
}

const glows = {
  purple: "group-hover:shadow-[0_30px_70px_-30px_rgb(124_58_237/0.8)]",
  blue: "group-hover:shadow-[0_30px_70px_-30px_rgb(37_99_235/0.8)]",
  pink: "group-hover:shadow-[0_30px_70px_-30px_rgb(236_72_153/0.8)]",
};

/** Bento grid of AI tools on a dark "aurora" background. */
export function AiFeatures({
  id = "ai-assistant",
  title = (
    <>
      Your Personal <span className="text-gradient-light">AI Career Assistant</span>
    </>
  ),
  description = "From the first draft to the interview, AI helps you write, improve and tailor every step of your job search.",
}: AiFeaturesProps) {
  const [generator, summary, experience, skills, cover, ats, matching, interview] = aiFeatures;

  return (
    <section id={id} data-theme="dark" className="section-y relative isolate scroll-mt-20 overflow-hidden bg-aurora text-white">
      <div aria-hidden="true" className="absolute inset-0 -z-10 bg-grid-dark mask-[radial-gradient(ellipse_at_top,black,transparent_70%)]" />
      <Container>
        <SectionHeading
          tone="dark"
          eyebrow={
            <>
              <Sparkles className="size-4" aria-hidden="true" />
              AI Resume Builder
            </>
          }
          title={title}
          description={description}
        />
        <Reveal delay={0.15}>
          <p className="mx-auto mt-4 w-fit rounded-full bg-white/8 px-4 py-1.5 text-center text-xs font-medium text-white/60 ring-1 ring-white/10">
            Preview of the AI toolkit · being built in upcoming phases
          </p>
        </Reveal>

        <div className="mt-12 grid grid-cols-1 gap-4 sm:mt-14 sm:grid-cols-2 lg:grid-cols-6 lg:gap-5">
          <BentoCard feature={generator} className="lg:col-span-3" visual={<GeneratorVisual />} />
          <BentoCard feature={ats} className="lg:col-span-3" visual={<AtsVisual />} />
          <BentoCard feature={summary} className="lg:col-span-2" />
          <BentoCard feature={experience} className="lg:col-span-2" />
          <BentoCard feature={skills} className="lg:col-span-2" visual={<SkillsVisual />} />
          <BentoCard feature={cover} className="lg:col-span-2" />
          <BentoCard feature={matching} className="lg:col-span-2" visual={<MatchVisual />} />
          <BentoCard feature={interview} className="lg:col-span-2" />
        </div>
      </Container>
    </section>
  );
}

function BentoCard({ feature, className, visual }: { feature: AiFeature; className?: string; visual?: ReactNode }) {
  return (
    <Reveal className={cn("h-full", className)}>
      <Link
        href={`/features#${feature.id}`}
        className={cn(
          "group relative flex h-full flex-col overflow-hidden rounded-3xl bg-white/[0.04] p-5 ring-1 ring-white/10 transition duration-500 ease-(--ease-premium) hover:-translate-y-1 hover:bg-white/[0.07] hover:ring-white/25 sm:p-6",
          glows[feature.tone],
        )}
      >
        <span
          aria-hidden="true"
          className="pointer-events-none absolute -right-16 -top-16 size-40 rounded-full opacity-0 blur-3xl transition duration-500 group-hover:opacity-60"
          style={{ background: `var(--color-brand-${feature.tone})` }}
        />
        <div className="flex items-start justify-between gap-3">
          <IconBadge icon={feature.icon} tone={feature.tone} className="transition duration-500 group-hover:scale-110 group-hover:-rotate-6" />
          <ArrowUpRight className="size-5 text-white/30 transition duration-300 group-hover:-translate-y-0.5 group-hover:translate-x-0.5 group-hover:text-white" aria-hidden="true" />
        </div>
        <h3 className="type-h3 mt-5 text-white">{feature.title}</h3>
        <p className="mt-2 text-sm leading-relaxed text-white/65">{feature.description}</p>
        {visual ? <div className="mt-5 flex-1">{visual}</div> : (
          <ul className="mt-4 flex flex-wrap gap-1.5">
            {feature.highlights.map((item) => (
              <li key={item} className="rounded-full bg-white/8 px-2.5 py-1 text-xs text-white/70">
                {item}
              </li>
            ))}
          </ul>
        )}
      </Link>
    </Reveal>
  );
}

/* ---- Mini product illustrations ---- */

function GeneratorVisual() {
  return (
    <div className="space-y-2.5 rounded-2xl bg-night/60 p-3.5 ring-1 ring-white/10">
      <div className="ml-auto w-fit max-w-[85%] rounded-2xl rounded-br-md bg-white/10 px-3 py-2 text-xs text-white/85">
        I&apos;m a product designer with 8 years of experience…
      </div>
      <div className="w-fit max-w-[90%] rounded-2xl rounded-bl-md bg-brand-gradient px-3 py-2 text-xs text-white">
        <span className="flex items-center gap-1.5 font-semibold">
          <Sparkles className="size-3.5" aria-hidden="true" /> Draft ready
        </span>
        <span className="mt-1 block text-white/85">Summary, 3 roles and 6 skills added to your resume.</span>
      </div>
      <div className="flex gap-1.5 pl-1">
        {[0, 1, 2].map((dot) => (
          <span key={dot} className="size-1.5 animate-shimmer rounded-full bg-white/50" style={{ animationDelay: `${dot * 0.2}s` }} />
        ))}
      </div>
    </div>
  );
}

function AtsVisual() {
  return (
    <div className="flex items-center gap-4 rounded-2xl bg-night/60 p-3.5 ring-1 ring-white/10">
      <div
        className="flex size-20 shrink-0 items-center justify-center rounded-full"
        style={{ background: "conic-gradient(var(--color-brand-pink), var(--color-brand-purple) 92%, rgb(255 255 255 / 0.1) 0)" }}
      >
        <span className="flex size-16 flex-col items-center justify-center rounded-full bg-night">
          <span className="font-display text-xl font-bold">92</span>
          <span className="text-[0.6rem] text-white/50">ATS</span>
        </span>
      </div>
      <ul className="min-w-0 space-y-1.5 text-xs text-white/75">
        <li className="flex items-center gap-2">
          <Check className="size-3.5 shrink-0 text-success" aria-hidden="true" /> Clear section headings
        </li>
        <li className="flex items-center gap-2">
          <Check className="size-3.5 shrink-0 text-success" aria-hidden="true" /> Readable text layout
        </li>
        <li className="flex items-center gap-2">
          <TriangleAlert className="size-3.5 shrink-0 text-warning" aria-hidden="true" /> Add 2 more keywords
        </li>
      </ul>
    </div>
  );
}

function SkillsVisual() {
  return (
    <div className="flex flex-wrap gap-1.5">
      {["Figma", "User Research", "Prototyping"].map((skill) => (
        <span key={skill} className="rounded-full bg-white/10 px-2.5 py-1 text-xs text-white/85">
          {skill}
        </span>
      ))}
      {["+ Design Systems", "+ A/B Testing"].map((skill) => (
        <span key={skill} className="rounded-full border border-dashed border-brand-purple-light/60 px-2.5 py-1 text-xs text-brand-purple-light">
          {skill}
        </span>
      ))}
    </div>
  );
}

function MatchVisual() {
  return (
    <div className="rounded-2xl bg-night/60 p-3 ring-1 ring-white/10">
      <div className="flex items-center justify-between text-xs">
        <span className="text-white/70">Job match</span>
        <span className="font-bold text-white">78%</span>
      </div>
      <div className="mt-2 h-2 overflow-hidden rounded-full bg-white/10">
        <div className="h-full w-[78%] rounded-full bg-brand-gradient" />
      </div>
    </div>
  );
}
