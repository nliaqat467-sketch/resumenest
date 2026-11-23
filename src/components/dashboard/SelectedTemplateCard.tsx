import { ArrowRight, LayoutTemplate } from "lucide-react";
import { ResumePreview } from "@/components/resume/ResumePreview";
import { StartCvButton } from "@/components/dashboard/StartCvButton";
import { AccessBadge } from "@/components/templates/TemplateChoice";
import { Button } from "@/components/ui/Button";
import { fontPairings, type FontPairingKey } from "@/config/fonts";
import { getTemplateBySlug } from "@/config/templates";
import { timeAgo } from "@/lib/utils";
import type { TemplateSelection } from "@/types/dashboard";

/** The template saved to the user's account (from user_template_selections). Ready for the Phase 5 editor. */
export function SelectedTemplateCard({ selection }: { selection: TemplateSelection | null }) {
  const template = getTemplateBySlug(selection?.templateSlug);

  if (!selection || !template) {
    return (
      <section aria-labelledby="your-template" className="flex flex-col justify-between rounded-4xl bg-white p-5 shadow-card ring-1 ring-ink/5 sm:p-6">
        <div>
          <h2 id="your-template" className="type-h3 text-ink">
            Your template
          </h2>
          <p className="mt-2 text-sm text-ink-soft">You haven&apos;t chosen a template yet. Pick one and we&apos;ll keep it ready for your CV.</p>
        </div>
        <Button href="/templates" className="mt-5">
          <LayoutTemplate className="size-4" aria-hidden="true" />
          Browse Templates
        </Button>
      </section>
    );
  }

  const choice = {
    accent: selection.accent ?? template.accents[0],
    fontPairing: selection.fontPairing ?? template.pairing,
    textScale: selection.textScale,
    showPhoto: selection.showPhoto,
  };
  const fontLabel = fontPairings[(choice.fontPairing as FontPairingKey) ?? template.pairing]?.label ?? "Default";

  return (
    <section aria-labelledby="your-template" className="rounded-4xl bg-white p-5 shadow-card ring-1 ring-ink/5 sm:p-6">
      <div className="flex items-center justify-between gap-3">
        <h2 id="your-template" className="type-h3 text-ink">
          Your template
        </h2>
        <AccessBadge template={template} />
      </div>
      <div className="mt-4 flex gap-4">
        <div className="w-28 shrink-0">
          <ResumePreview
            variant={template.variant}
            accent={choice.accent}
            pairing={choice.fontPairing as FontPairingKey}
            textScale={choice.textScale}
            showPhoto={choice.showPhoto}
            className="rounded shadow-md ring-1 ring-ink/5"
          />
        </div>
        <div className="min-w-0 flex-1">
          <p className="font-display text-xl font-bold text-ink">{template.name}</p>
          <p className="text-sm text-ink-soft">{template.category}</p>
          <dl className="mt-3 space-y-1 text-xs text-ink-soft">
            <div className="flex items-center gap-2">
              <dt>Color</dt>
              <dd className="flex items-center gap-1.5 font-semibold text-ink">
                <span className="size-3 rounded-full" style={{ background: choice.accent }} aria-hidden="true" />
                {choice.accent}
              </dd>
            </div>
            <div className="flex gap-2">
              <dt>Fonts</dt>
              <dd className="font-semibold text-ink">{fontLabel}</dd>
            </div>
            <div className="flex gap-2">
              <dt>Chosen</dt>
              <dd className="font-semibold text-ink">{timeAgo(selection.selectedAt)}</dd>
            </div>
          </dl>
        </div>
      </div>
      <div className="mt-5 flex flex-wrap gap-2 [&>*]:min-w-[10rem] [&>*]:flex-1">
        <StartCvButton
          templateSlug={template.slug}
          design={{ accent: choice.accent, pairing: choice.fontPairing as FontPairingKey, textScale: choice.textScale, showPhoto: choice.showPhoto }}
          label="Start a CV"
        />
        <Button href="/templates" variant="secondary">
          Change
          <ArrowRight className="size-4" aria-hidden="true" />
        </Button>
      </div>
    </section>
  );
}
