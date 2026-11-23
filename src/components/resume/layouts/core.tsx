"use client";

import type { ReactNode } from "react";
import { Chips, Contact, E, Education, Jobs, Name, Photo, Projects, SkillBars, SkillDots, SkillListDiamond, Summary, TextList, Title, mix, useR } from "@/components/resume/blocks";

/* The original 12 layouts. */

/* ================================================================== */
/* 1. Aurora — Modern: gradient sidebar                               */
/* ================================================================== */

function Modern() {
  const { accent, d } = useR();
  const side = `linear-gradient(170deg, ${accent}, ${mix(accent, 70, "#0b0a1f")})`;
  const H = ({ children }: { children: string }) => (
    <p className="font-heading mb-[1.2cqw] border-b border-white/25 pb-[0.8cqw] text-[1.95cqw] font-bold uppercase tracking-[0.2em]">
      {children}
    </p>
  );
  const MH = ({ children }: { children: string }) => (
    <div className="mt-[3.6cqw] flex items-center gap-[1.6cqw]">
      <span className="size-[1.8cqw] rotate-45 rounded-[0.4cqw]" style={{ background: accent }} />
      <p className="font-heading text-[2.3cqw] font-bold uppercase tracking-[0.18em] text-slate-900">{children}</p>
    </div>
  );

  return (
    <div className="absolute inset-0 flex text-[length:calc(2.15cqw*var(--ts,1))] leading-[1.42] text-slate-600">
      <aside className="relative flex w-[35%] flex-col gap-[3.6cqw] overflow-hidden px-[3.4cqw] py-[5cqw] text-white" style={{ background: side }}>
        <span className="absolute -bottom-[10cqw] -left-[10cqw] size-[30cqw] rounded-full bg-white/10" />
        <span className="absolute -right-[8cqw] top-[40%] size-[16cqw] rounded-full bg-white/10" />
        <div className="relative mx-auto rounded-full bg-white/25 p-[0.8cqw]">
          <Photo className="size-[19cqw] border-[0.7cqw] border-white text-[5cqw]" fallbackStyle={{ background: "rgb(255 255 255 / 0.2)" }} />
        </div>
        <div className="relative">
          <H>Contact</H>
          <Contact />
        </div>
        <div className="relative">
          <H>Skills</H>
          <SkillBars track="rgb(255 255 255 / 0.25)" bar="#fff" />
        </div>
        <div className="relative">
          <H>Languages</H>
          <Chips list="languages" label="Language" chipClass="bg-white/15 text-white" />
        </div>
      </aside>

      <div className="min-w-0 flex-1 px-[4.5cqw] py-[6cqw]">
        <Name className="text-[6.6cqw] font-extrabold leading-[1.02] text-slate-900" />
        <Title className="mt-[1.4cqw] text-[2.5cqw] font-semibold uppercase tracking-[0.2em]" style={{ color: accent }} />
        <div className="mt-[2cqw] h-[0.7cqw] w-[14cqw] rounded-full" style={{ background: `linear-gradient(90deg, ${accent}, ${mix(accent, 40)})` }} />

        <MH>Profile</MH>
        <Summary />

        <MH>Experience</MH>
        <div className="ml-[0.8cqw] border-l-[0.4cqw] pl-[3cqw]" style={{ borderColor: mix(accent, 25) }}>
          <Jobs accent={accent} dot={accent} />
        </div>

        <MH>Education</MH>
        <Education />

        {d.certifications.length ? <MH>Certifications</MH> : null}
        <TextList list="certifications" label="Certification" />
      </div>
    </div>
  );
}

/* ================================================================== */
/* 2. Noir — dark with neon accent                                    */
/* ================================================================== */

function Noir() {
  const { accent } = useR();
  const H = ({ children, n }: { children: string; n: string }) => (
    <p className="font-heading mt-[3.6cqw] flex items-baseline gap-[1.6cqw] text-[2.4cqw] font-bold uppercase tracking-[0.16em] text-white">
      <span className="text-[1.8cqw]" style={{ color: accent }}>
        {n}
      </span>
      {children}
    </p>
  );
  return (
    <div className="absolute inset-0 overflow-hidden bg-[#0b0b12] px-[6cqw] py-[6cqw] text-[length:calc(2.1cqw*var(--ts,1))] leading-[1.45] text-white/70">
      <div className="absolute -right-[20cqw] -top-[20cqw] size-[60cqw] rounded-full opacity-25 blur-[8cqw]" style={{ background: accent }} />
      <div className="absolute bottom-0 left-0 h-[1cqw] w-full" style={{ background: accent }} />
      <div
        className="absolute inset-0 opacity-[0.07]"
        style={{ backgroundImage: "radial-gradient(#fff 0.25cqw, transparent 0.3cqw)", backgroundSize: "4cqw 4cqw" }}
      />

      <header className="relative flex items-end gap-[5cqw]">
        <div className="relative shrink-0">
          <span className="absolute left-[1.6cqw] top-[1.6cqw] size-full" style={{ border: `0.5cqw solid ${accent}`, borderRadius: "4%" }} />
          <Photo className="relative size-[23cqw] text-[6cqw]" fallbackStyle={{ background: "#1f1f2e", color: accent }} />
        </div>
        <div className="min-w-0 pb-[1cqw]">
          <Title className="text-[2.2cqw] font-semibold uppercase tracking-[0.3em]" style={{ color: accent }} />
          <Name className="mt-[1.4cqw] text-[7.6cqw] font-bold uppercase leading-[0.92] tracking-tight text-white" />
        </div>
      </header>

      <Contact inline className="relative mt-[4cqw] border-y border-white/15 py-[1.8cqw] text-[1.9cqw]" iconStyle={{ color: accent }} />

      <div className="relative grid grid-cols-[1fr_32%] gap-[5cqw]">
        <div className="min-w-0">
          <H n="01">About</H>
          <Summary />
          <H n="02">Experience</H>
          <Jobs accent={accent} titleClass="font-bold text-white" dot={accent} />
        </div>
        <aside>
          <H n="03">Skills</H>
          <Chips list="skills" label="Skill" chipClass="border" chipStyle={{ borderColor: accent, color: accent }} />
          <H n="04">Education</H>
          <Education titleClass="font-semibold text-white" />
          <H n="05">Languages</H>
          <TextList list="languages" label="Language" />
        </aside>
      </div>
    </div>
  );
}

/* ================================================================== */
/* 3. Prism — gradient header                                         */
/* ================================================================== */

function Creative() {
  const { accent } = useR();
  const gradient = `linear-gradient(125deg, ${accent}, ${mix(accent, 50, "#f472b6")} 60%, ${mix(accent, 30, "#fbbf24")})`;
  const H = ({ children }: { children: string }) => (
    <p className="font-heading mt-[3.4cqw] text-[2.4cqw] font-extrabold uppercase tracking-[0.14em]" style={{ color: accent }}>
      {children}
    </p>
  );
  return (
    <div className="absolute inset-0 text-[length:calc(2.1cqw*var(--ts,1))] leading-[1.42] text-slate-600">
      <div className="relative h-[30%] overflow-hidden px-[6cqw] pt-[7cqw] text-white" style={{ background: gradient }}>
        <span className="absolute -right-[10cqw] -top-[12cqw] size-[40cqw] rounded-full bg-white/15" />
        <span className="absolute right-[24cqw] top-[22cqw] size-[12cqw] rounded-full bg-white/20" />
        <span className="absolute -left-[6cqw] bottom-[-6cqw] size-[18cqw] rotate-12 rounded-[4cqw] bg-white/10" />
        <svg className="absolute bottom-0 left-0 w-full" viewBox="0 0 100 10" preserveAspectRatio="none" aria-hidden="true">
          <path d="M0 10V6c20-6 40 4 60 0s30-6 40-2v6z" fill="#fff" />
        </svg>
        <Name className="relative max-w-[60%] text-[7.6cqw] font-black leading-[0.95]" />
        <Title className="relative mt-[2cqw] text-[2.6cqw] font-semibold tracking-wide opacity-95" />
      </div>
      <div className="absolute right-[6cqw] rounded-[24%] bg-white p-[1cqw] shadow-lg" style={{ top: "calc(30% - 16cqw)" }}>
        <Photo className="size-[22cqw] text-[6cqw]" fallbackStyle={{ background: mix(accent, 15), color: accent }} />
      </div>

      <div className="grid grid-cols-[1fr_31%] gap-[4.5cqw] px-[6cqw] pt-[2cqw]">
        <div className="min-w-0">
          <H>About me</H>
          <Summary />
          <H>Experience</H>
          <div className="mt-[1cqw] border-l-[0.5cqw] pl-[3cqw]" style={{ borderColor: mix(accent, 35) }}>
            <Jobs accent={accent} dot={accent} />
          </div>
        </div>
        <aside className="pt-[9cqw]">
          <H>Skills</H>
          <Chips list="skills" label="Skill" chipStyle={{ background: mix(accent, 14), color: accent }} />
          <H>Contact</H>
          <Contact className="mt-[1.2cqw] text-[1.85cqw]" iconStyle={{ color: accent }} />
          <H>Education</H>
          <Education />
        </aside>
      </div>
    </div>
  );
}

/* ================================================================== */
/* 4. Bloom — pastel organic shapes                                   */
/* ================================================================== */

function Bloom() {
  const { accent } = useR();
  const H = ({ children }: { children: string }) => (
    <p className="font-heading mt-[3.4cqw] text-[3.2cqw] leading-none" style={{ color: accent }}>
      {children}
    </p>
  );
  return (
    <div className="absolute inset-0 overflow-hidden px-[6cqw] py-[6cqw] text-[length:calc(2.1cqw*var(--ts,1))] leading-[1.45] text-slate-600" style={{ background: mix(accent, 6) }}>
      <span className="absolute -left-[14cqw] -top-[16cqw] size-[52cqw]" style={{ background: mix(accent, 22), borderRadius: "42% 58% 63% 37% / 41% 44% 56% 59%" }} />
      <span className="absolute -bottom-[14cqw] -right-[12cqw] size-[46cqw]" style={{ background: mix(accent, 16), borderRadius: "58% 42% 38% 62% / 52% 61% 39% 48%" }} />
      <span className="absolute right-[10cqw] top-[8cqw] size-[6cqw] rounded-full" style={{ background: mix(accent, 35) }} />

      <header className="relative flex items-center gap-[5cqw]">
        <div className="shrink-0 rounded-full p-[1cqw]" style={{ background: `conic-gradient(${accent}, ${mix(accent, 30)}, ${accent})` }}>
          <Photo className="size-[24cqw] border-[0.8cqw] border-white text-[6cqw]" fallbackStyle={{ background: mix(accent, 15), color: accent }} />
        </div>
        <div className="min-w-0">
          <Name className="text-[7.2cqw] leading-[1] text-slate-900" />
          <Title className="mt-[1.6cqw] text-[2.5cqw] italic" style={{ color: accent }} />
        </div>
      </header>

      <div className="relative mt-[4.5cqw] grid grid-cols-[34%_1fr] gap-[5cqw]">
        <aside className="rounded-[4cqw] bg-white/75 p-[3.4cqw] shadow-[0_2cqw_5cqw_-2cqw_rgba(0,0,0,0.12)]">
          <p className="font-heading text-[2.8cqw]" style={{ color: accent }}>
            Contact
          </p>
          <Contact className="mt-[1.2cqw] text-[1.85cqw]" iconStyle={{ color: accent }} />
          <H>Skills</H>
          <SkillDots />
          <H>Languages</H>
          <TextList list="languages" label="Language" />
        </aside>
        <div className="min-w-0">
          <p className="font-heading text-[3.2cqw] leading-none" style={{ color: accent }}>
            Hello!
          </p>
          <Summary />
          <H>Experience</H>
          <Jobs accent={accent} dot={accent} />
          <H>Education</H>
          <Education />
        </div>
      </div>
    </div>
  );
}


/* ================================================================== */
/* 5. Mono — minimalist                                               */
/* ================================================================== */

function Minimalist() {
  const { accent } = useR();
  const Label = ({ children }: { children: string }) => (
    <p className="pt-[0.4cqw] text-[1.75cqw] font-semibold uppercase tracking-[0.24em] text-slate-500">{children}</p>
  );
  return (
    <div className="absolute inset-0 px-[7.5cqw] py-[7cqw] text-[length:calc(2.1cqw*var(--ts,1))] leading-[1.5] text-slate-600">
      <header className="flex flex-col items-center text-center">
        <Photo className="mb-[3cqw] size-[16cqw] text-[4.5cqw] grayscale-[35%]" fallbackStyle={{ background: "#f1f5f9", color: accent }} />
        <Name className="text-[5.6cqw] font-light uppercase tracking-[0.28em] text-slate-900" />
        <Title className="mt-[1.6cqw] text-[2.1cqw] uppercase tracking-[0.36em]" style={{ color: accent }} />
        <div className="mt-[3cqw] h-px w-[14cqw]" style={{ background: accent }} />
        <Contact inline className="mt-[2.6cqw] justify-center text-[1.85cqw] text-slate-500" />
      </header>

      <div className="mt-[5cqw] grid grid-cols-[23%_1fr] gap-x-[4cqw] gap-y-[4.4cqw]">
        <Label>Profile</Label>
        <Summary className="mt-0" />
        <Label>Experience</Label>
        <div className="-mt-[2.2cqw]">
          <Jobs accent={accent} />
        </div>
        <Label>Education</Label>
        <div className="-mt-[1.4cqw]">
          <Education inline />
        </div>
        <Label>Skills</Label>
        <TextList list="skills" label="Skill" />
        <Label>Languages</Label>
        <TextList list="languages" label="Language" />
      </div>
    </div>
  );
}

/* ================================================================== */
/* 6. Atelier — editorial magazine                                    */
/* ================================================================== */

function Atelier() {
  const { accent } = useR();
  const H = ({ n, children }: { n: string; children: string }) => (
    <div className="mt-[3.6cqw] flex items-end gap-[2cqw] border-b border-slate-900 pb-[1cqw]">
      <span className="font-heading text-[4.6cqw] italic leading-none" style={{ color: accent }}>
        {n}
      </span>
      <p className="text-[1.9cqw] font-bold uppercase tracking-[0.3em] text-slate-900">{children}</p>
    </div>
  );
  return (
    <div className="absolute inset-0 text-[length:calc(2.05cqw*var(--ts,1))] leading-[1.48] text-slate-600" style={{ background: "#fbf8f3" }}>
      <header className="grid h-[33%] grid-cols-[42%_1fr]">
        <div className="relative overflow-hidden" style={{ background: mix(accent, 20) }}>
          <Photo className="!absolute inset-0 size-full text-[9cqw]" style={{ borderRadius: 0 }} fallbackStyle={{ background: mix(accent, 20), color: accent }} />
        </div>
        <div className="flex flex-col justify-end px-[5cqw] pb-[4cqw]">
          <p className="text-[1.7cqw] font-bold uppercase tracking-[0.4em]" style={{ color: accent }}>
            Curriculum Vitae
          </p>
          <Name className="mt-[2cqw] text-[8cqw] italic leading-[0.95] text-slate-900" />
          <Title className="mt-[2cqw] text-[2.2cqw] font-semibold uppercase tracking-[0.2em] text-slate-900" />
          <Contact className="mt-[2.6cqw] text-[1.8cqw]" iconStyle={{ color: accent }} />
        </div>
      </header>

      <div className="grid grid-cols-[1fr_34%] gap-[5cqw] px-[6cqw] pt-[1cqw]">
        <div className="min-w-0">
          <H n="01">Profile</H>
          <Summary className="font-heading text-[2.4cqw] italic leading-[1.45] text-slate-800" />
          <H n="02">Experience</H>
          <Jobs accent={accent} />
        </div>
        <aside>
          <H n="03">Skills</H>
          <TextList list="skills" separator=" / " label="Skill" />
          <H n="04">Education</H>
          <Education />
          <H n="05">Projects</H>
          <Projects />
        </aside>
      </div>
    </div>
  );
}

/* ================================================================== */
/* 7. Sovereign — executive navy and gold                             */
/* ================================================================== */

function Executive() {
  const { accent } = useR();
  const H = ({ children }: { children: string }) => (
    <p className="font-heading mt-[3.6cqw] flex items-center gap-[1.6cqw] text-[2.9cqw] font-semibold text-slate-900">
      <span className="h-[0.4cqw] w-[4cqw]" style={{ background: accent }} />
      {children}
    </p>
  );
  return (
    <div className="absolute inset-0 flex flex-col text-[length:calc(2.1cqw*var(--ts,1))] leading-[1.45] text-slate-600">
      <header className="relative flex items-center gap-[5cqw] overflow-hidden bg-[#0f172a] px-[6cqw] py-[5.5cqw] text-white">
        <span className="absolute -right-[12cqw] top-0 h-full w-[40cqw] skew-x-[-20deg] bg-white/5" />
        <span className="absolute -right-[2cqw] top-0 h-full w-[10cqw] skew-x-[-20deg]" style={{ background: accent, opacity: 0.25 }} />
        <div className="relative shrink-0 rounded-full p-[0.7cqw]" style={{ background: `linear-gradient(135deg, ${accent}, ${mix(accent, 40, "#0f172a")})` }}>
          <Photo className="size-[20cqw] border-[0.6cqw] border-[#0f172a] text-[5.5cqw]" fallbackStyle={{ background: "#1e293b", color: accent }} />
        </div>
        <div className="relative min-w-0">
          <Name className="text-[6.6cqw] font-semibold leading-[1.02] tracking-wide" />
          <Title className="mt-[1.6cqw] text-[2.2cqw] uppercase tracking-[0.3em]" style={{ color: accent }} />
          <Contact inline className="mt-[2.4cqw] text-[1.8cqw] text-white/75" iconStyle={{ color: accent }} />
        </div>
      </header>
      <div className="h-[0.9cqw] shrink-0" style={{ background: `linear-gradient(90deg, ${accent}, ${mix(accent, 40)}, ${accent})` }} />

      <div className="grid flex-1 grid-cols-[1fr_33%]">
        <div className="min-w-0 px-[6cqw] py-[1.5cqw]">
          <H>Executive Profile</H>
          <Summary />
          <H>Career Experience</H>
          <Jobs accent={accent} titleClass="font-heading font-bold text-slate-900" companyStyle={{ color: mix(accent, 70, "#0f172a") }} />
        </div>
        <aside className="bg-slate-100 px-[4cqw] py-[1.5cqw]">
          <H>Expertise</H>
          <div className="mt-[1.4cqw] space-y-[1cqw]">
            <SkillListDiamond />
          </div>
          <H>Education</H>
          <Education />
          <H>Languages</H>
          <TextList list="languages" label="Language" />
        </aside>
      </div>
    </div>
  );
}


/* ================================================================== */
/* 8. Meridian — corporate                                            */
/* ================================================================== */

function Corporate() {
  const { accent } = useR();
  const H = ({ children }: { children: string }) => (
    <p className="font-heading mt-[3.6cqw] border-l-[0.8cqw] pl-[2cqw] text-[2.3cqw] font-bold uppercase tracking-[0.14em] text-slate-900" style={{ borderColor: accent }}>
      {children}
    </p>
  );
  const Card = CorpCard;
  return (
    <div className="absolute inset-0 text-[length:calc(2.1cqw*var(--ts,1))] leading-[1.42] text-slate-600">
      <div className="h-[2.4cqw]" style={{ background: `linear-gradient(90deg, ${accent}, ${mix(accent, 55)})` }} />
      <header className="flex items-center gap-[4cqw] px-[6cqw] pt-[4.5cqw]">
        <Photo className="size-[17cqw] text-[4.8cqw] shadow-md" fallbackStyle={{ background: mix(accent, 15), color: accent }} />
        <div className="min-w-0 flex-1">
          <Name className="text-[6cqw] font-extrabold leading-none text-slate-900" />
          <Title className="mt-[1.6cqw] text-[2.6cqw] font-semibold" style={{ color: accent }} />
        </div>
        <Contact className="shrink-0 text-[1.8cqw]" iconStyle={{ color: accent }} />
      </header>

      <div className="mx-[6cqw] mt-[4cqw] rounded-[2cqw] px-[3cqw] py-[2.4cqw] text-slate-700" style={{ background: mix(accent, 8) }}>
        <Summary className="mt-0" />
      </div>

      <div className="grid grid-cols-[1fr_34%] gap-[4cqw] px-[6cqw]">
        <div className="min-w-0">
          <H>Experience</H>
          <Jobs accent={accent} />
        </div>
        <aside className="mt-[3.6cqw] space-y-[3cqw]">
          <Card title="Skills">
            <SkillBars track={mix(accent, 18)} bar={accent} />
          </Card>
          <Card title="Education">
            <Education />
          </Card>
          <Card title="Certifications">
            <TextList list="certifications" separator=" · " label="Certification" />
          </Card>
        </aside>
      </div>
    </div>
  );
}

function CorpCard({ title, children }: { title: string; children: ReactNode }) {
  const { accent } = useR();
  return (
    <div className="rounded-[2cqw] p-[2.8cqw]" style={{ background: mix(accent, 8) }}>
      <p className="font-heading font-bold uppercase tracking-[0.14em] text-slate-900">{title}</p>
      {children}
    </div>
  );
}

/* ================================================================== */
/* 9. Vertex — angled header, geometric                               */
/* ================================================================== */

function Vertex() {
  const { accent } = useR();
  const H = ({ children }: { children: string }) => (
    <p className="font-heading mt-[3.4cqw] inline-block -skew-x-12 px-[2cqw] py-[0.5cqw] text-[2.1cqw] font-extrabold uppercase tracking-[0.12em] text-white" style={{ background: accent }}>
      <span className="inline-block skew-x-12">{children}</span>
    </p>
  );
  return (
    <div className="absolute inset-0 text-[length:calc(2.1cqw*var(--ts,1))] leading-[1.42] text-slate-600">
      <div
        className="relative h-[27%] overflow-hidden px-[6cqw] pt-[6cqw] text-white"
        style={{ background: `linear-gradient(120deg, ${mix(accent, 80, "#0b1120")}, ${accent})`, clipPath: "polygon(0 0, 100% 0, 100% 72%, 0 100%)" }}
      >
        <svg className="absolute right-0 top-0 h-full w-[50%] opacity-20" viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true">
          <polygon points="40,0 100,0 100,60" fill="#fff" />
          <polygon points="70,0 100,0 100,30" fill="#fff" />
          <polygon points="10,0 40,0 100,90 100,100" fill="#fff" opacity=".5" />
        </svg>
        <Name className="relative max-w-[62%] text-[7cqw] font-black uppercase leading-[0.95]" />
        <Title className="relative mt-[1.6cqw] text-[2.4cqw] font-semibold tracking-[0.18em] uppercase opacity-90" />
      </div>
      <div className="absolute right-[7cqw] top-[7cqw] rounded-full bg-white p-[0.9cqw] shadow-xl">
        <Photo className="size-[22cqw] text-[6cqw]" fallbackStyle={{ background: mix(accent, 15), color: accent }} />
      </div>

      <div className="grid grid-cols-[1fr_33%] gap-[5cqw] px-[6cqw] pt-[1cqw]">
        <div className="min-w-0">
          <H>Profile</H>
          <Summary />
          <H>Experience</H>
          <Jobs accent={accent} dot={accent} />
        </div>
        <aside className="pt-[5cqw]">
          <H>Contact</H>
          <Contact className="mt-[1.4cqw] text-[1.85cqw]" iconStyle={{ color: accent }} />
          <H>Skills</H>
          <SkillBars track={mix(accent, 15)} bar={`linear-gradient(90deg, ${accent}, ${mix(accent, 50)})`} />
          <H>Education</H>
          <Education />
        </aside>
      </div>
    </div>
  );
}

/* ================================================================== */
/* 10. Heritage — classic serif                                       */
/* ================================================================== */

function Professional() {
  const { accent } = useR();
  const H = ({ children }: { children: string }) => (
    <div className="mt-[3.4cqw] flex items-center gap-[2cqw]">
      <p className="font-heading text-[2.5cqw] font-bold uppercase tracking-[0.18em]" style={{ color: accent }}>
        {children}
      </p>
      <span className="h-px flex-1" style={{ background: mix(accent, 40) }} />
    </div>
  );
  return (
    <div className="absolute inset-0 px-[7cqw] py-[6cqw] text-[length:calc(2.2cqw*var(--ts,1))] leading-[1.48] text-slate-700">
      <div className="pointer-events-none absolute inset-[2.5cqw] border" style={{ borderColor: mix(accent, 30) }} />
      <header className="relative flex flex-col items-center border-b-[0.6cqw] border-double pb-[3cqw] text-center" style={{ borderColor: accent }}>
        <Photo className="mb-[2cqw] size-[15cqw] text-[4.2cqw]" style={{ boxShadow: `0 0 0 0.6cqw white, 0 0 0 0.9cqw ${accent}` }} fallbackStyle={{ background: mix(accent, 12), color: accent }} />
        <Name className="text-[6cqw] font-semibold tracking-wide text-slate-900" />
        <Title className="mt-[0.8cqw] italic" style={{ color: accent }} />
        <Contact inline className="mt-[1.8cqw] justify-center text-[1.85cqw] text-slate-500" />
      </header>
      <H>Professional Summary</H>
      <Summary />
      <H>Experience</H>
      <Jobs accent={accent} titleClass="font-heading font-bold text-slate-900" />
      <H>Education</H>
      <Education inline />
      <H>Skills</H>
      <TextList list="skills" separator=" • " label="Skill" />
    </div>
  );
}

/* ================================================================== */
/* 11. Clarity — ATS                                                  */
/* ================================================================== */

function Ats() {
  const { accent, d } = useR();
  const H = ({ children }: { children: string }) => (
    <p className="mt-[3.4cqw] border-b pb-[0.6cqw] text-[2.2cqw] font-bold uppercase tracking-wide" style={{ color: accent, borderColor: accent }}>
      {children}
    </p>
  );
  return (
    <div className="absolute inset-0 px-[7cqw] py-[6cqw] text-[length:calc(2.15cqw*var(--ts,1))] leading-[1.48] text-black">
      <Name className="text-[5.2cqw] font-bold leading-tight" />
      <Title className="text-[2.4cqw] font-medium" />
      <p className="mt-[0.6cqw] text-[2cqw]">
        <E p="email">{d.email}</E> | <E p="phone">{d.phone}</E> | <E p="location">{d.location}</E>
      </p>
      <H>Professional Summary</H>
      <Summary />
      <H>Work Experience</H>
      <Jobs accent="#111" titleClass="font-bold" companyStyle={{ color: "#111" }} />
      <H>Education</H>
      <Education inline />
      <H>Skills</H>
      <TextList list="skills" separator=", " label="Skill" />
      <H>Certifications</H>
      <TextList list="certifications" separator=", " label="Certification" />
    </div>
  );
}

/* ================================================================== */
/* 12. Campus — student                                               */
/* ================================================================== */

function Student() {
  const { accent } = useR();
  const Card = StudentCard;
  return (
    <div
      className="absolute inset-0 px-[5cqw] py-[5cqw] text-[length:calc(2.1cqw*var(--ts,1))] leading-[1.42] text-slate-600"
      style={{ background: mix(accent, 7), backgroundImage: `radial-gradient(${mix(accent, 22)} 0.3cqw, transparent 0.35cqw)`, backgroundSize: "3.6cqw 3.6cqw" }}
    >
      <header
        className="relative flex items-center gap-[4cqw] overflow-hidden rounded-[3.5cqw] p-[4cqw] text-white"
        style={{ background: `linear-gradient(120deg, ${accent}, ${mix(accent, 60, "#ec4899")})` }}
      >
        <span className="absolute -right-[6cqw] -top-[8cqw] size-[26cqw] rounded-full bg-white/15" />
        <Photo className="relative size-[18cqw] border-[0.7cqw] border-white/80 text-[5cqw]" fallbackStyle={{ background: "rgb(255 255 255 / 0.2)" }} />
        <div className="relative min-w-0">
          <Name className="text-[5.8cqw] font-extrabold leading-none" />
          <Title className="mt-[1.4cqw] text-[2.5cqw] font-medium opacity-95" />
          <Contact inline className="mt-[1.6cqw] text-[1.75cqw] opacity-90" />
        </div>
      </header>

      <div className="mt-[3cqw] grid grid-cols-2 gap-[2.6cqw]">
        <div className="col-span-2">
          <Card title="About me">
            <Summary />
          </Card>
        </div>
        <Card title="Education">
          <Education />
        </Card>
        <Card title="Projects">
          <Projects />
        </Card>
        <div className="col-span-2">
          <Card title="Experience">
            <Jobs accent={accent} dot={accent} />
          </Card>
        </div>
        <div className="col-span-2">
          <Card title="Skills">
            <Chips list="skills" label="Skill" chipStyle={{ background: mix(accent, 14), color: accent }} />
          </Card>
        </div>
      </div>
    </div>
  );
}

function StudentCard({ title, children }: { title: string; children: ReactNode }) {
  const { accent } = useR();
  return (
    <div className="rounded-[2.6cqw] bg-white p-[3cqw] shadow-[0_1cqw_3cqw_-1cqw_rgba(0,0,0,0.1)]">
      <p className="font-heading flex items-center gap-[1.2cqw] text-[2.2cqw] font-extrabold uppercase tracking-[0.12em]" style={{ color: accent }}>
        <span className="size-[1.6cqw] rounded-full" style={{ background: accent }} />
        {title}
      </p>
      {children}
    </div>
  );
}


export const coreLayouts = {
  modern: Modern,
  noir: Noir,
  creative: Creative,
  bloom: Bloom,
  minimalist: Minimalist,
  atelier: Atelier,
  executive: Executive,
  corporate: Corporate,
  vertex: Vertex,
  professional: Professional,
  ats: Ats,
  student: Student,
} satisfies Record<string, () => ReactNode>;
