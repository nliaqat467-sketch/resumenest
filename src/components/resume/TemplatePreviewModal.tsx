"use client";

import { AnimatePresence, motion } from "framer-motion";
import { X } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { AccentSwatches } from "@/components/resume/TemplateCard";
import { ResumePreview } from "@/components/resume/ResumePreview";
import { Button } from "@/components/ui/Button";
import type { ResumeTemplate } from "@/types/resume";

interface TemplatePreviewModalProps {
  template: ResumeTemplate | null;
  accentIndex: number;
  onAccentChange: (index: number) => void;
  onClose: () => void;
}

export function TemplatePreviewModal({ template, accentIndex, onAccentChange, onClose }: TemplatePreviewModalProps) {
  const closeRef = useRef<HTMLButtonElement>(null);
  const isOpen = template !== null;
  // Render into <body> so the modal always sits above the fixed navbar.
  const [mounted, setMounted] = useState(false);
  useEffect(() => setMounted(true), []);

  useEffect(() => {
    if (!isOpen) return;
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    closeRef.current?.focus();
    const onKey = (event: KeyboardEvent) => {
      if (event.key === "Escape") onClose();
    };
    window.addEventListener("keydown", onKey);
    return () => {
      document.body.style.overflow = previousOverflow;
      window.removeEventListener("keydown", onKey);
    };
  }, [isOpen, onClose]);

  if (!mounted) return null;

  return createPortal(
    <AnimatePresence>
      {template ? (
        <motion.div
          key="template-modal"
          className="fixed inset-0 z-[60] flex items-center justify-center p-3 sm:p-6"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.2 }}
        >
          <button
            type="button"
            aria-label="Close preview"
            tabIndex={-1}
            onClick={onClose}
            className="absolute inset-0 cursor-default bg-night/70 backdrop-blur-sm"
          />
          <motion.div
            role="dialog"
            aria-modal="true"
            aria-label={`${template.name} template preview`}
            initial={{ opacity: 0, y: 24, scale: 0.97 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 24, scale: 0.97 }}
            transition={{ duration: 0.25, ease: [0.22, 1, 0.36, 1] }}
            className="relative flex max-h-[94dvh] w-full max-w-4xl flex-col overflow-hidden rounded-3xl bg-white shadow-2xl md:flex-row"
          >
            <div className="flex flex-1 items-center justify-center overflow-hidden bg-linear-to-br from-brand-purple/15 via-brand-blue/10 to-brand-pink/15 p-4 sm:p-8">
              <div style={{ width: "min(100%, calc((100dvh - 19rem) * 0.7071))", minWidth: "12rem" }}>
                <ResumePreview
                  variant={template.variant}
                  accent={template.accents[accentIndex] ?? template.accents[0]}
                  dataset={template.dataset}
                  className="rounded-md shadow-[0_30px_60px_-20px_rgba(40,24,120,0.5)]"
                />
              </div>
            </div>

            <div className="flex shrink-0 flex-col gap-4 p-5 sm:p-7 md:w-72">
              <div className="flex items-start justify-between gap-3">
                <div>
                  <span className="rounded-full bg-brand-purple/10 px-2.5 py-0.5 text-xs font-semibold text-brand-purple">
                    {template.category}
                  </span>
                  <h3 className="mt-2 font-display text-2xl font-bold text-ink">{template.name}</h3>
                </div>
                <button
                  ref={closeRef}
                  type="button"
                  aria-label="Close preview"
                  onClick={onClose}
                  className="flex size-11 shrink-0 items-center justify-center rounded-full text-ink transition hover:bg-ink/5"
                >
                  <X className="size-5" />
                </button>
              </div>
              <p className="hidden text-sm leading-relaxed text-ink-soft sm:block">{template.description}</p>
              <div>
                <p className="mb-1 text-xs font-semibold uppercase tracking-wider text-ink-soft">Color</p>
                <div className="-ml-1">
                  <AccentSwatches
                    accents={template.accents}
                    activeIndex={accentIndex}
                    onChange={onAccentChange}
                    size="lg"
                  />
                </div>
              </div>
              <Button href={`/templates/${template.slug}`} className="mt-auto w-full">
                Use This Template
              </Button>
              <p className="text-center text-xs text-ink-soft">Demo content: fictional sample CV.</p>
            </div>
          </motion.div>
        </motion.div>
      ) : null}
    </AnimatePresence>,
    document.body,
  );
}
