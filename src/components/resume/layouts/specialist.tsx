"use client";

import type { ReactNode } from "react";
import { Add, Chips, Contact, E, Education, Name, Photo, SkillBars, Summary, TextList, Title, mix, useR } from "@/components/resume/blocks";
import { cn } from "@/lib/utils";

/* Specialist layouts: Academic (Scholarly, Faculty), Technology (Terminal), Experienced (Chronicle).
   Helpers that wrap editable content live at module level so focus is never lost while editing. */

const bodyText = "text-[length:calc(2.05cqw*var(--ts,1))] leading-[1.45]";

/** Projects rendered as academic publications (title + venue/year). */
function Publications({ numbered = false, accent }: { numbered?: boolean; accent: string }) {
  const { d } = useR();
  return (
    <ol className="mt-[1.2cqw] space-y-[1.2cqw]">
      {d.projects.map((item, i) => (
        <li key={i} className="flex gap-[1.6cqw]">
          {numbered ? (
            <span className="w-[3cqw] shrink-0 text-right font-semibold" style={{ color: accent }}>
              [{i + 1}]
            </span>
          ) : null}
          <span>
            <E p={`projects.${i}.name`} className="font-semibold text-slate-900">
              {item.name}
            </E>
            {". "}
            <E p={`projects.${i}.description`} className="italic">
              {item.description}
            </E>
          </span>
        </li>
      ))}
      <Add list="projects" label="Publication" />
    </ol>
  );
}

/** Experience as a dated list (academic appointments). */
function Appointments({ accent }: { accent: string }) {
  const { d } = useR();
  return (
    <>
      {d.experience.map((job, i) => (
        <div key={i} className="mt-[1.8cqw] grid grid-cols-[20%_1fr] gap-[3cqw]">
          <E p={`experience.${i}.period`} className="text-[1.85cqw] font-semibold" style={{ color: accent }}>
            {job.period}
          </E>
          <div>
            <p>
              <E p={`experience.${i}.role`} className="font-bold text-slate-900">
                {job.role}
              </E>
              {", "}
              <E p={`experience.${i}.company`} className="italic">
                {job.company}
              </E>
            </p>
            <ul className="mt-[0.5cqw] list-disc space-y-[0.3cqw] pl-[3cqw] marker:text-slate-400">
              {job.bullets.map((bullet, b) => (
                <li key={`${b}-${bullet}`}>
                  <E p={`experience.${i}.bullets.${b}`}>{bullet}</E>
                </li>
              ))}
            </ul>
          </div>
        </div>
      ))}
      <Add list="experience" label="Appointment" />
    </>
  );
}

/* ================================================================== */
/* Scholarly — classic academic CV, single column, no photo           */
/* ================================================================== */
function Scholarly() {
  const { accent, d } = useR();
  const H = ({ children }: { children: string }) => (
    <p className="font-heading mt-[3.4cqw] border-b pb-[0.6cqw] text-[2.6cqw] font-semibold uppercase tracking-[0.14em]" style={{ color: accent, borderColor: mix(accent, 35) }}>
      {children}
    </p>
  );
  return (
    <div className={cn("absolute inset-0 px-[8cqw] py-[7cqw] text-slate-700", bodyText)}>
      <header className="text-center">
        <Name className="text-[6.2cqw] font-semibold tracking-wide text-slate-900" />
        <Title className="mt-[1cqw] text-[2.3cqw] italic" />
        <p className="mt-[1.6cqw] text-[1.85cqw] text-slate-500">
          <E p="email">{d.email}</E> · <E p="phone">{d.phone}</E> · <E p="location">{d.location}</E>
        </p>
      </header>
      <H>Research Interests</H>
      <TextList list="skills" separator="; " label="Interest" />
      <H>Education</H>
      <Education inline titleClass="font-bold text-slate-900" />
      <H>Academic Appointments</H>
      <Appointments accent={accent} />
      <H>Selected Publications</H>
      <Publications numbered accent={accent} />
      <H>Honours &amp; Awards</H>
      <TextList list="certifications" separator="; " label="Award" />
      <H>Languages</H>
      <TextList list="languages" separator=", " label="Language" />
    </div>
  );
}

/* ================================================================== */
/* Faculty — two-column academic profile                              */
/* ================================================================== */
function FacultySide({ title, children }: { title: string; children: ReactNode }) {
  const { accent } = useR();
  return (
    <div className="mt-[3.6cqw]">
      <p className="font-heading mb-[1cqw] text-[2.1cqw] font-bold uppercase tracking-[0.16em]" style={{ color: accent }}>
        {title}
      </p>
      {children}
    </div>
  );
}

function Faculty() {
  const { accent } = useR();
  const H = ({ children }: { children: string }) => (
    <p className="font-heading mt-[3.4cqw] flex items-center gap-[1.6cqw] text-[2.7cqw] text-slate-900">
      {children}
      <span className="h-px flex-1" style={{ background: mix(accent, 30) }} />
    </p>
  );
  return (
    <div className={cn("absolute inset-0 flex text-slate-600", bodyText)}>
      <aside className="w-[33%] shrink-0 px-[4cqw] py-[6cqw]" style={{ background: mix(accent, 9) }}>
        <Photo className="mx-auto size-[20cqw] text-[5cqw]" style={{ boxShadow: `0 0 0 0.8cqw white, 0 0 0 1.1cqw ${accent}` }} fallbackStyle={{ background: mix(accent, 20), color: accent }} />
        <FacultySide title="Contact">
          <Contact className="text-[1.8cqw]" iconStyle={{ color: accent }} />
        </FacultySide>
        <FacultySide title="Research Focus">
          <Chips list="skills" label="Focus area" chipClass="bg-white" chipStyle={{ color: mix(accent, 85, "#000"), boxShadow: `inset 0 0 0 0.2cqw ${mix(accent, 35)}` }} />
        </FacultySide>
        <FacultySide title="Awards">
          <TextList list="certifications" separator=" · " label="Award" />
        </FacultySide>
        <FacultySide title="Languages">
          <TextList list="languages" label="Language" />
        </FacultySide>
      </aside>
      <div className="min-w-0 flex-1 px-[5cqw] py-[6.5cqw]">
        <Name className="text-[6.4cqw] leading-[1.02] text-slate-900" />
        <Title className="mt-[1.4cqw] text-[2.3cqw] font-semibold" style={{ color: accent }} />
        <H>Profile</H>
        <Summary />
        <H>Appointments</H>
        <Appointments accent={accent} />
        <H>Education</H>
        <Education />
        <H>Publications</H>
        <Publications accent={accent} />
      </div>
    </div>
  );
}

/* ================================================================== */
/* Terminal — code-editor look for technology roles                   */
/* ================================================================== */
function TermSection({ name, children }: { name: string; children: ReactNode }) {
  const { accent } = useR();
  return (
    <div className="mt-[3.4cqw]">
      <p className="font-mono text-[2.1cqw] font-bold">
        <span style={{ color: accent }}>{"// "}</span>
        <span className="text-white">{name}</span>
      </p>
      {children}
    </div>
  );
}

function TermJobs() {
  const { d, accent } = useR();
  return (
    <>
      {d.experience.map((job, i) => (
        <div key={i} className="mt-[2cqw] border-l-[0.4cqw] pl-[2.6cqw]" style={{ borderColor: mix(accent, 45, "#0d1117") }}>
          <div className="flex items-baseline justify-between gap-[2cqw]">
            <E p={`experience.${i}.role`} className="font-bold text-white">
              {job.role}
            </E>
            <E p={`experience.${i}.period`} className="shrink-0 font-mono text-[1.75cqw] text-slate-500">
              {job.period}
            </E>
          </div>
          <p className="font-mono text-[1.85cqw]" style={{ color: accent }}>
            @<E p={`experience.${i}.company`}>{job.company}</E>
          </p>
          <ul className="mt-[0.6cqw] space-y-[0.4cqw]">
            {job.bullets.map((bullet, b) => (
              <li key={`${b}-${bullet}`} className="flex gap-[1.2cqw]">
                <span className="font-mono" style={{ color: accent }}>
                  ›
                </span>
                <E p={`experience.${i}.bullets.${b}`}>{bullet}</E>
              </li>
            ))}
          </ul>
        </div>
      ))}
      <Add list="experience" label="Experience" className="text-slate-400" />
    </>
  );
}

function TermProjects() {
  const { d, accent } = useR();
  return (
    <div className="mt-[1.2cqw] space-y-[1.4cqw]">
      {d.projects.map((project, i) => (
        <div key={i} className="rounded-[1.2cqw] bg-white/5 p-[2cqw] ring-1 ring-white/10">
          <E p={`projects.${i}.name`} className="block font-mono text-[1.9cqw] font-bold" style={{ color: accent }}>
            {project.name}
          </E>
          <E p={`projects.${i}.description`} className="mt-[0.4cqw] block text-[1.8cqw]">
            {project.description}
          </E>
        </div>
      ))}
      <Add list="projects" label="Project" className="text-slate-400" />
    </div>
  );
}

function Terminal() {
  const { accent, d } = useR();
  return (
    <div className={cn("absolute inset-0 flex flex-col overflow-hidden bg-[#0d1117] text-slate-300", bodyText)}>
      <div className="flex items-center gap-[1.4cqw] border-b border-white/10 bg-[#161b22] px-[4cqw] py-[1.8cqw]">
        <span className="size-[1.6cqw] rounded-full bg-[#ff5f57]" />
        <span className="size-[1.6cqw] rounded-full bg-[#febc2e]" />
        <span className="size-[1.6cqw] rounded-full bg-[#28c840]" />
        <span className="ml-[2cqw] rounded-t-[0.8cqw] bg-[#0d1117] px-[2cqw] py-[0.6cqw] font-mono text-[1.7cqw] text-slate-400">resume.ts</span>
      </div>
      <div className="flex min-h-0 flex-1">
        <div aria-hidden="true" className="w-[5cqw] shrink-0 select-none overflow-hidden border-r border-white/5 pt-[4cqw] text-right font-mono text-[1.5cqw] leading-[2.6cqw] text-slate-700">
          {Array.from({ length: 48 }, (_, i) => (
            <div key={i} className="pr-[1.2cqw]">
              {i + 1}
            </div>
          ))}
        </div>
        <div className="min-w-0 flex-1 px-[4.5cqw] pt-[4cqw]">
          <header className="flex items-center gap-[4cqw]">
            <Photo className="size-[17cqw] text-[4.5cqw]" style={{ boxShadow: `0 0 0 0.5cqw ${accent}` }} fallbackStyle={{ background: "#161b22", color: accent }} />
            <div className="min-w-0">
              <p className="font-mono text-[1.9cqw] text-slate-500">
                <span style={{ color: mix(accent, 60, "#c084fc") }}>const</span> developer = {"{"}
              </p>
              <Name className="mt-[0.6cqw] text-[6cqw] font-bold leading-[1] text-white" />
              <Title className="mt-[1cqw] font-mono text-[2.1cqw]" style={{ color: accent }} />
            </div>
          </header>
          <Contact inline className="mt-[2.6cqw] font-mono text-[1.75cqw] text-slate-400" iconStyle={{ color: accent }} />

          <div className="grid grid-cols-[1fr_34%] gap-[4.5cqw]">
            <div className="min-w-0">
              <TermSection name="about">
                <Summary className="text-slate-300" />
              </TermSection>
              <TermSection name="experience">
                <TermJobs />
              </TermSection>
            </div>
            <aside>
              <TermSection name="tech_stack">
                <Chips list="skills" label="Skill" chipClass="rounded-[0.8cqw] font-mono" chipStyle={{ background: mix(accent, 14, "#0d1117"), color: accent }} />
              </TermSection>
              <TermSection name="projects">
                <TermProjects />
              </TermSection>
              <TermSection name="education">
                <Education titleClass="font-semibold text-white" />
              </TermSection>
            </aside>
          </div>
          <p className="mt-[2.4cqw] font-mono text-[1.9cqw] text-slate-500">{"};"}</p>
          <span className="sr-only">{d.name}</span>
        </div>
      </div>
    </div>
  );
}

/* ================================================================== */
/* Chronicle — career timeline for long experience                    */
/* ================================================================== */
function ChronicleTimeline() {
  const { d, accent } = useR();
  return (
    <div className="relative mt-[2cqw]">
      <span className="absolute bottom-[1cqw] left-[17.5%] top-[1cqw] w-[0.4cqw] rounded-full" style={{ background: `linear-gradient(${accent}, ${mix(accent, 20)})` }} />
      {d.experience.map((job, i) => (
        <div key={i} className="relative grid grid-cols-[15%_1fr] gap-[6cqw] pb-[2.6cqw]">
          <E p={`experience.${i}.period`} className="pt-[0.2cqw] text-right text-[1.8cqw] font-bold leading-tight" style={{ color: accent }}>
            {job.period}
          </E>
          <span className="absolute left-[calc(17.5%-0.9cqw)] top-[0.6cqw] size-[2.2cqw] rounded-full border-[0.5cqw] bg-white" style={{ borderColor: accent }} />
          <div>
            <E p={`experience.${i}.role`} className="block text-[2.4cqw] font-bold text-slate-900">
              {job.role}
            </E>
            <E p={`experience.${i}.company`} className="block font-semibold text-slate-500">
              {job.company}
            </E>
            <ul className="mt-[0.6cqw] space-y-[0.4cqw]">
              {job.bullets.map((bullet, b) => (
                <li key={`${b}-${bullet}`} className="flex gap-[1.2cqw]">
                  <span className="mt-[0.9cqw] h-[0.4cqw] w-[1.6cqw] shrink-0 rounded-full" style={{ background: accent }} />
                  <E p={`experience.${i}.bullets.${b}`}>{bullet}</E>
                </li>
              ))}
            </ul>
          </div>
        </div>
      ))}
      <Add list="experience" label="Role" />
    </div>
  );
}

/** Highlights strip: the first achievement of the three most recent roles. */
function ChronicleHighlights() {
  const { d, accent } = useR();
  const items = d.experience.slice(0, 3).filter((job) => job.bullets[0]);
  if (!items.length) return null;
  return (
    <div className="mt-[3cqw] grid grid-cols-3 gap-[2cqw]">
      {items.map((job, i) => (
        <div key={i} className="rounded-[1.8cqw] p-[2.2cqw]" style={{ background: mix(accent, 9) }}>
          <p className="text-[1.6cqw] font-bold uppercase tracking-[0.14em]" style={{ color: accent }}>
            Highlight {i + 1}
          </p>
          <E p={`experience.${d.experience.indexOf(job)}.bullets.0`} className="mt-[0.6cqw] block text-[1.85cqw] font-semibold leading-snug text-slate-800">
            {job.bullets[0]}
          </E>
        </div>
      ))}
    </div>
  );
}

function Chronicle() {
  const { accent } = useR();
  const H = ({ children }: { children: string }) => (
    <p className="font-heading mt-[3.4cqw] text-[2.3cqw] font-extrabold uppercase tracking-[0.18em] text-slate-900">
      <span className="mr-[1.4cqw] inline-block h-[0.6cqw] w-[4cqw] align-middle" style={{ background: accent }} />
      {children}
    </p>
  );
  return (
    <div className={cn("absolute inset-0 px-[6cqw] py-[6cqw] text-slate-600", bodyText)}>
      <header className="flex items-center gap-[4cqw]">
        <Photo className="size-[18cqw] text-[5cqw]" fallbackStyle={{ background: mix(accent, 15), color: accent }} />
        <div className="min-w-0 flex-1">
          <Name className="text-[6.6cqw] font-extrabold leading-[1] text-slate-900" />
          <Title className="mt-[1.2cqw] text-[2.6cqw] font-semibold" style={{ color: accent }} />
          <Contact inline className="mt-[1.6cqw] text-[1.8cqw]" iconStyle={{ color: accent }} />
        </div>
      </header>
      <Summary className="mt-[3cqw] border-l-[0.6cqw] pl-[2.4cqw] text-[2.15cqw] text-slate-700" />
      <ChronicleHighlights />
      <H>Career Timeline</H>
      <ChronicleTimeline />
      <div className="grid grid-cols-2 gap-[5cqw]">
        <div>
          <H>Core Skills</H>
          <SkillBars track={mix(accent, 15)} bar={accent} />
        </div>
        <div>
          <H>Education</H>
          <Education />
          <H>Certifications</H>
          <TextList list="certifications" label="Certification" />
        </div>
      </div>
    </div>
  );
}

export const specialistLayouts = {
  scholarly: Scholarly,
  faculty: Faculty,
  terminal: Terminal,
  chronicle: Chronicle,
} satisfies Record<string, () => ReactNode>;
