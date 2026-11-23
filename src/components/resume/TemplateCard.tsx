"use client";

import { Check, Eye } from "lucide-react";
import { Button } from "@/components/ui/Button";
import { ResumePreview } from "@/components/resume/ResumePreview";
import { AccessBadge } from "@/components/templates/TemplateChoice";
import { cn } from "@/lib/utils";
import type { ResumeTemplate } from "@/types/resume";

interface TemplateCardProps {
  template: ResumeTemplate;
  accentIndex: number;
  onAccentChange: (index: number) => void;
  onPreview: () => void;
}

export function AccentSwatches({
  accents,
  activeIndex,
  onChange,
  size = "md",
}: {
  accents: readonly string[];
  activeIndex: number;
  onChange: (index: number) => void;
  size?: "md" | "lg";
}) {
  return (
    <div className="flex items-center gap-1" role="group" aria-label="Color variations">
      {accents.map((color, index) => {
        const active = index === activeIndex;
        return (
          <button
            key={color}
            type="button"
            aria-label={`Color option ${index + 1}`}
            aria-pressed={active}
            onClick={() => onChange(index)}
            className="flex size-8 items-center justify-center rounded-full"
          >
            <span
              className={cn(
                "flex items-center justify-center rounded-full ring-2 ring-offset-2 ring-offset-white transition",
                size === "lg" ? "size-6" : "size-5",
                active ? "ring-ink/70" : "ring-transparent hover:ring-ink/20",
              )}
              style={{ background: color }}
            >
              {active ? <Check className="size-3 text-white" strokeWidth={3} /> : null}
            </span>
          </button>
        );
      })}
    </div>
  );
}

export function TemplateCard({ template, accentIndex, onAccentChange, onPreview }: TemplateCardProps) {
  const accent = template.accents[accentIndex] ?? template.accents[0];

  return (
    <article className="group relative flex h-full flex-col rounded-[1.6rem] bg-white p-2.5 shadow-card ring-1 ring-ink/5 transition duration-500 ease-(--ease-premium) hover:-translate-y-1.5 hover:shadow-lift hover:ring-brand-purple/30 sm:p-3.5">
      <div className="relative overflow-hidden rounded-2xl bg-linear-to-br from-brand-purple/10 via-brand-blue/10 to-brand-pink/15 p-3 sm:p-5">
        <ResumePreview
          variant={template.variant}
          accent={accent}
          dataset={template.dataset}
          className="rounded-md shadow-[0_18px_36px_-14px_rgba(40,24,120,0.45)] ring-1 ring-ink/5 transition duration-700 ease-(--ease-premium) group-hover:scale-[1.04] group-hover:-rotate-1"
        />
        {/* Quick preview on hover (pointer devices) */}
        <div className="pointer-events-none absolute inset-0 hidden items-center justify-center bg-linear-to-t from-ink/55 via-ink/10 to-transparent opacity-0 transition duration-300 group-hover:opacity-100 md:flex">
          <button
            type="button"
            onClick={onPreview}
            tabIndex={-1}
            className="pointer-events-auto translate-y-3 rounded-full bg-white px-5 py-2.5 text-sm font-semibold text-ink shadow-lift transition duration-300 group-hover:translate-y-0"
          >
            Quick preview
          </button>
        </div>
        <AccessBadge template={template} className="absolute left-2 top-2 sm:left-3 sm:top-3" />
      </div>

      <div className="mt-3 flex flex-1 flex-col px-0.5 sm:px-1">
        <div className="flex flex-wrap items-center gap-1.5">
          <span className="w-fit rounded-full bg-brand-purple/10 px-2.5 py-0.5 text-[0.7rem] font-semibold text-brand-purple sm:text-xs">
            {template.category}
          </span>
          <span className="hidden rounded-full bg-ink/5 px-2.5 py-0.5 text-xs font-medium text-ink-soft sm:inline">
            {template.layout === "two-column" ? "Two columns" : "One column"}
          </span>
        </div>
        <h3 className="mt-2 font-display text-lg font-bold text-ink">{template.name}</h3>
        <p className="mt-1 hidden text-sm leading-relaxed text-ink-soft sm:block">{template.description}</p>
        <div className="-ml-1 mt-1">
          <AccentSwatches accents={template.accents} activeIndex={accentIndex} onChange={onAccentChange} />
        </div>
      </div>

      <div className="mt-2 flex flex-col gap-2 sm:flex-row">
        <Button variant="secondary" size="sm" className="w-full px-3 sm:w-auto sm:flex-1" onClick={onPreview}>
          <Eye className="size-4" aria-hidden="true" />
          Preview
        </Button>
        <Button
          href={`/templates/${template.slug}${accentIndex ? `?accent=${encodeURIComponent(accent)}` : ""}`}
          size="sm"
          className="w-full px-3 sm:w-auto sm:flex-1"
          aria-label={`Use ${template.name} template`}
        >
          Use Template
        </Button>
      </div>
    </article>
  );
}
