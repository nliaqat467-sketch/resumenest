"use client";

import { useLayoutEffect, useRef, useState, type CSSProperties } from "react";
import { RenderContext, type RenderState } from "@/components/resume/blocks";
import { useResumeEdit } from "@/components/resume/ResumeEditContext";
import { layoutRegistry } from "@/components/resume/layouts";
import { fontPairings, type FontPairingKey } from "@/config/fonts";
import { sampleFor } from "@/config/sample-resume";
import { getTemplateByVariant } from "@/config/templates";
import { cn } from "@/lib/utils";
import type { PhotoShape, ResumeData, SampleDataset, TemplateVariant } from "@/types/resume";

/**
 * A4 resume renderer. Layouts are registered in ./layouts/index.ts.
 *
 * Everything is sized in `cqw` (1% of the preview's own width), so the same
 * component works as a 90px thumbnail, a large live editor or a printed A4 page.
 * Wrap it in <ResumeEditContext.Provider> to make every text editable in place.
 * Layouts live in ./layouts/core.tsx and ./layouts/extra.tsx; shared pieces in ./blocks.tsx.
 */


export interface ResumePreviewProps {
  variant: TemplateVariant;
  accent: string;
  /** Demo CV to show when no data is passed. Defaults to the template's own dataset. */
  dataset?: SampleDataset;
  data?: ResumeData;
  pairing?: FontPairingKey;
  photoShape?: PhotoShape;
  showPhoto?: boolean;
  /** Body text size multiplier (0.9 small, 1 standard, 1.1 large). */
  textScale?: number;
  /** Shrink the text a little (down to minScale × textScale) if the CV is longer than one A4 page. Used for the PDF copy. */
  fitToPage?: boolean;
  minScale?: number;
  /** Reports the result after fitting: fits on one page, remaining overflow (0.12 = 12%), and the text scale used. */
  onFit?: (info: { fits: boolean; overflow: number; scale: number }) => void;
  id?: string;
  className?: string;
}

/** How far the CV's text runs past the bottom of the page (0 = fits). Decorations and hidden helper text are ignored. */
export function measureOverflow(page: HTMLElement): number {
  const box = page.getBoundingClientRect();
  if (!box.height) return 0;
  let bottom = box.top;
  for (const el of page.querySelectorAll<HTMLElement>("*")) {
    const within = (selector: string) => {
      const match = el.closest(selector);
      return Boolean(match && page.contains(match));
    };
    if (within(".sr-only") || within('[class*="print:hidden"]')) continue; // screen-reader text, editor-only buttons
    if (![...el.childNodes].some((n) => n.nodeType === 3 && (n.textContent ?? "").trim().length > 1)) continue;
    const hidden = el.closest("[aria-hidden=true]");
    if (hidden && hidden !== page && (hidden.textContent ?? "").trim().length < 40) continue; // decorative watermark
    const r = el.getBoundingClientRect();
    if (r.height > 0) bottom = Math.max(bottom, r.bottom);
  }
  // Keep a small safety gap above the page edge (text touching the edge looks cut off in print).
  return Math.max(0, (bottom - (box.bottom - 4)) / box.height);
}

export function ResumePreview({
  variant,
  accent,
  dataset,
  data,
  pairing,
  photoShape,
  showPhoto,
  textScale = 1,
  fitToPage = false,
  minScale = 0.85,
  onFit,
  id,
  className,
}: ResumePreviewProps) {
  const ref = useRef<HTMLDivElement>(null);
  const [scale, setScale] = useState(textScale);
  // Start again from the chosen size only when the user changes it (adjusting state during render, not in an effect,
  // so it can't undo the fit steps below).
  const [chosen, setChosen] = useState(textScale);
  if (chosen !== textScale) {
    setChosen(textScale);
    setScale(textScale);
  }
  const edit = useResumeEdit();
  const template = getTemplateByVariant(variant);
  const d = data ?? sampleFor(dataset ?? template?.dataset ?? "professional");
  const fonts = fontPairings[pairing ?? template?.pairing ?? "clean"];
  const Layout = layoutRegistry[variant];
  const state: RenderState = {
    d,
    accent,
    shape: photoShape ?? template?.photoShape ?? "circle",
    showPhoto: (showPhoto ?? true) && (template?.supportsPhoto ?? true),
  };

  // Fonts load lazily: when one finishes, the text may take more room, so fit again from the chosen size.
  const [, setFontTick] = useState(0);
  const measuring = fitToPage || Boolean(onFit);
  useLayoutEffect(() => {
    if (!measuring || typeof document === "undefined" || !document.fonts) return;
    const refit = () => {
      setScale(textScale);
      setFontTick((t) => t + 1);
    };
    document.fonts.addEventListener("loadingdone", refit);
    void document.fonts.ready.then(refit);
    return () => document.fonts.removeEventListener("loadingdone", refit);
  }, [measuring, textScale]);

  // Measure after every render: report the fit, and (for the PDF copy) step the text size down until it fits.
  useLayoutEffect(() => {
    const page = ref.current;
    if (!page || (!fitToPage && !onFit)) return;
    const overflow = measureOverflow(page);
    if (fitToPage && overflow > 0.002 && scale > textScale * minScale + 0.001) {
      setScale((s) => Math.max(textScale * minScale, Math.round((s - 0.025) * 1000) / 1000));
      return;
    }
    onFit?.({ fits: overflow <= 0.002, overflow, scale });
  });

  return (
    <div
      id={id}
      aria-hidden={edit?.editable ? undefined : true}
      className={cn("relative w-full overflow-hidden bg-white", edit?.editable ? "select-text" : "select-none", className)}
      style={
        {
          aspectRatio: "210 / 297",
          containerType: "inline-size",
          fontFamily: fonts.body,
          "--rh": fonts.heading,
          "--ts": scale,
        } as CSSProperties
      }
      ref={ref}
    >
      <RenderContext.Provider value={state}>
        <Layout />
      </RenderContext.Provider>
    </div>
  );
}
