"use client";

import { Check, KeyRound, LayoutTemplate, ListChecks, ShieldCheck, TriangleAlert } from "lucide-react";
import { motion, useReducedMotion } from "framer-motion";
import { Container } from "@/components/ui/Container";
import { GradientBlobs } from "@/components/ui/GradientBlobs";
import { Reveal } from "@/components/ui/Reveal";
import { SectionHeading } from "@/components/ui/SectionHeading";
import { cn } from "@/lib/utils";

const pillars = [
  {
    icon: ShieldCheck,
    title: "ATS-friendly formatting",
    description: "Real, selectable text and clean structure that applicant systems can read.",
  },
  {
    icon: LayoutTemplate,
    title: "Readable layouts",
    description: "Clear hierarchy and spacing so recruiters scan your resume in seconds.",
  },
  {
    icon: KeyRound,
    title: "Keyword relevance",
    description: "Match the language of the job description to boost your visibility.",
  },
  {
    icon: ListChecks,
    title: "Professional structure",
    description: "Standard headings and logical ordering that hiring teams expect.",
  },
];

const metrics = [
  { label: "Formatting", value: 96 },
  { label: "Keywords", value: 88 },
  { label: "Readability", value: 94 },
  { label: "Structure", value: 90 },
];

const checks = [
  { ok: true, text: "Standard section headings detected" },
  { ok: true, text: "Clean single-column text flow" },
  { ok: true, text: "Contact details are machine-readable" },
  { ok: false, text: "Add 2 more role-specific keywords" },
];

const foundKeywords = ["Product Strategy", "Figma", "User Research", "Design Systems"];
const missingKeywords = ["A/B Testing", "Stakeholder Management"];

export function AtsSection() {
  return (
    <section id="ats" className="relative isolate scroll-mt-20 overflow-hidden bg-mist/60 section-y">
      <GradientBlobs grid={false} className="opacity-60" />
      <Container>
        <div className="grid items-center gap-12 lg:grid-cols-[1fr_1.05fr] lg:gap-16">
          <div>
            <SectionHeading
              align="left"
              eyebrow="ATS-Friendly"
              title={
                <>
                  Designed to Get Your Resume <span className="text-gradient">Noticed.</span>
                </>
              }
              description="Most companies filter resumes with applicant tracking systems before a human ever sees them. We build every template to pass that first test."
            />
            <div className="mt-8 grid gap-3 sm:grid-cols-2">
              {pillars.map((pillar, index) => {
                const Icon = pillar.icon;
                return (
                  <Reveal key={pillar.title} delay={index * 0.07} className="h-full">
                    <div className="h-full rounded-2xl border border-white bg-white p-4 shadow-card">
                      <span className="flex size-10 items-center justify-center rounded-xl bg-brand-purple/10 text-brand-purple">
                        <Icon className="size-5" aria-hidden="true" />
                      </span>
                      <h3 className="mt-3 font-display text-base font-bold text-ink">{pillar.title}</h3>
                      <p className="mt-1 text-sm leading-relaxed text-ink-soft">{pillar.description}</p>
                    </div>
                  </Reveal>
                );
              })}
            </div>
          </div>

          <Reveal y={36}>
            <AnalysisCard />
          </Reveal>
        </div>
      </Container>
    </section>
  );
}

function AnalysisCard() {
  const reduceMotion = useReducedMotion();
  const score = 92;

  return (
    <div className="rounded-[2rem] border border-white bg-white p-5 shadow-[0_40px_80px_-30px_rgba(76,29,149,0.4)] sm:p-7">
      <div className="flex items-center justify-between gap-3">
        <div>
          <p className="font-display text-lg font-bold text-ink">Resume Analysis</p>
          <p className="text-xs text-ink-soft">Sample result for illustration</p>
        </div>
        <span className="rounded-full bg-emerald-50 px-3 py-1 text-xs font-semibold text-emerald-700 ring-1 ring-emerald-200">
          Looks great
        </span>
      </div>

      <div className="mt-6 flex flex-col items-center gap-6 sm:flex-row sm:items-center">
        <div className="relative size-36 shrink-0">
          <svg viewBox="0 0 120 120" className="size-full -rotate-90" aria-hidden="true">
            <defs>
              <linearGradient id="ats-gauge" x1="0" y1="0" x2="1" y2="1">
                <stop offset="0" style={{ stopColor: "var(--color-brand-purple)" }} />
                <stop offset="0.55" style={{ stopColor: "var(--color-brand-blue)" }} />
                <stop offset="1" style={{ stopColor: "var(--color-brand-pink)" }} />
              </linearGradient>
            </defs>
            <circle cx="60" cy="60" r="50" fill="none" strokeWidth="11" className="stroke-ink/8" />
            <motion.circle
              cx="60"
              cy="60"
              r="50"
              fill="none"
              strokeWidth="11"
              strokeLinecap="round"
              stroke="url(#ats-gauge)"
              initial={reduceMotion ? { pathLength: score / 100 } : { pathLength: 0 }}
              whileInView={{ pathLength: score / 100 }}
              viewport={{ once: true }}
              transition={{ duration: 1.4, ease: "easeOut" }}
            />
          </svg>
          <div className="absolute inset-0 flex flex-col items-center justify-center">
            <span className="font-display text-4xl font-extrabold text-ink">{score}</span>
            <span className="text-xs font-medium text-ink-soft">ATS score</span>
          </div>
        </div>

        <div className="w-full space-y-3">
          {metrics.map((metric) => (
            <div key={metric.label}>
              <div className="flex justify-between text-xs font-medium text-ink">
                <span>{metric.label}</span>
                <span className="text-ink-soft">{metric.value}%</span>
              </div>
              <div className="mt-1.5 h-2 overflow-hidden rounded-full bg-ink/8">
                <motion.div
                  className="h-full rounded-full bg-brand-gradient"
                  initial={reduceMotion ? { width: `${metric.value}%` } : { width: 0 }}
                  whileInView={{ width: `${metric.value}%` }}
                  viewport={{ once: true }}
                  transition={{ duration: 1, ease: "easeOut" }}
                />
              </div>
            </div>
          ))}
        </div>
      </div>

      <ul className="mt-6 space-y-2.5">
        {checks.map((check) => (
          <li key={check.text} className="flex items-start gap-3 text-sm text-ink">
            <span
              className={cn(
                "mt-0.5 flex size-5 shrink-0 items-center justify-center rounded-full text-white",
                check.ok ? "bg-emerald-500" : "bg-amber-500",
              )}
            >
              {check.ok ? (
                <Check className="size-3" strokeWidth={3} aria-hidden="true" />
              ) : (
                <TriangleAlert className="size-3" strokeWidth={3} aria-hidden="true" />
              )}
            </span>
            <span>{check.text}</span>
          </li>
        ))}
      </ul>

      <div className="mt-6 rounded-2xl bg-mist p-4">
        <p className="text-xs font-semibold uppercase tracking-wider text-ink-soft">Keyword match</p>
        <div className="mt-3 flex flex-wrap gap-2">
          {foundKeywords.map((word) => (
            <span key={word} className="rounded-full bg-emerald-100 px-3 py-1 text-xs font-semibold text-emerald-800">
              ✓ {word}
            </span>
          ))}
          {missingKeywords.map((word) => (
            <span
              key={word}
              className="rounded-full border border-dashed border-amber-400 bg-amber-50 px-3 py-1 text-xs font-semibold text-amber-800"
            >
              + {word}
            </span>
          ))}
        </div>
      </div>
    </div>
  );
}
