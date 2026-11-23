"use client";

import type { CSSProperties, ReactNode } from "react";
import {
  Add,
  Chips,
  Contact,
  E,
  Education,
  Jobs,
  Name,
  Photo,
  Projects,
  SkillBars,
  SkillDots,
  SkillListDiamond,
  Summary,
  TextList,
  Title,
  mix,
  useR,
} from "@/components/resume/blocks";
import { cn } from "@/lib/utils";

/* 20 additional layouts. Helpers that wrap editable content live at module level
   (not inside a layout) so clicking between fields never loses focus. */

const baseLayout = "absolute inset-0 text-[length:calc(2.1cqw*var(--ts,1))] leading-[1.42]";
/** Page wrapper classes. The default text colour applies only when the template doesn't set its own
 *  (cn() just joins classes, so two text colours would otherwise clash and the default could win). */
const page = (extra = "") => cn(baseLayout, /(^|\s)text-(slate|white|black|gray|zinc|neutral|stone)(-|\s|$)/.test(extra) ? "" : "text-slate-600", extra);

/* ---------------- shared extra helpers ---------------- */

/** Skills as small progress rings. */
function SkillRings() {
  const { d, accent } = useR();
  return (
    <div className="mt-[1.4cqw] grid grid-cols-3 gap-[1.8cqw]">
      {d.skills.map((skill, i) => {
        const value = Math.max(55, 95 - (i % 5) * 9);
        return (
          <div key={`${i}-${skill}`} className="flex flex-col items-center text-center">
            <span
              className="flex size-[9cqw] items-center justify-center rounded-full"
              style={{ background: `conic-gradient(${accent} ${value}%, ${mix(accent, 15)} 0)` }}
            >
              <span className="flex size-[7cqw] items-center justify-center rounded-full bg-white text-[1.7cqw] font-bold text-slate-800">
                {value}%
              </span>
            </span>
            <E p={`skills.${i}`} className="mt-[0.6cqw] text-[1.7cqw] leading-tight">
              {skill}
            </E>
          </div>
        );
      })}
      <div className="flex items-center">
        <Add list="skills" label="Skill" className="mt-0" />
      </div>
    </div>
  );
}

/** Experience with dates in a left column (timeline table). */
function DatedJobs({ accent, dateWidth = "22%", rule = true }: { accent: string; dateWidth?: string; rule?: boolean }) {
  const { d } = useR();
  return (
    <>
      {d.experience.map((job, i) => (
        <div key={i} className="mt-[2.2cqw] grid gap-[3cqw]" style={{ gridTemplateColumns: `${dateWidth} 1fr` }}>
          <E p={`experience.${i}.period`} className="text-[1.85cqw] font-semibold" style={{ color: accent }}>
            {job.period}
          </E>
          <div className={cn(rule && "border-l-[0.35cqw] pl-[3cqw]")} style={rule ? { borderColor: mix(accent, 25) } : undefined}>
            <E p={`experience.${i}.role`} className="block font-bold text-slate-900">
              {job.role}
            </E>
            <E p={`experience.${i}.company`} className="block italic">
              {job.company}
            </E>
            <ul className="mt-[0.6cqw] space-y-[0.4cqw]">
              {job.bullets.map((bullet, b) => (
                <li key={`${b}-${bullet}`} className="flex gap-[1.2cqw]">
                  <span className="mt-[1cqw] size-[0.8cqw] shrink-0 rounded-full" style={{ background: accent }} />
                  <E p={`experience.${i}.bullets.${b}`}>{bullet}</E>
                </li>
              ))}
            </ul>
          </div>
        </div>
      ))}
      <Add list="experience" label="Experience" />
    </>
  );
}

function Tile({ title, children, className, style, titleStyle }: { title: string; children: ReactNode; className?: string; style?: CSSProperties; titleStyle?: CSSProperties }) {
  return (
    <div className={cn("rounded-[2.4cqw] p-[3cqw]", className)} style={style}>
      <p className="font-heading mb-[0.6cqw] text-[2.1cqw] font-extrabold uppercase tracking-[0.14em]" style={titleStyle}>
        {title}
      </p>
      {children}
    </div>
  );
}

function IconHeading({ children, glyph }: { children: string; glyph: string }) {
  const { accent } = useR();
  return (
    <div className="mt-[3.4cqw] flex items-center gap-[1.8cqw]">
      <span className="flex size-[4.4cqw] items-center justify-center rounded-full text-[2.1cqw] font-bold text-white" style={{ background: accent }}>
        {glyph}
      </span>
      <p className="font-heading text-[2.4cqw] font-bold uppercase tracking-[0.14em] text-slate-900">{children}</p>
      <span className="h-px flex-1 bg-slate-200" />
    </div>
  );
}

/* ================================================================== */
/* MODERN                                                             */
/* ================================================================== */

/** Zenith — light right sidebar, accent stripe. */
function Zenith() {
  const { accent } = useR();
  const H = ({ children }: { children: string }) => (
    <p className="font-heading mt-[3.4cqw] text-[2.3cqw] font-bold uppercase tracking-[0.18em]" style={{ color: accent }}>
      {children}
    </p>
  );
  return (
    <div className={page("flex")}>
      <div className="w-[2cqw] shrink-0" style={{ background: `linear-gradient(${accent}, ${mix(accent, 40)})` }} />
      <div className="min-w-0 flex-1 px-[5cqw] py-[6cqw]">
        <Name className="text-[7cqw] font-extrabold leading-[1] text-slate-900" />
        <Title className="mt-[1.4cqw] text-[2.6cqw] font-medium" style={{ color: accent }} />
        <H>Profile</H>
        <Summary />
        <H>Experience</H>
        <Jobs accent={accent} dot={accent} />
        <H>Education</H>
        <Education />
      </div>
      <aside className="w-[33%] shrink-0 px-[3.6cqw] py-[6cqw]" style={{ background: mix(accent, 8) }}>
        <Photo className="mx-auto mb-[3cqw] size-[20cqw] text-[5cqw] shadow-lg" style={{ boxShadow: `0 0 0 0.8cqw white, 0 0 0 1.2cqw ${accent}` }} fallbackStyle={{ background: mix(accent, 20), color: accent }} />
        <H>Contact</H>
        <Contact className="mt-[1.2cqw] text-[1.85cqw]" iconStyle={{ color: accent }} />
        <H>Skills</H>
        <SkillBars track={mix(accent, 20)} bar={accent} />
        <H>Languages</H>
        <TextList list="languages" label="Language" />
      </aside>
    </div>
  );
}

/** Pulse — arc header with centered photo and skill rings. */
function Pulse() {
  const { accent } = useR();
  const H = ({ children }: { children: string }) => (
    <p className="font-heading mt-[3.2cqw] flex items-center gap-[1.4cqw] text-[2.3cqw] font-bold uppercase tracking-[0.16em] text-slate-900">
      <span className="h-[0.6cqw] w-[3cqw] rounded-full" style={{ background: accent }} />
      {children}
    </p>
  );
  return (
    <div className={page()}>
      <div className="relative h-[19%] overflow-hidden" style={{ background: `linear-gradient(135deg, ${accent}, ${mix(accent, 55, "#3b82f6")})` }}>
        <span className="absolute -left-[10cqw] -top-[10cqw] size-[30cqw] rounded-full bg-white/10" />
        <span className="absolute -right-[6cqw] top-[4cqw] size-[18cqw] rounded-full bg-white/10" />
        <div className="absolute -bottom-[40cqw] left-1/2 size-[120cqw] -translate-x-1/2 rounded-full bg-white" />
      </div>
      <div className="-mt-[16cqw] flex flex-col items-center px-[6cqw] text-center">
        <Photo className="relative size-[22cqw] border-[1cqw] border-white text-[6cqw] shadow-xl" fallbackStyle={{ background: mix(accent, 15), color: accent }} />
        <Name className="mt-[2cqw] text-[6.2cqw] font-extrabold leading-none text-slate-900" />
        <Title className="mt-[1.2cqw] text-[2.4cqw] font-semibold uppercase tracking-[0.2em]" style={{ color: accent }} />
        <Contact inline className="mt-[2cqw] justify-center text-[1.85cqw]" iconStyle={{ color: accent }} />
      </div>
      <div className="grid grid-cols-[1fr_36%] gap-[5cqw] px-[6cqw]">
        <div className="min-w-0">
          <H>About</H>
          <Summary />
          <H>Experience</H>
          <Jobs accent={accent} dot={accent} />
        </div>
        <aside>
          <H>Skills</H>
          <SkillRings />
          <H>Education</H>
          <Education />
        </aside>
      </div>
    </div>
  );
}

/** Galaxy — deep navy, grid lines, gradient name. */
function Galaxy() {
  const { accent } = useR();
  const H = ({ children }: { children: string }) => (
    <p className="font-heading mt-[3.4cqw] text-[2.2cqw] font-bold uppercase tracking-[0.22em]" style={{ color: mix(accent, 60) }}>
      {children}
    </p>
  );
  return (
    <div
      className={page("overflow-hidden px-[6cqw] py-[6cqw] text-slate-300")}
      style={{
        background: "#0a0f2c",
        backgroundImage: "linear-gradient(rgb(255 255 255 / 0.05) 1px, transparent 1px), linear-gradient(90deg, rgb(255 255 255 / 0.05) 1px, transparent 1px)",
        backgroundSize: "6cqw 6cqw",
      }}
    >
      <span className="absolute -left-[20cqw] top-[30%] size-[50cqw] rounded-full opacity-30 blur-[10cqw]" style={{ background: accent }} />
      <span className="absolute -right-[10cqw] -top-[10cqw] size-[40cqw] rounded-full bg-[#ec4899] opacity-20 blur-[10cqw]" />
      <header className="relative flex items-center gap-[4cqw]">
        <Photo className="size-[19cqw] text-[5cqw]" style={{ boxShadow: `0 0 4cqw ${accent}` }} fallbackStyle={{ background: "#1e2550", color: "#fff" }} />
        <div className="min-w-0">
          <Name
            className="text-[7cqw] font-bold leading-[1]"
            style={{ backgroundImage: `linear-gradient(90deg, #fff, ${mix(accent, 70)})`, WebkitBackgroundClip: "text", backgroundClip: "text", color: "transparent" }}
          />
          <Title className="mt-[1.4cqw] text-[2.4cqw] tracking-[0.2em] uppercase text-white/70" />
        </div>
      </header>
      <div className="relative mt-[3.5cqw] rounded-[2.4cqw] border border-white/10 bg-white/5 p-[3cqw]">
        <Contact inline className="text-[1.85cqw]" iconStyle={{ color: mix(accent, 60) }} />
        <Summary className="text-white/80" />
      </div>
      <div className="relative grid grid-cols-[1fr_33%] gap-[5cqw]">
        <div className="min-w-0">
          <H>Experience</H>
          <Jobs accent={mix(accent, 60)} titleClass="font-bold text-white" dot={mix(accent, 60)} />
        </div>
        <aside>
          <H>Skills</H>
          <Chips list="skills" label="Skill" chipClass="border border-white/15 bg-white/5 text-white" />
          <H>Education</H>
          <Education titleClass="font-semibold text-white" />
        </aside>
      </div>
    </div>
  );
}

/* ================================================================== */
/* CREATIVE                                                           */
/* ================================================================== */

/** Canvas — giant initials watermark, color blocks. */
function Canvas() {
  const { accent, d } = useR();
  const initialsText = d.name
    .split(" ")
    .filter(Boolean)
    .map((part) => part[0])
    .join("")
    .slice(0, 2)
    .toUpperCase();
  const H = ({ children }: { children: string }) => (
    <p className="font-heading mt-[3.4cqw] inline-block rounded-[1cqw] px-[1.8cqw] py-[0.4cqw] text-[2.1cqw] font-extrabold uppercase tracking-[0.12em] text-slate-900" style={{ background: mix(accent, 25) }}>
      {children}
    </p>
  );
  return (
    <div className={page("overflow-hidden")}>
      <span className="font-heading pointer-events-none absolute -right-[6cqw] -top-[10cqw] text-[60cqw] font-black leading-none" style={{ color: mix(accent, 10) }}>
        {initialsText}
      </span>
      <span className="absolute left-0 top-0 h-[40cqw] w-[3cqw]" style={{ background: accent }} />
      <div className="relative px-[7cqw] pt-[8cqw]">
        <div className="flex items-center gap-[4cqw]">
          <Photo className="size-[20cqw] text-[5cqw]" style={{ boxShadow: `1.6cqw 1.6cqw 0 ${accent}` }} fallbackStyle={{ background: mix(accent, 20), color: accent }} />
          <div className="min-w-0">
            <Name className="text-[7.4cqw] font-black leading-[0.95] text-slate-900" />
            <Title className="mt-[1.6cqw] text-[2.5cqw] font-semibold" style={{ color: accent }} />
          </div>
        </div>
        <Contact inline className="mt-[3cqw] text-[1.85cqw]" iconStyle={{ color: accent }} />
      </div>
      <div className="relative grid grid-cols-[1fr_32%] gap-[5cqw] px-[7cqw]">
        <div className="min-w-0">
          <H>Hello</H>
          <Summary />
          <H>Experience</H>
          <Jobs accent={accent} dot={accent} />
        </div>
        <aside>
          <H>Skills</H>
          <Chips list="skills" label="Skill" chipClass="bg-slate-900 text-white" />
          <H>Education</H>
          <Education />
          <H>Languages</H>
          <TextList list="languages" label="Language" />
        </aside>
      </div>
    </div>
  );
}

/** Mosaic — bento grid of colorful tiles. */
function Mosaic() {
  const { accent } = useR();
  const t1 = mix(accent, 12);
  const t2 = mix(accent, 22, "#fde68a");
  const t3 = mix(accent, 18, "#bae6fd");
  return (
    <div className={page("grid grid-cols-6 content-start gap-[2cqw] bg-slate-50 p-[4.5cqw]")}>
      <div className="col-span-4 flex flex-col justify-end rounded-[3cqw] p-[4cqw] text-white" style={{ background: `linear-gradient(135deg, ${accent}, ${mix(accent, 60, "#0f172a")})` }}>
        <Name className="text-[6.4cqw] font-extrabold leading-[1]" />
        <Title className="mt-[1.4cqw] text-[2.4cqw] opacity-90" />
      </div>
      <div className="col-span-2 overflow-hidden rounded-[3cqw]" style={{ background: t2 }}>
        <Photo className="size-full !rounded-none text-[8cqw]" style={{ borderRadius: 0, aspectRatio: "1" }} fallbackStyle={{ color: accent }} />
      </div>
      <Tile title="About" className="col-span-6" style={{ background: "#fff" }} titleStyle={{ color: accent }}>
        <Summary className="mt-0" />
      </Tile>
      <Tile title="Experience" className="col-span-4 row-span-2" style={{ background: "#fff" }} titleStyle={{ color: accent }}>
        <Jobs accent={accent} dot={accent} gap="mt-[1.6cqw]" />
      </Tile>
      <Tile title="Contact" className="col-span-2" style={{ background: t1 }} titleStyle={{ color: accent }}>
        <Contact className="text-[1.75cqw]" iconStyle={{ color: accent }} />
      </Tile>
      <Tile title="Skills" className="col-span-2" style={{ background: t3 }} titleStyle={{ color: "#0f172a" }}>
        <TextList list="skills" label="Skill" separator=" · " />
      </Tile>
      <Tile title="Education" className="col-span-6" style={{ background: t2 }} titleStyle={{ color: "#0f172a" }}>
        <Education inline />
      </Tile>
    </div>
  );
}

/** Sunrise — warm gradient strip with wave shapes. */
function Sunrise() {
  const { accent } = useR();
  const warm = `linear-gradient(180deg, ${accent}, ${mix(accent, 45, "#f97316")}, ${mix(accent, 25, "#fde047")})`;
  const H = ({ children }: { children: string }) => (
    <p className="font-heading mt-[3.4cqw] text-[2.6cqw] font-bold text-slate-900">
      {children}
      <span className="ml-[1cqw] inline-block size-[1.2cqw] rounded-full" style={{ background: accent }} />
    </p>
  );
  return (
    <div className={page("flex")}>
      <aside className="relative flex w-[31%] flex-col items-center overflow-hidden px-[3cqw] py-[6cqw] text-white" style={{ background: warm }}>
        <svg className="absolute bottom-0 left-0 w-full" viewBox="0 0 100 60" preserveAspectRatio="none" aria-hidden="true">
          <path d="M0 20c20-10 40 10 60 0s30-10 40 0v40H0z" fill="#fff" fillOpacity=".15" />
          <path d="M0 35c25-10 45 8 65 0s25-8 35 0v25H0z" fill="#fff" fillOpacity=".15" />
        </svg>
        <span className="absolute -top-[8cqw] size-[24cqw] rounded-full bg-white/20" />
        <Photo className="relative size-[22cqw] border-[0.8cqw] border-white text-[5.5cqw]" fallbackStyle={{ background: "rgb(255 255 255 / 0.25)" }} />
        <div className="relative mt-[4cqw] w-full space-y-[3.4cqw]">
          <div>
            <p className="font-heading mb-[1cqw] text-[2.2cqw] font-bold uppercase tracking-[0.18em]">Contact</p>
            <Contact className="text-[1.8cqw]" />
          </div>
          <div>
            <p className="font-heading mb-[1cqw] text-[2.2cqw] font-bold uppercase tracking-[0.18em]">Languages</p>
            <TextList list="languages" label="Language" />
          </div>
        </div>
      </aside>
      <div className="min-w-0 flex-1 px-[5cqw] py-[6cqw]">
        <Name className="text-[7cqw] font-extrabold leading-[1] text-slate-900" />
        <Title className="mt-[1.4cqw] text-[2.6cqw] font-semibold" style={{ color: accent }} />
        <H>About me</H>
        <Summary />
        <H>Experience</H>
        <Jobs accent={accent} dot={accent} />
        <H>Skills</H>
        <Chips list="skills" label="Skill" chipStyle={{ background: mix(accent, 14), color: accent }} />
        <H>Education</H>
        <Education inline />
      </div>
    </div>
  );
}

/* ================================================================== */
/* MINIMALIST                                                         */
/* ================================================================== */

/** Paper — quiet, left-aligned, thin rules. */
function Paper() {
  const { accent } = useR();
  const H = ({ children }: { children: string }) => (
    <p className="mt-[3.6cqw] border-b border-slate-200 pb-[0.8cqw] text-[1.9cqw] font-semibold uppercase tracking-[0.3em] text-slate-900">{children}</p>
  );
  return (
    <div className={page("px-[8cqw] py-[8cqw]")} style={{ background: "#fdfcf9" }}>
      <div className="flex items-start justify-between gap-[4cqw]">
        <div className="min-w-0">
          <Name className="text-[6cqw] font-medium leading-[1] text-slate-900" />
          <Title className="mt-[1.6cqw] text-[2.3cqw]" style={{ color: accent }} />
        </div>
        <Photo className="size-[13cqw] text-[3.6cqw]" fallbackStyle={{ background: "#eee", color: accent }} />
      </div>
      <Contact inline className="mt-[3cqw] text-[1.85cqw] text-slate-500" />
      <H>Summary</H>
      <Summary />
      <H>Experience</H>
      <Jobs accent={accent} />
      <H>Education</H>
      <Education inline />
      <H>Skills</H>
      <TextList list="skills" label="Skill" separator=", " />
    </div>
  );
}

/** Swiss — bold grid, big type, solid accent block. */
function Swiss() {
  const { accent } = useR();
  const L = ({ children }: { children: string }) => <p className="font-heading text-[2.3cqw] font-black uppercase leading-tight text-slate-900">{children}</p>;
  return (
    <div className={page("px-[6cqw] py-[6cqw]")}>
      <div className="grid grid-cols-[1fr_26%] gap-[3cqw]">
        <div>
          <Name className="text-[9cqw] font-black uppercase leading-[0.88] tracking-tight text-slate-900" />
          <Title className="mt-[2cqw] text-[2.6cqw] font-bold" style={{ color: accent }} />
        </div>
        <div className="relative">
          <span className="absolute inset-0 translate-x-[1.6cqw] translate-y-[1.6cqw]" style={{ background: accent }} />
          <Photo className="relative aspect-square w-full text-[6cqw]" style={{ borderRadius: 0 }} fallbackStyle={{ background: "#eee", color: accent }} />
        </div>
      </div>
      <div className="mt-[4cqw] h-[1.4cqw]" style={{ background: accent }} />
      <div className="mt-[3cqw] grid grid-cols-[24%_1fr] gap-x-[4cqw] gap-y-[4cqw]">
        <L>Contact</L>
        <Contact className="text-[1.9cqw]" />
        <L>Profile</L>
        <Summary className="mt-0" />
        <L>Work</L>
        <div className="-mt-[2.2cqw]">
          <Jobs accent={accent} companyStyle={{ color: "#0f172a" }} />
        </div>
        <L>Skills</L>
        <TextList list="skills" label="Skill" separator=" / " />
        <L>Education</L>
        <div className="-mt-[1.4cqw]">
          <Education />
        </div>
      </div>
    </div>
  );
}

/** Line — one continuous accent line with section dots. */
function Line() {
  const { accent } = useR();
  const H = ({ children }: { children: string }) => (
    <div className="relative mt-[3.6cqw]">
      <span className="absolute -left-[5.1cqw] top-[0.5cqw] size-[2.4cqw] rounded-full border-[0.5cqw] bg-white" style={{ borderColor: accent }} />
      <p className="font-heading text-[2.3cqw] font-bold uppercase tracking-[0.18em] text-slate-900">{children}</p>
    </div>
  );
  return (
    <div className={page("px-[7cqw] py-[7cqw]")}>
      <header className="flex items-center gap-[4cqw]">
        <Photo className="size-[16cqw] text-[4.5cqw]" fallbackStyle={{ background: mix(accent, 15), color: accent }} />
        <div className="min-w-0">
          <Name className="text-[6cqw] font-semibold leading-[1] text-slate-900" />
          <Title className="mt-[1.2cqw] text-[2.4cqw]" style={{ color: accent }} />
          <Contact inline className="mt-[1.6cqw] text-[1.8cqw]" iconStyle={{ color: accent }} />
        </div>
      </header>
      <div className="relative ml-[4cqw] mt-[2cqw] border-l-[0.4cqw] pl-[4cqw]" style={{ borderColor: mix(accent, 35) }}>
        <H>Profile</H>
        <Summary />
        <H>Experience</H>
        <Jobs accent={accent} />
        <H>Education</H>
        <Education inline />
        <H>Skills</H>
        <TextList list="skills" label="Skill" />
      </div>
    </div>
  );
}

/* ================================================================== */
/* EXECUTIVE                                                          */
/* ================================================================== */

/** Regent — cream, centered crest photo, ornamental rules. */
function Regent() {
  const { accent } = useR();
  const H = ({ children }: { children: string }) => (
    <div className="mt-[3.6cqw] flex items-center gap-[2cqw]">
      <span className="h-px flex-1" style={{ background: accent }} />
      <p className="font-heading text-[2.6cqw] italic text-slate-900">{children}</p>
      <span className="h-px flex-1" style={{ background: accent }} />
    </div>
  );
  return (
    <div className={page("px-[7cqw] py-[6cqw] text-slate-700")} style={{ background: "#fbf7ef" }}>
      <div className="pointer-events-none absolute inset-[2cqw] border-[0.4cqw] border-double" style={{ borderColor: accent }} />
      <header className="relative flex flex-col items-center text-center">
        <Photo className="size-[18cqw] text-[5cqw]" style={{ boxShadow: `0 0 0 0.6cqw #fbf7ef, 0 0 0 1cqw ${accent}` }} fallbackStyle={{ background: mix(accent, 20), color: "#3b2f1a" }} />
        <span className="mt-[2cqw] text-[2.4cqw]" style={{ color: accent }}>
          ✦ ✦ ✦
        </span>
        <Name className="mt-[1cqw] text-[6.4cqw] font-semibold tracking-wide text-slate-900" />
        <Title className="mt-[1cqw] text-[2.2cqw] uppercase tracking-[0.32em]" style={{ color: mix(accent, 80, "#000") }} />
        <Contact inline className="mt-[2cqw] justify-center text-[1.85cqw]" iconStyle={{ color: accent }} />
      </header>
      <H>Profile</H>
      <Summary className="text-center" />
      <H>Leadership Experience</H>
      <Jobs accent={mix(accent, 80, "#000")} titleClass="font-heading font-bold text-slate-900" />
      <div className="grid grid-cols-2 gap-[5cqw]">
        <div>
          <H>Education</H>
          <Education />
        </div>
        <div>
          <H>Expertise</H>
          <TextList list="skills" label="Skill" separator=" · " />
        </div>
      </div>
    </div>
  );
}

/** Capital — charcoal sidebar with gold, huge serif name. */
function Capital() {
  const { accent } = useR();
  const H = ({ children }: { children: string }) => (
    <p className="font-heading mt-[3.6cqw] border-b pb-[0.8cqw] text-[2.6cqw] font-semibold text-slate-900" style={{ borderColor: accent }}>
      {children}
    </p>
  );
  const SH = ({ children }: { children: string }) => (
    <p className="font-heading mb-[1.2cqw] mt-[3.6cqw] text-[2.1cqw] uppercase tracking-[0.24em]" style={{ color: accent }}>
      {children}
    </p>
  );
  return (
    <div className={page("flex")}>
      <aside className="w-[30%] shrink-0 bg-[#1c1917] px-[3.6cqw] py-[6cqw] text-white/75">
        <Photo className="mx-auto size-[19cqw] text-[5cqw]" style={{ boxShadow: `0 0 0 0.6cqw ${accent}` }} fallbackStyle={{ background: "#292524", color: accent }} />
        <SH>Contact</SH>
        <Contact className="text-[1.8cqw]" iconStyle={{ color: accent }} />
        <SH>Expertise</SH>
        <div className="space-y-[1cqw]">
          <SkillListDiamond />
        </div>
        <SH>Languages</SH>
        <TextList list="languages" label="Language" />
      </aside>
      <div className="min-w-0 flex-1 px-[5.5cqw] py-[6cqw]">
        <Name className="text-[7.6cqw] font-semibold leading-[0.98] text-slate-900" />
        <Title className="mt-[1.8cqw] text-[2.3cqw] uppercase tracking-[0.3em]" style={{ color: mix(accent, 75, "#000") }} />
        <div className="mt-[2cqw] h-[0.5cqw] w-[16cqw]" style={{ background: accent }} />
        <H>Executive Summary</H>
        <Summary />
        <H>Professional Experience</H>
        <Jobs accent={mix(accent, 75, "#000")} titleClass="font-heading font-bold text-slate-900" />
        <H>Education</H>
        <Education inline />
      </div>
    </div>
  );
}

/** Summit — wide photo banner with name overlay. */
function Summit() {
  const { accent } = useR();
  const H = ({ children }: { children: string }) => (
    <p className="font-heading mt-[3.4cqw] text-[2.4cqw] font-bold uppercase tracking-[0.2em]" style={{ color: mix(accent, 75, "#0f172a") }}>
      {children}
    </p>
  );
  return (
    <div className={page()}>
      <div className="relative h-[27%] overflow-hidden" style={{ background: mix(accent, 70, "#0f172a") }}>
        <div className="absolute inset-y-0 right-0 w-[48%]">
          <Photo className="size-full text-[10cqw]" style={{ borderRadius: 0 }} fallbackStyle={{ background: mix(accent, 50, "#0f172a"), color: "#fff" }} />
        </div>
        <div className="absolute inset-0" style={{ background: `linear-gradient(90deg, ${mix(accent, 70, "#0f172a")} 50%, transparent 85%)` }} />
        <div className="relative flex h-full flex-col justify-center px-[6cqw] text-white">
          <Name className="max-w-[60%] text-[7cqw] font-bold leading-[1]" />
          <Title className="mt-[1.6cqw] text-[2.3cqw] uppercase tracking-[0.26em]" style={{ color: mix(accent, 30) }} />
        </div>
      </div>
      <div className="flex px-[6cqw] py-[2cqw]" style={{ background: mix(accent, 10) }}>
        <Contact inline className="text-[1.85cqw]" iconStyle={{ color: accent }} />
      </div>
      <div className="grid grid-cols-[1fr_32%] gap-[5cqw] px-[6cqw]">
        <div className="min-w-0">
          <H>Executive Profile</H>
          <Summary />
          <H>Experience</H>
          <Jobs accent={mix(accent, 75, "#0f172a")} />
        </div>
        <aside>
          <H>Core Skills</H>
          <SkillBars track={mix(accent, 15)} bar={accent} />
          <H>Education</H>
          <Education />
        </aside>
      </div>
    </div>
  );
}

/* ================================================================== */
/* CORPORATE                                                          */
/* ================================================================== */

/** Slate — gray header band, dated experience table. */
function Slate() {
  const { accent } = useR();
  return (
    <div className={page()}>
      <header className="flex items-center gap-[4cqw] bg-slate-800 px-[6cqw] py-[5cqw] text-white">
        <Photo className="size-[17cqw] text-[4.6cqw]" fallbackStyle={{ background: "#334155", color: "#fff" }} />
        <div className="min-w-0 flex-1">
          <Name className="text-[6cqw] font-bold leading-[1]" />
          <Title className="mt-[1.4cqw] text-[2.4cqw]" style={{ color: mix(accent, 55) }} />
        </div>
        <Contact className="shrink-0 text-[1.75cqw] text-white/80" iconStyle={{ color: mix(accent, 55) }} />
      </header>
      <div className="h-[1cqw]" style={{ background: accent }} />
      <div className="px-[6cqw]">
        <IconHeading glyph="i">Summary</IconHeading>
        <Summary />
        <IconHeading glyph="★">Experience</IconHeading>
        <DatedJobs accent={accent} />
        <div className="grid grid-cols-2 gap-[5cqw]">
          <div>
            <IconHeading glyph="✓">Skills</IconHeading>
            <Chips list="skills" label="Skill" chipClass="rounded-[0.8cqw]" chipStyle={{ background: mix(accent, 12), color: mix(accent, 85, "#000") }} />
          </div>
          <div>
            <IconHeading glyph="◆">Education</IconHeading>
            <Education />
          </div>
        </div>
      </div>
    </div>
  );
}

/** Metro — solid colored header with a contact bar. */
function Metro() {
  const { accent } = useR();
  const H = ({ children }: { children: string }) => (
    <p className="font-heading mt-[3.4cqw] text-[2.4cqw] font-bold uppercase tracking-[0.12em] text-slate-900">
      {children}
      <span className="mt-[0.8cqw] block h-[0.5cqw] w-[8cqw]" style={{ background: accent }} />
    </p>
  );
  return (
    <div className={page()}>
      <header className="flex items-center justify-between gap-[4cqw] px-[6cqw] py-[5cqw] text-white" style={{ background: accent }}>
        <div className="min-w-0">
          <Name className="text-[6.6cqw] font-extrabold uppercase leading-[0.95]" />
          <Title className="mt-[1.4cqw] text-[2.4cqw] opacity-90" />
        </div>
        <Photo className="size-[18cqw] border-[0.7cqw] border-white/70 text-[5cqw]" fallbackStyle={{ background: "rgb(255 255 255 / 0.2)" }} />
      </header>
      <div className="px-[6cqw] py-[1.8cqw] text-white" style={{ background: mix(accent, 70, "#000") }}>
        <Contact inline className="text-[1.85cqw]" />
      </div>
      <div className="grid grid-cols-[1fr_34%] gap-[5cqw] px-[6cqw]">
        <div className="min-w-0">
          <H>Profile</H>
          <Summary />
          <H>Experience</H>
          <Jobs accent={accent} />
        </div>
        <aside>
          <H>Skills</H>
          <SkillBars track="#e2e8f0" bar={accent} />
          <H>Education</H>
          <Education />
          <H>Certifications</H>
          <TextList list="certifications" label="Certification" />
        </aside>
      </div>
    </div>
  );
}

/** Axis — centered header, two equal columns split by a line. */
function Axis() {
  const { accent } = useR();
  const H = ({ children }: { children: string }) => (
    <p className="font-heading mt-[3.4cqw] rounded-full px-[2cqw] py-[0.6cqw] text-center text-[2.1cqw] font-bold uppercase tracking-[0.16em] text-white" style={{ background: accent }}>
      {children}
    </p>
  );
  return (
    <div className={page("px-[6cqw] py-[6cqw]")}>
      <header className="flex flex-col items-center text-center">
        <Photo className="size-[17cqw] text-[4.6cqw]" style={{ boxShadow: `0 0 0 0.8cqw ${mix(accent, 20)}` }} fallbackStyle={{ background: mix(accent, 15), color: accent }} />
        <Name className="mt-[2cqw] text-[6.2cqw] font-extrabold leading-none text-slate-900" />
        <Title className="mt-[1.2cqw] text-[2.4cqw] font-semibold" style={{ color: accent }} />
        <Contact inline className="mt-[1.8cqw] justify-center text-[1.85cqw]" iconStyle={{ color: accent }} />
      </header>
      <div className="mt-[1cqw] grid grid-cols-2 gap-[6cqw]">
        <div className="min-w-0">
          <H>Experience</H>
          <Jobs accent={accent} />
        </div>
        <div className="relative min-w-0">
          <span className="absolute -left-[3cqw] top-[3.4cqw] h-[90%] w-px bg-slate-200" />
          <H>Profile</H>
          <Summary />
          <H>Skills</H>
          <SkillDots />
          <H>Education</H>
          <Education />
        </div>
      </div>
    </div>
  );
}

/* ================================================================== */
/* PROFESSIONAL                                                       */
/* ================================================================== */

/** Ledger — serif, dates in the left margin. */
function Ledger() {
  const { accent } = useR();
  const H = ({ children }: { children: string }) => (
    <p className="font-heading mt-[3.6cqw] border-b-[0.3cqw] pb-[0.8cqw] text-[2.7cqw] font-semibold text-slate-900" style={{ borderColor: accent }}>
      {children}
    </p>
  );
  return (
    <div className={page("px-[7cqw] py-[6.5cqw] text-slate-700")}>
      <header className="flex items-end justify-between gap-[4cqw] border-b border-slate-300 pb-[3cqw]">
        <div className="flex items-center gap-[3.5cqw]">
          <Photo className="size-[15cqw] text-[4cqw]" fallbackStyle={{ background: mix(accent, 12), color: accent }} />
          <div>
            <Name className="text-[6cqw] font-semibold leading-[1] text-slate-900" />
            <Title className="mt-[1cqw] italic" style={{ color: accent }} />
          </div>
        </div>
        <Contact className="shrink-0 text-right text-[1.8cqw]" iconStyle={{ color: accent }} />
      </header>
      <H>Summary</H>
      <Summary />
      <H>Professional Experience</H>
      <DatedJobs accent={accent} dateWidth="20%" rule={false} />
      <H>Education</H>
      <Education inline />
      <H>Skills & Languages</H>
      <TextList list="skills" label="Skill" separator=" • " />
      <TextList list="languages" label="Language" separator=" • " />
    </div>
  );
}

/** Charter — traditional with circle-icon headings. */
function Charter() {
  const { accent } = useR();
  return (
    <div className={page("px-[6.5cqw] py-[6cqw]")}>
      <div className="absolute right-0 top-0 h-[18cqw] w-[18cqw]" style={{ background: `linear-gradient(225deg, ${accent} 50%, transparent 50%)` }} />
      <header className="relative flex items-center gap-[4cqw]">
        <Photo className="size-[18cqw] text-[5cqw]" fallbackStyle={{ background: mix(accent, 15), color: accent }} />
        <div className="min-w-0">
          <Name className="text-[6.4cqw] font-bold leading-[1] text-slate-900" />
          <Title className="mt-[1.2cqw] text-[2.5cqw] font-semibold" style={{ color: accent }} />
          <Contact inline className="mt-[1.6cqw] text-[1.8cqw]" iconStyle={{ color: accent }} />
        </div>
      </header>
      <IconHeading glyph="✎">Profile</IconHeading>
      <Summary />
      <IconHeading glyph="★">Experience</IconHeading>
      <Jobs accent={accent} dot={accent} />
      <div className="grid grid-cols-2 gap-[5cqw]">
        <div>
          <IconHeading glyph="✓">Skills</IconHeading>
          <SkillBars track={mix(accent, 15)} bar={accent} />
        </div>
        <div>
          <IconHeading glyph="◆">Education</IconHeading>
          <Education />
        </div>
      </div>
    </div>
  );
}

/* ================================================================== */
/* STUDENT                                                            */
/* ================================================================== */

/** Scholar — academic: education first, light and tidy. */
function Scholar() {
  const { accent } = useR();
  const H = ({ children }: { children: string }) => (
    <p className="font-heading mt-[3.2cqw] flex items-center gap-[1.4cqw] text-[2.4cqw] font-bold text-slate-900">
      <span className="flex size-[3.4cqw] items-center justify-center rounded-[0.9cqw] text-[1.7cqw] text-white" style={{ background: accent }}>
        ▸
      </span>
      {children}
    </p>
  );
  return (
    <div className={page("px-[6cqw] py-[6cqw]")} style={{ background: mix(accent, 5) }}>
      <header className="flex items-center gap-[4cqw] rounded-[3cqw] bg-white p-[3.4cqw] shadow-[0_1cqw_3cqw_-1cqw_rgba(0,0,0,0.12)]">
        <Photo className="size-[17cqw] text-[4.6cqw]" style={{ boxShadow: `0 0 0 0.7cqw ${mix(accent, 25)}` }} fallbackStyle={{ background: mix(accent, 15), color: accent }} />
        <div className="min-w-0">
          <Name className="text-[5.8cqw] font-extrabold leading-[1] text-slate-900" />
          <Title className="mt-[1.2cqw] text-[2.4cqw] font-medium" style={{ color: accent }} />
          <Contact inline className="mt-[1.4cqw] text-[1.75cqw]" iconStyle={{ color: accent }} />
        </div>
      </header>
      <H>Education</H>
      <Education inline titleClass="font-bold text-slate-900" />
      <H>Objective</H>
      <Summary />
      <H>Projects</H>
      <Projects />
      <H>Experience</H>
      <Jobs accent={accent} dot={accent} />
      <div className="grid grid-cols-2 gap-[4cqw]">
        <div>
          <H>Skills</H>
          <Chips list="skills" label="Skill" chipClass="bg-white" chipStyle={{ color: accent, boxShadow: `inset 0 0 0 0.25cqw ${mix(accent, 40)}` }} />
        </div>
        <div>
          <H>Achievements</H>
          <TextList list="certifications" label="Achievement" />
        </div>
      </div>
    </div>
  );
}

/** Spark — playful, tilted sticker labels, bright blobs. */
function Spark() {
  const { accent } = useR();
  const colors = [accent, mix(accent, 50, "#f59e0b"), mix(accent, 50, "#10b981"), mix(accent, 50, "#3b82f6")];
  const H = ({ children, i }: { children: string; i: number }) => (
    <p
      className="font-heading mt-[3.6cqw] inline-block rounded-[1.2cqw] px-[2.2cqw] py-[0.6cqw] text-[2.2cqw] font-extrabold uppercase text-white shadow-md"
      style={{ background: mix(colors[i % 4], 80, "#111827"), transform: `rotate(${i % 2 ? 2 : -2}deg)` }}
    >
      {children}
    </p>
  );
  return (
    <div className={page("overflow-hidden px-[6cqw] py-[6cqw]")} style={{ background: "#fffdf6" }}>
      <span className="absolute -right-[8cqw] -top-[8cqw] size-[30cqw] rounded-full" style={{ background: mix(colors[1], 30) }} />
      <span className="absolute -bottom-[10cqw] -left-[8cqw] size-[34cqw] rounded-full" style={{ background: mix(colors[2], 25) }} />
      <span className="absolute right-[14cqw] top-[30%] size-[5cqw] rotate-45 rounded-[1cqw]" style={{ background: mix(colors[3], 40) }} />
      <header className="relative flex items-center gap-[4cqw]">
        <Photo className="size-[20cqw] border-[0.8cqw] text-[5.5cqw]" style={{ borderColor: colors[0] }} fallbackStyle={{ background: mix(accent, 15), color: accent }} />
        <div className="min-w-0">
          <Name className="text-[6.6cqw] font-black leading-[0.95] text-slate-900" />
          <Title className="mt-[1.4cqw] text-[2.5cqw] font-bold" style={{ color: colors[0] }} />
          <Contact inline className="mt-[1.6cqw] text-[1.8cqw]" iconStyle={{ color: colors[0] }} />
        </div>
      </header>
      <div className="relative grid grid-cols-[1fr_36%] gap-[5cqw]">
        <div className="min-w-0">
          <H i={0}>About me</H>
          <Summary />
          <H i={1}>Experience</H>
          <Jobs accent={colors[0]} dot={colors[1]} />
          <H i={3}>Projects</H>
          <Projects />
        </div>
        <aside>
          <H i={2}>Skills</H>
          <Chips list="skills" label="Skill" chipClass="text-white" chipStyle={{ background: colors[3] }} />
          <H i={0}>Education</H>
          <Education />
          <H i={1}>Languages</H>
          <TextList list="languages" label="Language" />
        </aside>
      </div>
    </div>
  );
}

/* ================================================================== */
/* ATS                                                                */
/* ================================================================== */

/** Standard — centered, classic ATS format, no graphics. */
function Standard() {
  const { accent, d } = useR();
  const H = ({ children }: { children: string }) => (
    <p className="mt-[3.2cqw] text-center text-[2.3cqw] font-bold uppercase tracking-[0.18em]" style={{ color: accent }}>
      {children}
    </p>
  );
  return (
    <div className={page("px-[8cqw] py-[6.5cqw] text-black")}>
      <Name className="text-center text-[5.4cqw] font-bold uppercase tracking-wide" />
      <Title className="text-center text-[2.4cqw]" />
      <p className="mt-[0.8cqw] text-center text-[2cqw]">
        <E p="location">{d.location}</E> • <E p="phone">{d.phone}</E> • <E p="email">{d.email}</E>
      </p>
      <div className="mt-[2.4cqw] h-px bg-black" />
      <H>Summary</H>
      <Summary />
      <H>Skills</H>
      <TextList list="skills" label="Skill" separator=" | " />
      <H>Experience</H>
      <Jobs accent="#000" titleClass="font-bold" companyStyle={{ color: "#000", fontStyle: "italic" }} />
      <H>Education</H>
      <Education inline />
      <H>Certifications</H>
      <TextList list="certifications" label="Certification" separator=" | " />
    </div>
  );
}

export const extraLayouts = {
  zenith: Zenith,
  pulse: Pulse,
  galaxy: Galaxy,
  canvas: Canvas,
  mosaic: Mosaic,
  sunrise: Sunrise,
  paper: Paper,
  swiss: Swiss,
  line: Line,
  regent: Regent,
  capital: Capital,
  summit: Summit,
  slate: Slate,
  metro: Metro,
  axis: Axis,
  ledger: Ledger,
  charter: Charter,
  scholar: Scholar,
  spark: Spark,
  standard: Standard,
} satisfies Record<string, () => ReactNode>;
