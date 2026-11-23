"use client";

import { ArrowRight, Check, LayoutTemplate, ScanSearch, Sparkles, Wand2 } from "lucide-react";
import { useRef, type CSSProperties, type PointerEvent } from "react";
import { ResumePreview } from "@/components/resume/ResumePreview";
import { Button } from "@/components/ui/Button";
import { Container } from "@/components/ui/Container";
import { Reveal } from "@/components/ui/Reveal";
import { resumeTemplates } from "@/config/templates";

const trustItems = [
  { icon: LayoutTemplate, label: "Professional Templates" },
  { icon: Sparkles, label: "AI-Powered Writing" },
  { icon: ScanSearch, label: "ATS-Friendly Design" },
];

const shadow = "rounded-md shadow-[0_30px_60px_-20px_rgba(46,28,120,0.55)] ring-1 ring-ink/5";

/** Parallax depth for each layer: moves with the pointer (desktop) via CSS variables. */
const depth = (amount: number): CSSProperties => ({
  transform: `translate3d(calc(var(--mx, 0) * ${amount}px), calc(var(--my, 0) * ${amount}px), 0)`,
  transition: "transform 0.6s cubic-bezier(0.22, 1, 0.36, 1)",
});

export function Hero() {
  return (
    <section className="relative isolate overflow-hidden pb-16 pt-28 sm:pb-24 sm:pt-36 lg:pb-28">
      <HeroBackground />

      <Container className="grid items-center gap-14 lg:grid-cols-[1.05fr_1fr] lg:gap-8">
        <div className="text-center lg:text-left">
          <Reveal>
            <span className="inline-flex items-center gap-2.5 rounded-full border border-brand-purple/15 bg-white/80 py-1.5 pl-1.5 pr-4 text-xs font-semibold text-ink shadow-xs backdrop-blur sm:text-sm">
              <span className="rounded-full bg-brand-gradient px-2.5 py-0.5 text-[0.7rem] font-bold text-white">New</span>
              {resumeTemplates.length} professional templates + live editor
            </span>
          </Reveal>

          <Reveal delay={0.08}>
            <h1 className="type-display mt-6 text-ink">
              Build a Resume That <span className="text-gradient-animated">Opens Doors.</span>
            </h1>
          </Reveal>

          <Reveal delay={0.16}>
            <p className="type-lead mx-auto mt-6 max-w-xl text-ink-soft lg:mx-0">
              Create stunning, professional and ATS-friendly resumes with the power of AI.
            </p>
          </Reveal>

          <Reveal delay={0.24}>
            <div className="mt-8 flex flex-col gap-3 sm:flex-row sm:justify-center lg:justify-start">
              <Button href="/builder" size="lg">
                Create My Resume
                <ArrowRight className="size-5" aria-hidden="true" />
              </Button>
              <Button href="/templates" variant="secondary" size="lg">
                Explore Templates
              </Button>
            </div>
          </Reveal>

          <Reveal delay={0.32}>
            <ul className="mt-9 grid grid-cols-1 gap-2.5 sm:inline-grid sm:grid-cols-3 sm:gap-3">
              {trustItems.map(({ icon: Icon, label }) => (
                <li
                  key={label}
                  className="flex items-center justify-center gap-2.5 rounded-2xl bg-white/70 px-3.5 py-2.5 text-sm font-medium text-ink shadow-xs ring-1 ring-ink/5 backdrop-blur lg:justify-start"
                >
                  <span className="flex size-7 shrink-0 items-center justify-center rounded-full bg-brand-gradient text-white">
                    <Icon className="size-3.5" aria-hidden="true" />
                  </span>
                  {label}
                </li>
              ))}
            </ul>
          </Reveal>
        </div>

        <Reveal delay={0.15} y={40}>
          <HeroVisual />
        </Reveal>
      </Container>
    </section>
  );
}

function HeroBackground() {
  return (
    <div aria-hidden="true" className="pointer-events-none absolute inset-0 -z-10">
      <div className="absolute inset-0 bg-[linear-gradient(180deg,#faf8ff_0%,#ffffff_70%)]" />
      <div className="absolute -left-40 -top-40 size-[34rem] animate-float-slow rounded-full bg-brand-purple/25 blur-[110px]" />
      <div className="absolute -right-32 top-10 size-[28rem] animate-float-slow rounded-full bg-brand-blue/20 blur-[110px] [animation-delay:-4s]" />
      <div className="absolute bottom-0 left-1/3 size-[26rem] animate-float-slow rounded-full bg-brand-pink/20 blur-[110px] [animation-delay:-7s]" />
      <div className="absolute inset-0 bg-grid mask-[radial-gradient(ellipse_at_center,black,transparent_70%)]" />
      <div className="absolute inset-0 bg-noise" />
    </div>
  );
}

function HeroVisual() {
  const ref = useRef<HTMLDivElement>(null);

  const onMove = (event: PointerEvent<HTMLDivElement>) => {
    if (event.pointerType !== "mouse" || !ref.current) return;
    const rect = ref.current.getBoundingClientRect();
    ref.current.style.setProperty("--mx", String(((event.clientX - rect.left) / rect.width - 0.5) * 2));
    ref.current.style.setProperty("--my", String(((event.clientY - rect.top) / rect.height - 0.5) * 2));
  };
  const onLeave = () => {
    ref.current?.style.setProperty("--mx", "0");
    ref.current?.style.setProperty("--my", "0");
  };

  return (
    <div ref={ref} onPointerMove={onMove} onPointerLeave={onLeave} className="relative mx-auto aspect-[6/5] w-full max-w-[34rem] lg:max-w-none">
      {/* Orbit rings */}
      <div aria-hidden="true" className="absolute inset-[4%] animate-spin-slow rounded-full border border-dashed border-brand-purple/25" />
      <div aria-hidden="true" className="absolute inset-[16%] rounded-full bg-linear-to-br from-brand-purple/30 via-brand-blue/20 to-brand-pink/30 blur-3xl" />

      <div className="absolute left-[0%] top-[18%] w-[36%]" style={depth(-10)}>
        <div className="-rotate-[9deg] animate-float [animation-delay:-3s]">
          <ResumePreview variant="bloom" accent="#be185d" className={shadow} />
        </div>
      </div>
      <div className="absolute right-[0%] top-[14%] w-[36%]" style={depth(-14)}>
        <div className="rotate-[8deg] animate-float [animation-delay:-5s]">
          <ResumePreview variant="galaxy" accent="#8b5cf6" className={shadow} />
        </div>
      </div>
      <div className="absolute left-[26.5%] top-[1%] z-10 w-[47%]" style={depth(8)}>
        <div className="animate-float">
          <ResumePreview variant="modern" accent="#7c3aed" className={shadow} />
        </div>
      </div>

      {/* ATS score */}
      <div className="absolute right-[1%] top-[2%] z-20" style={depth(18)}>
        <div className="flex items-center gap-2.5 rounded-2xl glass px-3 py-2.5 shadow-lift">
          <span className="relative flex size-9 items-center justify-center">
            <span className="absolute inset-0 animate-pulse-ring rounded-full bg-success/40" />
            <span
              className="relative flex size-9 items-center justify-center rounded-full"
              style={{ background: "conic-gradient(var(--color-success) 94%, rgb(16 185 129 / 0.15) 0)" }}
            >
              <span className="flex size-7 items-center justify-center rounded-full bg-white">
                <Check className="size-3.5 text-success" strokeWidth={3} aria-hidden="true" />
              </span>
            </span>
          </span>
          <div className="leading-tight">
            <p className="text-[0.65rem] font-medium text-ink-soft sm:text-xs">ATS score</p>
            <p className="font-display text-sm font-bold text-ink sm:text-base">94 / 100</p>
          </div>
        </div>
      </div>

      {/* AI writing */}
      <div className="absolute bottom-[3%] left-[1%] z-20 w-[48%]" style={depth(22)}>
        <div className="rounded-2xl glass p-2.5 shadow-lift sm:p-3.5">
          <p className="flex items-center gap-1.5 text-[0.65rem] font-semibold text-brand-purple sm:text-xs">
            <Wand2 className="size-3.5" aria-hidden="true" />
            AI suggestion
          </p>
          <p className="mt-1.5 text-[0.65rem] leading-snug text-ink sm:text-xs">
            &ldquo;Led onboarding redesign, lifting activation by <span className="font-bold text-brand-purple">32%</span>&rdquo;
          </p>
          <div className="mt-2 flex gap-1.5">
            <span className="rounded-full bg-brand-gradient px-2 py-0.5 text-[0.6rem] font-semibold text-white sm:text-[0.65rem]">Apply</span>
            <span className="rounded-full bg-ink/5 px-2 py-0.5 text-[0.6rem] font-semibold text-ink-soft sm:text-[0.65rem]">Rewrite</span>
          </div>
        </div>
      </div>

      {/* Colors */}
      <div className="absolute bottom-[9%] right-[2%] z-20" style={depth(16)}>
        <div className="flex items-center gap-1.5 rounded-2xl glass px-3 py-2.5 shadow-lift">
          {["#7c3aed", "#2563eb", "#ec4899", "#10b981"].map((color) => (
            <span key={color} className="size-4 rounded-full ring-2 ring-white sm:size-5" style={{ background: color }} />
          ))}
          <span className="ml-1 text-[0.65rem] font-semibold text-ink sm:text-xs">Your colors</span>
        </div>
      </div>
    </div>
  );
}
