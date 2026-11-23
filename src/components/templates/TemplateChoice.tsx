"use client";

import Link from "next/link";
import { AnimatePresence, motion } from "framer-motion";
import { Crown, LogIn, PenLine, Sparkles, UserPlus, X } from "lucide-react";
import { useCallback, useEffect, useState, useTransition } from "react";
import { createPortal } from "react-dom";
import { selectTemplateAction, type TemplateChoice } from "@/app/templates/actions";
import { Button } from "@/components/ui/Button";
import { toast } from "@/components/ui/Toaster";
import { canUseTemplate, isPremiumTemplate } from "@/config/templates";
import { cn } from "@/lib/utils";
import type { LibraryViewer } from "@/types/dashboard";
import type { ResumeTemplate } from "@/types/resume";

/* ------------------------------------------------------------------ */
/* Labels                                                             */
/* ------------------------------------------------------------------ */
export function AccessBadge({ template, className }: { template: ResumeTemplate; className?: string }) {
  const premium = isPremiumTemplate(template);
  return (
    <span
      className={cn(
        "inline-flex items-center gap-1 rounded-full px-2.5 py-1 text-[0.68rem] font-bold uppercase tracking-wider",
        premium ? "bg-linear-to-r from-amber-400 to-orange-400 text-white shadow-sm" : "bg-emerald-50 text-emerald-700 ring-1 ring-emerald-200",
        className,
      )}
    >
      {premium ? <Crown className="size-3" aria-hidden="true" /> : null}
      {premium ? "Premium" : "Free"}
    </span>
  );
}

/** Builds the editor link that carries the chosen style into /builder. */
export function editorHref(template: ResumeTemplate, choice?: Partial<TemplateChoice>) {
  const params = new URLSearchParams({ template: template.slug });
  if (choice?.accent) params.set("accent", choice.accent);
  if (choice?.fontPairing) params.set("font", choice.fontPairing);
  if (choice?.textScale && choice.textScale !== 1) params.set("size", String(choice.textScale));
  if (choice?.showPhoto === false) params.set("photo", "0");
  return `/builder?${params.toString()}`;
}

/* ------------------------------------------------------------------ */
/* Selection logic                                                    */
/* ------------------------------------------------------------------ */
type Prompt = { kind: "auth" | "premium"; template: ResumeTemplate; choice?: Partial<TemplateChoice> } | null;

/**
 * Handles "Select Template" everywhere:
 *  visitor → sign-up / log-in prompt (choice is kept through sign-up)
 *  free plan + premium → upgrade prompt (no payment is taken or implied)
 *  allowed → saved to the account (server checks again, database enforces it)
 */
export function useTemplateSelection(viewer: LibraryViewer) {
  const [prompt, setPrompt] = useState<Prompt>(null);
  const [selectedSlug, setSelectedSlug] = useState<string | null>(viewer.selection?.templateSlug ?? null);
  const [pending, startTransition] = useTransition();

  const select = useCallback(
    (template: ResumeTemplate, choice: Partial<TemplateChoice> = {}) => {
      if (!viewer.signedIn) {
        setPrompt({ kind: isPremiumTemplate(template) ? "premium" : "auth", template, choice });
        return;
      }
      if (!canUseTemplate(template, viewer.plan)) {
        setPrompt({ kind: "premium", template, choice });
        return;
      }
      startTransition(async () => {
        const result = await selectTemplateAction({ slug: template.slug, ...choice });
        if (result.ok) {
          setSelectedSlug(template.slug);
          toast.success(result.message ?? "Template selected.");
        } else if (result.code === "auth_required") setPrompt({ kind: "auth", template, choice });
        else if (result.code === "premium_required") setPrompt({ kind: "premium", template, choice });
        else toast.error(result.message ?? "Something went wrong.");
      });
    },
    [viewer.plan, viewer.signedIn],
  );

  const dialog = <ChoicePrompt prompt={prompt} signedIn={viewer.signedIn} onClose={() => setPrompt(null)} />;
  return { select, selectedSlug, pending, dialog };
}

/* ------------------------------------------------------------------ */
/* Prompts                                                            */
/* ------------------------------------------------------------------ */
function ChoicePrompt({ prompt, signedIn, onClose }: { prompt: Prompt; signedIn: boolean; onClose: () => void }) {
  const [mounted, setMounted] = useState(false);
  useEffect(() => setMounted(true), []);
  useEffect(() => {
    if (!prompt) return;
    const onKey = (event: KeyboardEvent) => event.key === "Escape" && onClose();
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [prompt, onClose]);
  if (!mounted) return null;

  const template = prompt?.template;
  const intentPath = template ? `/templates/${template.slug}?intent=select` : "/templates";

  return createPortal(
    <AnimatePresence>
      {prompt && template ? (
        <motion.div className="fixed inset-0 z-[90] flex items-end justify-center p-3 sm:items-center" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}>
          <button type="button" tabIndex={-1} aria-label="Close" onClick={onClose} className="absolute inset-0 cursor-default bg-night/60 backdrop-blur-sm" />
          <motion.div
            role="dialog"
            aria-modal="true"
            aria-labelledby="choice-title"
            initial={{ y: 24, opacity: 0 }}
            animate={{ y: 0, opacity: 1 }}
            exit={{ y: 24, opacity: 0 }}
            className="relative w-full max-w-md overflow-hidden rounded-4xl bg-white shadow-2xl"
          >
            <button type="button" onClick={onClose} aria-label="Close" className="absolute right-3 top-3 z-10 flex size-10 items-center justify-center rounded-full text-ink-soft hover:bg-ink/5">
              <X className="size-5" />
            </button>

            {prompt.kind === "premium" ? (
              <>
                <div className="relative bg-linear-to-br from-amber-400 via-orange-400 to-brand-pink p-6 text-white">
                  <Crown className="size-9" aria-hidden="true" />
                  <h2 id="choice-title" className="type-h3 mt-3">
                    {template.name} is a Premium template
                  </h2>
                  <p className="mt-1 text-sm text-white/85">Premium unlocks every design in the library.</p>
                </div>
                <div className="p-6">
                  <ul className="space-y-2 text-sm text-ink">
                    {["All premium templates, including this one", "Full AI writing tools", "Unlimited resumes"].map((item) => (
                      <li key={item} className="flex items-center gap-2">
                        <Sparkles className="size-4 text-brand-purple" aria-hidden="true" />
                        {item}
                      </li>
                    ))}
                  </ul>
                  <p className="mt-4 rounded-2xl bg-amber-50 p-3 text-xs leading-relaxed text-amber-900 ring-1 ring-amber-200">
                    Upgrade to Premium to use every premium template. You can keep previewing this one for free.
                  </p>
                  <div className="mt-5 grid gap-2">
                    <Button href={signedIn ? "/checkout?plan=premium" : "/pricing"}>{signedIn ? "Upgrade to Premium" : "See Premium Plans"}</Button>
                    {!signedIn ? (
                      <Button href={`/register?template=${template.slug}`} variant="secondary">
                        <UserPlus className="size-4" aria-hidden="true" />
                        Create a Free Account
                      </Button>
                    ) : null}
                    <Button href="/templates?access=free" variant="ghost" onClick={onClose}>
                      Browse Free Templates
                    </Button>
                  </div>
                </div>
              </>
            ) : (
              <div className="p-6">
                <span className="flex size-12 items-center justify-center rounded-2xl bg-brand-gradient text-white shadow-glow">
                  <UserPlus className="size-6" aria-hidden="true" />
                </span>
                <h2 id="choice-title" className="type-h3 mt-4 text-ink">
                  Save {template.name} to your account
                </h2>
                <p className="mt-2 text-sm leading-relaxed text-ink-soft">
                  Create a free account or log in and we&apos;ll keep this template ready for your CV. Your choice is remembered through sign-up.
                </p>
                <div className="mt-5 grid gap-2">
                  <Button href={`/register?template=${template.slug}`}>
                    <UserPlus className="size-4" aria-hidden="true" />
                    Create Free Account
                  </Button>
                  <Button href={`/login?next=${encodeURIComponent(intentPath)}`} variant="secondary">
                    <LogIn className="size-4" aria-hidden="true" />
                    Log In
                  </Button>
                </div>
                <p className="mt-4 text-center text-xs text-ink-soft">
                  Just exploring?{" "}
                  <Link href={editorHref(template, prompt.choice)} className="inline-flex min-h-9 items-center gap-1 font-semibold text-brand-purple hover:underline">
                    <PenLine className="size-3.5" aria-hidden="true" />
                    Try it in the editor without an account
                  </Link>
                </p>
              </div>
            )}
          </motion.div>
        </motion.div>
      ) : null}
    </AnimatePresence>,
    document.body,
  );
}
