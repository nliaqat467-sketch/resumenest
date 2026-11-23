"use client";

import Link from "next/link";
import { ArrowLeft, ArrowRight, Check, ChevronLeft, ChevronRight, Crown, Info, LayoutDashboard, PenLine, Sparkles } from "lucide-react";
import { useState } from "react";
import { ResumePreview } from "@/components/resume/ResumePreview";
import { StartCvButton } from "@/components/dashboard/StartCvButton";
import { AccessBadge, editorHref, useTemplateSelection } from "@/components/templates/TemplateChoice";
import { Button } from "@/components/ui/Button";
import { fontPairingKeys, fontPairings, type FontPairingKey } from "@/config/fonts";
import { canUseTemplate, isPremiumTemplate, resumeTemplates } from "@/config/templates";
import { cn } from "@/lib/utils";
import type { LibraryViewer } from "@/types/dashboard";
import type { PhotoShape, ResumeTemplate } from "@/types/resume";

const extraThemes = ["#7c3aed", "#2563eb", "#0f766e", "#be123c", "#b45309", "#111827"];
const sizes = [
  { value: 0.9, label: "Small" },
  { value: 1, label: "Standard" },
  { value: 1.1, label: "Large" },
];
const shapes: { key: PhotoShape; label: string; radius: string }[] = [
  { key: "circle", label: "Circle", radius: "9999px" },
  { key: "rounded", label: "Rounded", radius: "28%" },
  { key: "square", label: "Square", radius: "6%" },
];

interface TemplateDetailProps {
  template: ResumeTemplate;
  viewer: LibraryViewer;
  initialAccent?: string;
  intent?: string;
}

export function TemplateDetail({ template, viewer, initialAccent, intent }: TemplateDetailProps) {
  const saved = viewer.selection?.templateSlug === template.slug ? viewer.selection : null;
  const [accent, setAccent] = useState(saved?.accent ?? initialAccent ?? template.accents[0]);
  const [pairing, setPairing] = useState<FontPairingKey>((saved?.fontPairing as FontPairingKey) ?? template.pairing);
  const [textScale, setTextScale] = useState(saved?.textScale ?? 1);
  const [showPhoto, setShowPhoto] = useState(saved?.showPhoto ?? true);
  const [photoShape, setPhotoShape] = useState<PhotoShape>(template.photoShape);
  const { select, selectedSlug, pending, dialog } = useTemplateSelection(viewer);

  const premium = isPremiumTemplate(template);
  const allowed = canUseTemplate(template, viewer.plan);
  const isSelected = selectedSlug === template.slug;
  const themes = [...new Set([...template.accents, ...extraThemes])];
  const index = resumeTemplates.findIndex((t) => t.slug === template.slug);
  const prev = resumeTemplates[(index - 1 + resumeTemplates.length) % resumeTemplates.length];
  const next = resumeTemplates[(index + 1) % resumeTemplates.length];
  const similar = resumeTemplates.filter((t) => t.category === template.category && t.slug !== template.slug).slice(0, 4);
  const choice = { accent, fontPairing: pairing, textScale, showPhoto };
  const onSelect = () => select(template, choice);

  const selectButton = (compact = false) => (
    <Button size="lg" className="w-full" onClick={onSelect} loading={pending} disabled={isSelected && !pending}>
      {isSelected ? (
        <>
          <Check className="size-5" aria-hidden="true" />
          Selected
        </>
      ) : pending ? (
        "Saving…"
      ) : premium && !allowed ? (
        <>
          <Crown className="size-5" aria-hidden="true" />
          {compact ? "Select" : "Select Premium Template"}
        </>
      ) : compact ? (
        "Select"
      ) : (
        "Select Template"
      )}
    </Button>
  );

  return (
    <div className="pb-28 lg:pb-0">
      <div className="mb-6 flex items-center justify-between gap-3">
        <Link href="/templates" className="inline-flex min-h-11 items-center gap-1.5 text-sm font-semibold text-ink-soft hover:text-ink">
          <ArrowLeft className="size-4" aria-hidden="true" />
          All templates
        </Link>
        <div className="flex gap-1">
          <Link href={`/templates/${prev.slug}`} aria-label={`Previous template: ${prev.name}`} className="flex size-11 items-center justify-center rounded-full bg-white text-ink shadow-xs ring-1 ring-ink/10 hover:ring-brand-purple/40">
            <ChevronLeft className="size-5" aria-hidden="true" />
          </Link>
          <Link href={`/templates/${next.slug}`} aria-label={`Next template: ${next.name}`} className="flex size-11 items-center justify-center rounded-full bg-white text-ink shadow-xs ring-1 ring-ink/10 hover:ring-brand-purple/40">
            <ChevronRight className="size-5" aria-hidden="true" />
          </Link>
        </div>
      </div>

      {intent === "select" && viewer.signedIn && !isSelected ? (
        <div role="status" className="mb-6 flex flex-col gap-3 rounded-3xl bg-brand-purple/5 p-4 ring-1 ring-brand-purple/20 sm:flex-row sm:items-center sm:justify-between">
          <p className="text-sm text-ink">
            <span className="font-semibold">Welcome back!</span> You chose {template.name} before signing in. Confirm it to save it to your account.
          </p>
          <Button size="sm" onClick={onSelect} loading={pending}>
            Confirm {template.name}
          </Button>
        </div>
      ) : null}

      <div className="grid gap-8 lg:grid-cols-[minmax(0,1fr)_24rem] xl:grid-cols-[minmax(0,1fr)_27rem]">
        {/* Large A4 preview */}
        <div className="lg:sticky lg:top-24 lg:self-start">
          <div className="relative rounded-4xl bg-linear-to-br from-brand-purple/10 via-brand-blue/10 to-brand-pink/15 p-4 sm:p-8">
            <p className="mx-auto mb-3 flex w-fit items-center gap-1.5 rounded-full bg-ink/80 px-3 py-1 text-[0.7rem] font-semibold text-white">
              <Info className="size-3.5" aria-hidden="true" />
              Demo content
            </p>
            <div className="mx-auto max-w-[40rem]">
              <ResumePreview
                variant={template.variant}
                accent={accent}
                pairing={pairing}
                textScale={textScale}
                showPhoto={showPhoto}
                photoShape={photoShape}
                className="rounded-md shadow-[0_40px_80px_-30px_rgba(46,28,120,0.55)] ring-1 ring-ink/5 transition-[box-shadow] duration-300"
              />
            </div>
          </div>
          <p className="mt-3 text-center text-xs text-ink-soft">The name, photo and details shown are fictional sample content, not a real person.</p>
        </div>

        {/* Details + options */}
        <div>
          <div className="flex flex-wrap items-center gap-2">
            <AccessBadge template={template} />
            <span className="rounded-full bg-brand-purple/10 px-2.5 py-1 text-[0.68rem] font-bold uppercase tracking-wider text-brand-purple">{template.category}</span>
          </div>
          <h1 className="type-h1 mt-3 text-ink">{template.name}</h1>
          <p className="type-lead mt-2 text-ink-soft">{template.description}</p>

          <ul className="mt-5 grid grid-cols-2 gap-2">
            {template.features.map((feature) => (
              <li key={feature} className="flex items-center gap-2 rounded-2xl bg-white px-3 py-2.5 text-xs font-medium text-ink shadow-xs ring-1 ring-ink/5">
                <Check className="size-3.5 shrink-0 text-success" strokeWidth={3} aria-hidden="true" />
                {feature}
              </li>
            ))}
            <li className="flex items-center gap-2 rounded-2xl bg-white px-3 py-2.5 text-xs font-medium text-ink shadow-xs ring-1 ring-ink/5">
              <Check className="size-3.5 shrink-0 text-success" strokeWidth={3} aria-hidden="true" />
              {template.style === "traditional" ? "Traditional style" : "Modern style"}
            </li>
          </ul>

          <section aria-label="Customize preview" className="mt-6 space-y-5 rounded-4xl bg-white p-5 shadow-card ring-1 ring-ink/5">
            <div>
              <p className="type-eyebrow mb-2 text-ink-soft">Color theme</p>
              <div className="flex flex-wrap gap-1">
                {themes.map((color) => {
                  const active = color === accent;
                  return (
                    <button key={color} type="button" onClick={() => setAccent(color)} aria-pressed={active} aria-label={`Color ${color}`} className="flex size-10 items-center justify-center rounded-full">
                      <span className={cn("flex size-7 items-center justify-center rounded-full ring-2 ring-offset-2 transition", active ? "ring-ink" : "ring-transparent")} style={{ background: color }}>
                        {active ? <Check className="size-3.5 text-white" strokeWidth={3} aria-hidden="true" /> : null}
                      </span>
                    </button>
                  );
                })}
              </div>
            </div>
            <div>
              <p className="type-eyebrow mb-2 text-ink-soft">Fonts</p>
              <div className="grid grid-cols-3 gap-1.5 sm:grid-cols-4">
                {fontPairingKeys.map((key) => {
                  const active = pairing === key;
                  return (
                    <button
                      key={key}
                      type="button"
                      onClick={() => setPairing(key)}
                      aria-pressed={active}
                      className={cn("rounded-2xl px-2 py-2 text-center transition", active ? "bg-ink text-white" : "bg-mist text-ink hover:bg-brand-purple/10")}
                    >
                      <span className="block text-lg leading-none" style={{ fontFamily: fontPairings[key].heading }}>
                        Aa
                      </span>
                      <span className="mt-1 block text-[0.68rem] font-semibold">{fontPairings[key].label}</span>
                    </button>
                  );
                })}
              </div>
            </div>
            <div>
              <p className="type-eyebrow mb-2 text-ink-soft">Text size</p>
              <div className="grid grid-cols-3 gap-1.5" role="group" aria-label="Text size">
                {sizes.map((size) => (
                  <button
                    key={size.value}
                    type="button"
                    aria-pressed={textScale === size.value}
                    onClick={() => setTextScale(size.value)}
                    className={cn("min-h-10 rounded-full text-sm font-semibold transition", textScale === size.value ? "bg-ink text-white" : "bg-mist text-ink-soft hover:text-ink")}
                  >
                    {size.label}
                  </button>
                ))}
              </div>
            </div>
            {template.supportsPhoto ? (
              <div>
                <p className="type-eyebrow mb-2 text-ink-soft">Photo</p>
                <div className="flex flex-wrap gap-1.5">
                  <button type="button" aria-pressed={!showPhoto} onClick={() => setShowPhoto(false)} className={cn("min-h-10 rounded-full px-3.5 text-sm font-semibold transition", !showPhoto ? "bg-ink text-white" : "bg-mist text-ink-soft")}>
                    No photo
                  </button>
                  {shapes.map((shape) => {
                    const active = showPhoto && photoShape === shape.key;
                    return (
                      <button
                        key={shape.key}
                        type="button"
                        aria-pressed={active}
                        onClick={() => {
                          setShowPhoto(true);
                          setPhotoShape(shape.key);
                        }}
                        className={cn("flex min-h-10 items-center gap-1.5 rounded-full px-3 text-sm font-semibold transition", active ? "bg-ink text-white" : "bg-mist text-ink-soft")}
                      >
                        <span className="size-4 bg-brand-gradient" style={{ borderRadius: shape.radius }} aria-hidden="true" />
                        {shape.label}
                      </button>
                    );
                  })}
                </div>
              </div>
            ) : (
              <p className="rounded-2xl bg-mist px-3 py-2.5 text-xs text-ink-soft">This design is photo-free by design, so photo options don&apos;t apply.</p>
            )}
          </section>

          <section aria-label="Access" className={cn("mt-5 rounded-3xl p-4", premium ? "bg-amber-50 ring-1 ring-amber-200" : "bg-emerald-50 ring-1 ring-emerald-200")}>
            <p className={cn("flex items-center gap-2 text-sm font-semibold", premium ? "text-amber-900" : "text-emerald-800")}>
              {premium ? <Crown className="size-4" aria-hidden="true" /> : <Sparkles className="size-4" aria-hidden="true" />}
              {premium ? "Premium template" : "Free template"}
            </p>
            <p className={cn("mt-1 text-sm", premium ? "text-amber-800" : "text-emerald-700")}>
              {premium
                ? allowed
                  ? "Included in your plan."
                  : "Preview freely. Using it requires a Premium or Pro plan."
                : "Included in every plan, including Free."}
            </p>
          </section>

          <div className="mt-5 hidden space-y-2 lg:block">
            {selectButton()}
            <SecondaryActions template={template} choice={choice} isSelected={isSelected} signedIn={viewer.signedIn} allowed={allowed} />
          </div>
        </div>
      </div>

      {similar.length ? (
        <section aria-labelledby="similar" className="mt-14">
          <h2 id="similar" className="type-h3 text-ink">
            More {template.category} templates
          </h2>
          <ul className="mt-4 grid grid-cols-2 gap-3 sm:grid-cols-4 sm:gap-5">
            {similar.map((item) => (
              <li key={item.slug}>
                <Link href={`/templates/${item.slug}`} className="group block rounded-3xl bg-white p-2.5 shadow-card ring-1 ring-ink/5 transition hover:-translate-y-1 hover:shadow-lift">
                  <ResumePreview variant={item.variant} accent={item.accents[0]} className="rounded-md shadow ring-1 ring-ink/5" />
                  <span className="mt-2 flex items-center justify-between gap-2 px-1">
                    <span className="text-sm font-semibold text-ink">{item.name}</span>
                    <AccessBadge template={item} className="px-2 py-0.5 text-[0.6rem]" />
                  </span>
                </Link>
              </li>
            ))}
          </ul>
        </section>
      ) : null}

      {/* Mobile sticky action bar */}
      <div className="fixed inset-x-0 bottom-0 z-40 border-t border-ink/5 bg-white/95 p-3 pb-[max(0.75rem,env(safe-area-inset-bottom))] backdrop-blur lg:hidden">
        <div className="mx-auto flex max-w-xl items-center gap-2">
          <div className="min-w-0 flex-1">
            <p className="truncate text-sm font-bold text-ink">{template.name}</p>
            <p className="text-xs text-ink-soft">{premium ? "Premium" : "Free"} · {template.category}</p>
          </div>
          <div className="w-40 shrink-0">{selectButton(true)}</div>
        </div>
      </div>
      <div className="mt-6 lg:hidden">
        <SecondaryActions template={template} choice={choice} isSelected={isSelected} signedIn={viewer.signedIn} allowed={allowed} />
      </div>
      {dialog}
    </div>
  );
}

function SecondaryActions({
  template,
  choice,
  isSelected,
  signedIn,
  allowed,
}: {
  template: ResumeTemplate;
  choice: { accent: string; fontPairing: FontPairingKey; textScale: number; showPhoto: boolean };
  isSelected: boolean;
  signedIn: boolean;
  allowed: boolean;
}) {
  return (
    <div className="grid gap-2 sm:grid-cols-2">
      {allowed && signedIn ? (
        <StartCvButton
          templateSlug={template.slug}
          design={{ accent: choice.accent, pairing: choice.fontPairing as FontPairingKey, textScale: choice.textScale, showPhoto: choice.showPhoto }}
          label="Start a CV with This"
          variant="secondary"
        />
      ) : allowed ? (
        <Button href={editorHref(template, choice)} variant="secondary">
          <PenLine className="size-4" aria-hidden="true" />
          Open in Editor
        </Button>
      ) : null}
      {isSelected && signedIn ? (
        <Button href="/dashboard" variant="secondary">
          <LayoutDashboard className="size-4" aria-hidden="true" />
          Go to Dashboard
          <ArrowRight className="size-4" aria-hidden="true" />
        </Button>
      ) : null}
    </div>
  );
}
