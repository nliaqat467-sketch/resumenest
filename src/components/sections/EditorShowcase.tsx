"use client";

import {
  ArrowRight,
  Check,
  Download,
  Eye,
  EyeOff,
  GripVertical,
  LayoutTemplate,
  Layers,
  Palette,
  Redo2,
  Type,
  Undo2,
  Wand2,
  type LucideIcon,
} from "lucide-react";
import { useState } from "react";
import { ResumePreview } from "@/components/resume/ResumePreview";
import { Button } from "@/components/ui/Button";
import { Container } from "@/components/ui/Container";
import { Reveal } from "@/components/ui/Reveal";
import { SectionHeading } from "@/components/ui/SectionHeading";
import { fontPairingKeys, fontPairings, type FontPairingKey } from "@/config/fonts";
import { getTemplateBySlug } from "@/config/templates";
import { cn } from "@/lib/utils";

type Tool = "layout" | "fonts" | "colors" | "sections";

const tools: { key: Tool; label: string; icon: LucideIcon }[] = [
  { key: "layout", label: "Layout", icon: LayoutTemplate },
  { key: "fonts", label: "Fonts", icon: Type },
  { key: "colors", label: "Colors", icon: Palette },
  { key: "sections", label: "Sections", icon: Layers },
];

const layoutSlugs = ["aurora", "zenith", "prism", "sovereign", "meridian", "atelier"];
const colors = ["#7c3aed", "#2563eb", "#ec4899", "#0891b2", "#059669", "#ea580c", "#dc2626", "#111827"];

/**
 * Design showcase of the editor experience. Layout, font and color controls are live;
 * the full editor with every option already lives at /builder.
 */
export function EditorShowcase() {
  const [tool, setTool] = useState<Tool>("layout");
  const [slug, setSlug] = useState("aurora");
  const [accent, setAccent] = useState("#7c3aed");
  const [pairing, setPairing] = useState<FontPairingKey>("modern");
  const [sections, setSections] = useState([
    { name: "Profile", visible: true },
    { name: "Experience", visible: true },
    { name: "Skills", visible: true },
    { name: "Education", visible: true },
    { name: "Languages", visible: true },
    { name: "Certifications", visible: false },
  ]);

  const template = getTemplateBySlug(slug)!;

  return (
    <section id="editor" className="section-y relative isolate scroll-mt-20 overflow-hidden">
      <div aria-hidden="true" className="absolute inset-x-0 top-1/3 -z-10 h-2/3 bg-linear-to-b from-transparent via-mist/80 to-transparent" />
      <Container>
        <SectionHeading
          eyebrow="Resume Editor"
          title={
            <>
              Make Every <span className="text-gradient">Detail Yours.</span>
            </>
          }
          description="Fonts, colors, layouts, sections and photo styles. Try the controls below and watch the resume change instantly."
        />

        <Reveal y={40}>
          <div className="mx-auto mt-12 max-w-6xl overflow-hidden rounded-[1.75rem] bg-white shadow-[0_50px_100px_-40px_rgba(46,28,120,0.5)] ring-1 ring-ink/8 sm:rounded-[2rem]">
            {/* Window bar */}
            <div className="flex items-center gap-3 border-b border-ink/5 bg-linear-to-r from-mist to-white px-4 py-3">
              <span className="flex gap-1.5" aria-hidden="true">
                <span className="size-3 rounded-full bg-[#ff5f57]" />
                <span className="size-3 rounded-full bg-[#febc2e]" />
                <span className="size-3 rounded-full bg-[#28c840]" />
              </span>
              <p className="truncate text-xs font-semibold text-ink sm:text-sm">
                Alex Morgan — Resume <span className="font-normal text-ink-soft">· {template.name}</span>
              </p>
              <div className="ml-auto hidden items-center gap-1 text-ink-soft sm:flex" aria-hidden="true">
                <Undo2 className="size-4" />
                <Redo2 className="ml-2 size-4" />
                <span className="ml-3 rounded-md bg-white px-2 py-0.5 text-xs ring-1 ring-ink/10">100%</span>
              </div>
              <span className="ml-auto inline-flex items-center gap-1.5 rounded-full bg-brand-gradient px-3 py-1.5 text-xs font-semibold text-white sm:ml-3">
                <Download className="size-3.5" aria-hidden="true" />
                PDF
              </span>
            </div>

            <div className="grid md:grid-cols-[4.5rem_17rem_1fr] lg:grid-cols-[4.5rem_19rem_1fr]">
              {/* Tool rail (horizontal on phones) */}
              <div role="tablist" aria-label="Editor tools" className="flex gap-1 border-b border-ink/5 p-2 md:flex-col md:border-b-0 md:border-r">
                {tools.map(({ key, label, icon: Icon }) => (
                  <button
                    key={key}
                    type="button"
                    role="tab"
                    aria-selected={tool === key}
                    onClick={() => setTool(key)}
                    className={cn(
                      "flex min-h-14 flex-1 flex-col items-center justify-center gap-1 rounded-2xl text-[0.68rem] font-semibold transition md:flex-none",
                      tool === key ? "bg-brand-purple/10 text-brand-purple" : "text-ink-soft hover:bg-ink/5 hover:text-ink",
                    )}
                  >
                    <Icon className="size-5" aria-hidden="true" />
                    {label}
                  </button>
                ))}
              </div>

              {/* Panel */}
              <div role="tabpanel" className="order-last border-t border-ink/5 p-4 md:order-none md:border-r md:border-t-0 sm:p-5">
                <p className="type-eyebrow text-ink-soft">{tools.find((item) => item.key === tool)?.label}</p>

                {tool === "layout" ? (
                  <div className="mt-3 grid grid-cols-3 gap-2.5 md:grid-cols-2">
                    {layoutSlugs.map((item) => {
                      const option = getTemplateBySlug(item)!;
                      const active = item === slug;
                      return (
                        <button
                          key={item}
                          type="button"
                          aria-pressed={active}
                          aria-label={`${option.name} layout`}
                          onClick={() => {
                            setSlug(item);
                            setPairing(option.pairing);
                          }}
                          className={cn("rounded-xl p-1 transition", active ? "bg-brand-purple/10 ring-2 ring-brand-purple" : "hover:bg-ink/5")}
                        >
                          <ResumePreview variant={option.variant} accent={accent} className="rounded shadow ring-1 ring-ink/5" />
                          <span className="mt-1 block text-center text-[0.68rem] font-semibold text-ink">{option.name}</span>
                        </button>
                      );
                    })}
                  </div>
                ) : null}

                {tool === "fonts" ? (
                  <div className="mt-3 space-y-2">
                    {fontPairingKeys.map((key) => {
                      const option = fontPairings[key];
                      const active = key === pairing;
                      return (
                        <button
                          key={key}
                          type="button"
                          aria-pressed={active}
                          onClick={() => setPairing(key)}
                          className={cn(
                            "flex min-h-12 w-full items-center gap-3 rounded-2xl px-3 text-left transition",
                            active ? "bg-ink text-white" : "bg-mist/70 text-ink hover:bg-mist",
                          )}
                        >
                          <span className="w-9 text-2xl leading-none" style={{ fontFamily: option.heading }}>
                            Aa
                          </span>
                          <span className="flex-1 text-sm font-semibold" style={{ fontFamily: option.body }}>
                            {option.label}
                          </span>
                          {active ? <Check className="size-4" aria-hidden="true" /> : null}
                        </button>
                      );
                    })}
                  </div>
                ) : null}

                {tool === "colors" ? (
                  <div className="mt-3">
                    <div className="grid grid-cols-4 gap-2">
                      {colors.map((color) => {
                        const active = color === accent;
                        return (
                          <button
                            key={color}
                            type="button"
                            aria-label={`Accent ${color}`}
                            aria-pressed={active}
                            onClick={() => setAccent(color)}
                            className="flex aspect-square items-center justify-center rounded-2xl transition hover:scale-105"
                            style={{ background: color, boxShadow: active ? `0 0 0 3px white, 0 0 0 5px ${color}` : undefined }}
                          >
                            {active ? <Check className="size-5 text-white" strokeWidth={3} aria-hidden="true" /> : null}
                          </button>
                        );
                      })}
                    </div>
                    <p className="mt-4 rounded-2xl bg-mist px-3 py-2.5 text-xs leading-relaxed text-ink-soft">
                      The full editor adds a custom color picker and template-matched palettes.
                    </p>
                  </div>
                ) : null}

                {tool === "sections" ? (
                  <div className="mt-3">
                    <ul className="space-y-1.5">
                      {sections.map((section, index) => (
                        <li key={section.name} className={cn("flex min-h-11 items-center gap-2 rounded-xl bg-mist/70 pl-1.5 pr-1", !section.visible && "opacity-50")}>
                          <GripVertical className="size-4 text-ink-soft/50" aria-hidden="true" />
                          <span className="flex-1 text-sm font-medium text-ink">{section.name}</span>
                          <button
                            type="button"
                            aria-label={`${section.visible ? "Hide" : "Show"} ${section.name}`}
                            aria-pressed={section.visible}
                            onClick={() =>
                              setSections((current) => current.map((item, i) => (i === index ? { ...item, visible: !item.visible } : item)))
                            }
                            className="flex size-9 items-center justify-center rounded-lg text-ink-soft hover:bg-white hover:text-ink"
                          >
                            {section.visible ? <Eye className="size-4" /> : <EyeOff className="size-4" />}
                          </button>
                        </li>
                      ))}
                    </ul>
                    <p className="mt-3 text-xs text-ink-soft">Design preview: drag-to-reorder and show/hide sections arrive in the editor phase.</p>
                  </div>
                ) : null}
              </div>

              {/* Canvas */}
              <div className="relative flex items-center justify-center bg-[radial-gradient(circle_at_center,#f5f3ff,#eef2ff)] p-5 sm:p-8">
                <div aria-hidden="true" className="absolute inset-0 bg-grid opacity-60" />
                <div className="relative w-full max-w-[22rem]">
                  <ResumePreview variant={template.variant} accent={accent} pairing={pairing} className="rounded-md shadow-[0_30px_60px_-20px_rgba(46,28,120,0.45)] transition-all duration-500" />
                  <div className="absolute -right-2 top-[38%] hidden w-44 rounded-2xl glass p-3 shadow-lift sm:block lg:-right-10">
                    <p className="flex items-center gap-1.5 text-xs font-semibold text-brand-purple">
                      <Wand2 className="size-3.5" aria-hidden="true" /> AI tip
                    </p>
                    <p className="mt-1 text-[0.7rem] leading-snug text-ink">Add a number to your second achievement to make it stronger.</p>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </Reveal>

        <Reveal>
          <div className="mt-10 flex flex-col items-center gap-3 text-center">
            <Button href="/builder" size="lg">
              Open the Live Editor
              <ArrowRight className="size-5" aria-hidden="true" />
            </Button>
            <p className="text-sm text-ink-soft">Upload a photo, add your own skills and edit text right on the template.</p>
          </div>
        </Reveal>
      </Container>
    </section>
  );
}
