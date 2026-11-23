"use client";

import { AnimatePresence, motion, useReducedMotion } from "framer-motion";
import { ArrowLeft, ArrowRight, BriefcaseBusiness, Check, GraduationCap, Laptop, Rocket, Shuffle, Sparkles, type LucideIcon } from "lucide-react";
import { useActionState, useState } from "react";
import { completeOnboardingAction } from "@/app/onboarding/actions";
import { FormMessage } from "@/components/auth/AuthFields";
import { ResumePreview } from "@/components/resume/ResumePreview";
import { Button } from "@/components/ui/Button";
import { Input } from "@/components/ui/Input";
import { getTemplateBySlug } from "@/config/templates";
import { initialActionState } from "@/lib/flash-shared";
import { cn } from "@/lib/utils";
import type { CareerLevel, CvStyle } from "@/types/database";

const levels: { value: CareerLevel; label: string; hint: string; icon: LucideIcon }[] = [
  { value: "student", label: "Student", hint: "Still studying", icon: GraduationCap },
  { value: "fresh_graduate", label: "Fresh Graduate", hint: "Recently finished studies", icon: Rocket },
  { value: "experienced", label: "Experienced Professional", hint: "Several years of work", icon: BriefcaseBusiness },
  { value: "freelancer", label: "Freelancer", hint: "Independent or contract work", icon: Laptop },
  { value: "career_changer", label: "Career Changer", hint: "Moving to a new field", icon: Shuffle },
];

const styles: { value: CvStyle; label: string; template: string }[] = [
  { value: "modern", label: "Modern", template: "aurora" },
  { value: "minimalist", label: "Minimalist", template: "mono" },
  { value: "creative", label: "Creative", template: "prism" },
  { value: "corporate", label: "Corporate", template: "meridian" },
  { value: "executive", label: "Executive", template: "sovereign" },
];

const jobSuggestions = ["Software Engineer", "Graphic Designer", "Accountant", "Marketing Manager", "Teacher", "Nurse", "Data Analyst", "Sales Executive"];

const TOTAL = 5;

export function OnboardingFlow({ firstName }: { firstName: string }) {
  const [step, setStep] = useState(1);
  const [direction, setDirection] = useState(1);
  const [careerLevel, setCareerLevel] = useState<CareerLevel | "">("");
  const [jobTitle, setJobTitle] = useState("");
  const [cvStyle, setCvStyle] = useState<CvStyle | "">("");
  const [state, action, pending] = useActionState(completeOnboardingAction, initialActionState);
  const reduceMotion = useReducedMotion();

  const go = (to: number) => {
    setDirection(to > step ? 1 : -1);
    setStep(Math.min(TOTAL, Math.max(1, to)));
  };

  return (
    <div className="mx-auto w-full max-w-2xl">
      {/* Progress */}
      <div className="mb-6 flex items-center gap-3" aria-label={`Step ${step} of ${TOTAL}`}>
        <div className="flex flex-1 gap-1.5">
          {Array.from({ length: TOTAL }, (_, index) => (
            <span key={index} className={cn("h-1.5 flex-1 rounded-full transition-colors duration-500", index < step ? "bg-brand-gradient" : "bg-ink/10")} />
          ))}
        </div>
        <span className="text-xs font-semibold text-ink-soft">
          {step}/{TOTAL}
        </span>
      </div>

      <div className="relative overflow-hidden rounded-4xl bg-white p-6 shadow-lift ring-1 ring-ink/5 sm:p-10">
        {state.message ? <FormMessage tone="error">{state.message}</FormMessage> : null}

        <AnimatePresence mode="wait" initial={false} custom={direction}>
          <motion.div
            key={step}
            custom={direction}
            initial={reduceMotion ? false : { opacity: 0, x: direction * 30 }}
            animate={{ opacity: 1, x: 0 }}
            exit={reduceMotion ? { opacity: 0 } : { opacity: 0, x: direction * -30 }}
            transition={{ duration: 0.28, ease: [0.22, 1, 0.36, 1] }}
          >
            {step === 1 ? (
              <div className="text-center">
                <span className="mx-auto flex size-16 items-center justify-center rounded-3xl bg-brand-gradient text-white shadow-glow">
                  <Sparkles className="size-8" aria-hidden="true" />
                </span>
                <h1 className="type-h2 mt-6 text-ink">
                  Welcome to ResumeNest, <span className="text-gradient">{firstName}</span>!
                </h1>
                <p className="type-lead mx-auto mt-3 max-w-md text-ink-soft">
                  Answer three quick questions so we can tailor templates and tips to you. It takes under a minute, and every question is optional.
                </p>
              </div>
            ) : null}

            {step === 2 ? (
              <fieldset>
                <legend className="type-h3 text-ink">Where are you in your career?</legend>
                <p className="mt-1 text-sm text-ink-soft">This helps us suggest the right sections and wording.</p>
                <div className="mt-5 grid gap-2.5 sm:grid-cols-2">
                  {levels.map(({ value, label, hint, icon: Icon }) => {
                    const active = careerLevel === value;
                    return (
                      <label
                        key={value}
                        className={cn(
                          "flex min-h-16 cursor-pointer items-center gap-3 rounded-2xl p-3.5 ring-1 transition",
                          active ? "bg-brand-purple/5 ring-2 ring-brand-purple" : "ring-ink/10 hover:ring-brand-purple/40",
                        )}
                      >
                        <input type="radio" name="careerLevelChoice" value={value} checked={active} onChange={() => setCareerLevel(value)} className="sr-only" />
                        <span className={cn("flex size-11 shrink-0 items-center justify-center rounded-xl", active ? "bg-brand-gradient text-white" : "bg-mist text-brand-purple")}>
                          <Icon className="size-5" aria-hidden="true" />
                        </span>
                        <span className="min-w-0 flex-1">
                          <span className="block text-sm font-semibold text-ink">{label}</span>
                          <span className="block text-xs text-ink-soft">{hint}</span>
                        </span>
                        {active ? <Check className="size-5 text-brand-purple" aria-hidden="true" /> : null}
                      </label>
                    );
                  })}
                </div>
              </fieldset>
            ) : null}

            {step === 3 ? (
              <div>
                <label htmlFor="targetJobTitle" className="type-h3 block text-ink">
                  What job are you aiming for?
                </label>
                <p className="mt-1 text-sm text-ink-soft">Your target job title or profession.</p>
                <Input
                  id="targetJobTitle"
                  className="mt-5"
                  value={jobTitle}
                  maxLength={120}
                  onChange={(event) => setJobTitle(event.target.value)}
                  placeholder="e.g. Frontend Developer"
                  icon={<BriefcaseBusiness className="size-5" />}
                />
                <div className="mt-4 flex flex-wrap gap-2">
                  {jobSuggestions.map((suggestion) => (
                    <button
                      key={suggestion}
                      type="button"
                      onClick={() => setJobTitle(suggestion)}
                      className={cn(
                        "min-h-9 rounded-full px-3.5 text-xs font-semibold transition",
                        jobTitle === suggestion ? "bg-ink text-white" : "bg-mist text-ink-soft hover:text-ink",
                      )}
                    >
                      {suggestion}
                    </button>
                  ))}
                </div>
              </div>
            ) : null}

            {step === 4 ? (
              <fieldset>
                <legend className="type-h3 text-ink">Which CV style do you like?</legend>
                <p className="mt-1 text-sm text-ink-soft">We&apos;ll show matching templates first. You can always switch later.</p>
                <div className="mt-5 grid grid-cols-3 gap-2.5 sm:grid-cols-5">
                  {styles.map((option) => {
                    const template = getTemplateBySlug(option.template)!;
                    const active = cvStyle === option.value;
                    return (
                      <label key={option.value} className={cn("cursor-pointer rounded-2xl p-1.5 transition", active ? "bg-brand-purple/10 ring-2 ring-brand-purple" : "ring-1 ring-ink/10 hover:ring-brand-purple/40")}>
                        <input type="radio" name="cvStyleChoice" value={option.value} checked={active} onChange={() => setCvStyle(option.value)} className="sr-only" />
                        <ResumePreview variant={template.variant} accent={template.accents[0]} className="rounded-md shadow ring-1 ring-ink/5" />
                        <span className="mt-1.5 block text-center text-xs font-semibold text-ink">{option.label}</span>
                      </label>
                    );
                  })}
                </div>
              </fieldset>
            ) : null}

            {step === 5 ? (
              <div className="text-center">
                <span className="mx-auto flex size-16 items-center justify-center rounded-full bg-emerald-50 text-success">
                  <Check className="size-8" strokeWidth={3} aria-hidden="true" />
                </span>
                <h2 className="type-h2 mt-6 text-ink">You&apos;re all set!</h2>
                <dl className="mx-auto mt-5 max-w-sm space-y-2 rounded-2xl bg-mist p-4 text-left text-sm">
                  <div className="flex justify-between gap-3">
                    <dt className="text-ink-soft">Career level</dt>
                    <dd className="font-semibold text-ink">{levels.find((level) => level.value === careerLevel)?.label ?? "Skipped"}</dd>
                  </div>
                  <div className="flex justify-between gap-3">
                    <dt className="text-ink-soft">Target job</dt>
                    <dd className="truncate font-semibold text-ink">{jobTitle.trim() || "Skipped"}</dd>
                  </div>
                  <div className="flex justify-between gap-3">
                    <dt className="text-ink-soft">CV style</dt>
                    <dd className="font-semibold text-ink">{styles.find((option) => option.value === cvStyle)?.label ?? "Skipped"}</dd>
                  </div>
                </dl>
              </div>
            ) : null}
          </motion.div>
        </AnimatePresence>

        {/* Navigation */}
        <form action={action} className="mt-8 flex flex-col-reverse gap-3 sm:flex-row sm:items-center sm:justify-between">
          <input type="hidden" name="careerLevel" value={careerLevel} />
          <input type="hidden" name="targetJobTitle" value={jobTitle} />
          <input type="hidden" name="cvStyle" value={cvStyle} />

          {step > 1 ? (
            <Button key="back" variant="ghost" onClick={() => go(step - 1)} disabled={pending}>
              <ArrowLeft className="size-4" aria-hidden="true" />
              Back
            </Button>
          ) : (
            <Button key="skip-setup" type="submit" variant="ghost" disabled={pending}>
              Skip setup
            </Button>
          )}

          <div className="flex flex-col-reverse gap-2 sm:flex-row">
            {step > 1 && step < TOTAL ? (
              <Button variant="outline" onClick={() => go(step + 1)}>
                Skip question
              </Button>
            ) : null}
            {/* Distinct keys: React must not reuse the "Continue" button as the submit button mid-click. */}
            {step < TOTAL ? (
              <Button key="next" onClick={() => go(step + 1)}>
                {step === 1 ? "Let's go" : "Continue"}
                <ArrowRight className="size-4" aria-hidden="true" />
              </Button>
            ) : (
              <Button key="submit" type="submit" loading={pending}>
                {pending ? "Saving…" : "Open My Dashboard"}
                {!pending ? <ArrowRight className="size-4" aria-hidden="true" /> : null}
              </Button>
            )}
          </div>
        </form>
      </div>
    </div>
  );
}
