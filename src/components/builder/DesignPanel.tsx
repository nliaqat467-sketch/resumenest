"use client";

import Link from "next/link";
import { Check, Crown, LayoutTemplate, Lock, Palette, Shapes, Type } from "lucide-react";
import { useState } from "react";
import { PanelSection } from "@/components/builder/fields";
import { ResumePreview } from "@/components/resume/ResumePreview";
import { fontPairingKeys, fontPairings, type FontPairingKey } from "@/config/fonts";
import { canUseTemplate, resumeTemplates } from "@/config/templates";
import type { ResumeDesign } from "@/lib/resume/document";
import { hasAdvancedCustomization } from "@/lib/resume/validate";
import { cn } from "@/lib/utils";
import type { PhotoShape, ResumeData, ResumeTemplate } from "@/types/resume";

const extraColors = ["#7c3aed", "#2563eb", "#0891b2", "#059669", "#65a30d", "#ca8a04", "#ea580c", "#dc2626", "#db2777", "#9333ea", "#475569", "#111827"];

const shapes: { key: PhotoShape; label: string; radius: string }[] = [
  { key: "circle", label: "Circle", radius: "9999px" },
  { key: "rounded", label: "Rounded", radius: "28%" },
  { key: "square", label: "Square", radius: "6%" },
];

interface DesignPanelProps {
  data: ResumeData;
  design: ResumeDesign;
  template: ResumeTemplate;
  plan?: string;
  onTemplate: (template: ResumeTemplate) => void;
  onChange: (patch: Partial<ResumeDesign>) => void;
}

export function DesignPanel({ data, design, template, plan = "free", onTemplate, onChange }: DesignPanelProps) {
  const colors = [...new Set([...template.accents, ...extraColors])];
  const advanced = hasAdvancedCustomization(plan);
  const [lockedTip, setLockedTip] = useState(false);
  const showLocked = () => setLockedTip(true);
  const LockBadge = () => (
    <span className="absolute -right-0.5 -top-0.5 flex size-4 items-center justify-center rounded-full bg-linear-to-r from-amber-400 to-orange-400 text-white shadow" aria-hidden="true">
      <Lock className="size-2.5" />
    </span>
  );

  return (
    <div className="space-y-4">
      {!advanced ? (
        <p role="note" className={cn("rounded-2xl p-3 text-sm ring-1 transition", lockedTip ? "bg-amber-50 text-amber-900 ring-amber-300" : "bg-white text-ink-soft ring-ink/10")}>
          <span className="font-semibold text-ink">Free plan: basic customization</span> — the template&apos;s own colors and font. Premium unlocks every color, font and text size.{" "}
          <Link href="/pricing" className="font-semibold text-brand-purple underline">
            See plans
          </Link>
        </p>
      ) : null}
      <PanelSection title="Template" icon={<LayoutTemplate className="size-5" />}>
        <div className="grid grid-cols-3 gap-2.5">
          {resumeTemplates.map((item) => {
            const active = item.slug === template.slug;
            return (
              <button
                key={item.slug}
                type="button"
                aria-pressed={active}
                aria-label={`${item.name} template${canUseTemplate(item, plan) ? "" : " (Premium)"}`}
                onClick={() => onTemplate(item)}
                className={cn(
                  "rounded-2xl p-1.5 text-left transition",
                  active ? "bg-brand-purple/10 ring-2 ring-brand-purple" : "hover:bg-ink/5",
                )}
              >
                <span className="relative block">
                  <ResumePreview variant={item.variant} accent={item.accents[0]} data={data} className="rounded-md shadow-md ring-1 ring-ink/5" />
                  {!canUseTemplate(item, plan) ? (
                    <span className="absolute right-1 top-1 flex size-5 items-center justify-center rounded-full bg-linear-to-r from-amber-400 to-orange-400 text-white shadow" title="Premium">
                      <Crown className="size-3" aria-hidden="true" />
                    </span>
                  ) : null}
                </span>
                <span className="mt-1.5 block truncate px-0.5 text-xs font-semibold text-ink">{item.name}</span>
                <span className="block truncate px-0.5 text-[0.65rem] text-ink-soft">{item.category}</span>
              </button>
            );
          })}
        </div>
      </PanelSection>

      <PanelSection title="Color" icon={<Palette className="size-5" />}>
        <div className="flex flex-wrap gap-1">
          {colors.map((color) => {
            const active = color.toLowerCase() === design.accent.toLowerCase();
            const colorLocked = !advanced && !template.accents.includes(color);
            return (
              <button
                key={color}
                type="button"
                aria-label={`Color ${color}${colorLocked ? " (Premium)" : ""}`}
                aria-pressed={active}
                onClick={() => (colorLocked ? showLocked() : onChange({ accent: color }))}
                className={cn("relative flex size-11 items-center justify-center rounded-full", colorLocked && "opacity-60")}
              >
                {colorLocked ? <LockBadge /> : null}
                <span
                  className={cn("flex size-8 items-center justify-center rounded-full ring-2 ring-offset-2 transition", active ? "ring-ink" : "ring-transparent")}
                  style={{ background: color }}
                >
                  {active ? <Check className="size-4 text-white" strokeWidth={3} /> : null}
                </span>
              </button>
            );
          })}
        </div>
        <label className={cn("mt-3 flex min-h-11 items-center justify-between gap-3 rounded-2xl bg-mist px-4 text-sm font-medium text-ink", !advanced && "opacity-60")} onClick={!advanced ? showLocked : undefined}>
          <span className="flex items-center gap-1.5">
            Custom color
            {!advanced ? <Lock className="size-3.5 text-amber-500" aria-label="Premium" /> : null}
          </span>
          <input
            type="color"
            disabled={!advanced}
            value={/^#[0-9a-f]{6}$/i.test(design.accent) ? design.accent : "#7c3aed"}
            onChange={(event) => onChange({ accent: event.target.value })}
            className="h-9 w-14 cursor-pointer rounded-lg border-0 bg-transparent"
          />
        </label>
      </PanelSection>

      <PanelSection title="Fonts" icon={<Type className="size-5" />}>
        <div className="grid grid-cols-2 gap-2">
          {fontPairingKeys.map((key: FontPairingKey) => {
            const pairing = fontPairings[key];
            const active = design.pairing === key;
            const fontLocked = !advanced && key !== template.pairing;
            return (
              <button
                key={key}
                type="button"
                aria-pressed={active}
                aria-label={`${pairing.label} fonts${fontLocked ? " (Premium)" : ""}`}
                onClick={() => (fontLocked ? showLocked() : onChange({ pairing: key }))}
                className={cn(
                  "relative rounded-2xl border p-3 text-left transition",
                  fontLocked && "opacity-60",
                  active ? "border-brand-purple bg-brand-purple/5 ring-2 ring-brand-purple/30" : "border-ink/10 hover:border-brand-purple/40",
                )}
              >
                {fontLocked ? <LockBadge /> : null}
                <span className="block text-2xl leading-none text-ink" style={{ fontFamily: pairing.heading }}>
                  Aa
                </span>
                <span className="mt-1.5 block text-xs font-semibold text-ink" style={{ fontFamily: pairing.body }}>
                  {pairing.label}
                </span>
              </button>
            );
          })}
        </div>
      </PanelSection>

      <PanelSection title="Text size" icon={<Type className="size-5" />}>
        <div className="grid grid-cols-3 gap-2" role="group" aria-label="Text size">
          {[
            { value: 0.9, label: "Small" },
            { value: 1, label: "Standard" },
            { value: 1.1, label: "Large" },
          ].map((size) => {
            const active = (design.textScale ?? 1) === size.value;
            const sizeLocked = !advanced && size.value !== 1;
            return (
              <button
                key={size.value}
                type="button"
                aria-pressed={active}
                aria-label={`${size.label} text${sizeLocked ? " (Premium)" : ""}`}
                onClick={() => (sizeLocked ? showLocked() : onChange({ textScale: size.value }))}
                className={cn("relative min-h-11 rounded-2xl text-sm font-semibold transition", active ? "bg-ink text-white" : "bg-mist text-ink-soft hover:text-ink", sizeLocked && "opacity-60")}
              >
                {sizeLocked ? <LockBadge /> : null}
                {size.label}
              </button>
            );
          })}
        </div>
      </PanelSection>

      <PanelSection title="Photo style" icon={<Shapes className="size-5" />}>
        <div className="grid grid-cols-3 gap-2">
          {shapes.map((shape) => {
            const active = design.photoShape === shape.key;
            return (
              <button
                key={shape.key}
                type="button"
                aria-pressed={active}
                onClick={() => onChange({ photoShape: shape.key })}
                className={cn(
                  "flex flex-col items-center gap-2 rounded-2xl border p-3 text-xs font-semibold transition",
                  active ? "border-brand-purple bg-brand-purple/5 text-brand-purple" : "border-ink/10 text-ink-soft hover:border-brand-purple/40",
                )}
              >
                <span className="size-10 bg-brand-gradient" style={{ borderRadius: shape.radius }} />
                {shape.label}
              </button>
            );
          })}
        </div>
      </PanelSection>
    </div>
  );
}
