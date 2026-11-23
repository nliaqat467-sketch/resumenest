"use client";

import Link from "next/link";
import { Check, Loader2, Sparkles, Wand2, X } from "lucide-react";
import { createContext, useContext, useState, useTransition, type ReactNode } from "react";
import { aiExperienceAction, aiImproveAction, aiSkillsAction, aiSummaryAction, type AiResult } from "@/app/ai/actions";
import { aiFeaturePlan, canUseAiFeature, type AiFeature } from "@/config/pricing";
import { cn } from "@/lib/utils";
import type { EditorAiStatus } from "@/types/dashboard";
import type { ResumeData } from "@/types/resume";

/**
 * AI helpers inside the CV editor. Each one shows the AI's suggestion as a preview;
 * nothing changes in the CV until the user taps "Use this" (and Undo still works after).
 */

const AiContext = createContext<EditorAiStatus | null>(null);

export function AiProvider({ status, children }: { status: EditorAiStatus; children: ReactNode }) {
  return <AiContext.Provider value={status}>{children}</AiContext.Provider>;
}

const useAi = () => useContext(AiContext);

const UpgradeNote = ({ needs }: { needs: "premium" | "pro" }) => (
  <>
    {needs === "pro" ? "This AI tool is part of the Pro plan." : "AI writing is part of the Premium plan."}{" "}
    <Link href={`/checkout?plan=${needs}`} className="font-semibold underline">
      Upgrade
    </Link>
    .
  </>
);

/** Runs an AI action after checking the user's plan. */
function useAiRequest<T>(feature: AiFeature) {
  const ai = useAi();
  const [pending, start] = useTransition();
  const [error, setError] = useState<ReactNode>(null);
  const [result, setResult] = useState<T | null>(null);

  const blocked: ReactNode = !ai ? null : !ai.signedIn ? (
    <>
      <Link href="/login?next=/dashboard/resumes" className="font-semibold underline">
        Log in
      </Link>{" "}
      to use AI writing.
    </>
  ) : !canUseAiFeature(ai.plan, feature) ? (
    <UpgradeNote needs={aiFeaturePlan[feature]} />
  ) : !ai.configured ? (
    "AI writing isn't switched on yet. The site owner needs to add an AI API key."
  ) : null;

  const run = (request: () => Promise<AiResult<T>>) => {
    if (blocked) {
      setError(blocked);
      return;
    }
    setError(null);
    setResult(null);
    start(async () => {
      try {
        const response = await request();
        if (response.ok && response.data) setResult(response.data);
        else if (response.code === "upgrade" && response.needs) setError(<UpgradeNote needs={response.needs} />);
        else setError(response.message ?? "AI couldn't help with this. Please try again.");
      } catch {
        setError("Connection problem. Please try again.");
      }
    });
  };
  return { run, pending, error, result, clear: () => (setResult(null), setError(null)), locked: Boolean(ai && ai.signedIn && !canUseAiFeature(ai.plan, feature)) };
}

function AiButton({ onClick, pending, label, locked, className }: { onClick: () => void; pending: boolean; label: string; locked?: boolean; className?: string }) {
  return (
    <button
      type="button"
      onClick={onClick}
      disabled={pending}
      className={cn(
        "inline-flex min-h-10 items-center gap-1.5 rounded-full bg-linear-to-r from-brand-purple/10 to-brand-pink/10 px-3.5 text-sm font-semibold text-brand-purple ring-1 ring-brand-purple/20 transition hover:from-brand-purple/15 hover:to-brand-pink/15 disabled:opacity-70",
        className,
      )}
    >
      {pending ? <Loader2 className="size-4 animate-spin" aria-hidden="true" /> : <Sparkles className="size-4" aria-hidden="true" />}
      {pending ? "Writing…" : label}
      {!pending && locked ? <span className="rounded-full bg-linear-to-r from-amber-400 to-orange-400 px-1.5 py-0.5 text-[0.6rem] font-bold uppercase text-white">Premium</span> : null}
    </button>
  );
}

function AiPanel({ title, onClose, children }: { title: string; onClose: () => void; children: ReactNode }) {
  return (
    <div role="region" aria-label={title} className="mt-2 rounded-2xl bg-white p-3 shadow-card ring-1 ring-brand-purple/20">
      <div className="mb-2 flex items-center justify-between gap-2">
        <p className="flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-brand-purple">
          <Sparkles className="size-3.5" aria-hidden="true" />
          {title}
        </p>
        <div className="flex items-center gap-1">
          <button type="button" onClick={onClose} aria-label="Close AI suggestions" className="flex size-9 items-center justify-center rounded-full text-ink-soft hover:bg-ink/5">
            <X className="size-4" aria-hidden="true" />
          </button>
        </div>
      </div>
      {children}
      <p className="mt-2 text-[0.7rem] text-ink-soft">AI can make mistakes. Check every detail is true, and replace any [placeholders] with real numbers.</p>
    </div>
  );
}

const AiError = ({ children }: { children: ReactNode }) => (
  <p role="alert" className="mt-2 rounded-2xl bg-amber-50 px-3 py-2 text-sm text-amber-900 ring-1 ring-amber-200">
    {children}
  </p>
);

/* ---------------- Summary ---------------- */
export function AiSummary({ data, onUse }: { data: ResumeData; onUse: (text: string) => void }) {
  const { run, pending, error, result, clear, locked } = useAiRequest<{ options: string[] }>("summary");
  return (
    <div className="mt-2">
      <div className="flex flex-wrap gap-2">
        <AiButton label={data.summary.trim() ? "Rewrite with AI" : "Write with AI"} locked={locked} pending={pending} onClick={() => run(() => aiSummaryAction({ cv: data }))} />
        {data.summary.trim().length > 20 ? <AiImprove text={data.summary} kind="summary" onUse={onUse} compact /> : null}
      </div>
      {error ? <AiError>{error}</AiError> : null}
      {result ? (
        <AiPanel title="Pick a summary" onClose={clear}>
          <ul className="space-y-2">
            {result.options.map((option, i) => (
              <li key={i} className="rounded-xl bg-mist/70 p-3">
                <p className="text-sm text-ink">{option}</p>
                <button
                  type="button"
                  onClick={() => {
                    onUse(option);
                    clear();
                  }}
                  className="mt-2 inline-flex min-h-9 items-center gap-1 rounded-full bg-ink px-3 text-xs font-semibold text-white"
                >
                  <Check className="size-3.5" aria-hidden="true" />
                  Use this
                </button>
              </li>
            ))}
          </ul>
        </AiPanel>
      ) : null}
    </div>
  );
}

/* ---------------- Improve any text ---------------- */
const modes = [
  { key: "improve", label: "Improve" },
  { key: "shorter", label: "Shorter" },
  { key: "fix", label: "Fix grammar" },
] as const;

export function AiImprove({ text, kind, onUse, compact = false }: { text: string; kind: "summary" | "bullet"; onUse: (text: string) => void; compact?: boolean }) {
  const { run, pending, error, result, clear } = useAiRequest<{ text: string }>("improve");
  const [open, setOpen] = useState(false);
  return (
    <div className={compact ? "contents" : "mt-1"}>
      {open ? (
        <span className="inline-flex flex-wrap items-center gap-1">
          {modes.map((mode) => (
            <button
              key={mode.key}
              type="button"
              disabled={pending}
              onClick={() => run(() => aiImproveAction({ text, mode: mode.key, kind }))}
              className="min-h-9 rounded-full bg-brand-purple/10 px-3 text-xs font-semibold text-brand-purple disabled:opacity-60"
            >
              {mode.label}
            </button>
          ))}
          {pending ? <Loader2 className="size-4 animate-spin text-brand-purple" aria-label="Writing" /> : null}
        </span>
      ) : (
        <button type="button" onClick={() => setOpen(true)} className="inline-flex min-h-9 items-center gap-1 rounded-full px-2.5 text-xs font-semibold text-brand-purple hover:bg-brand-purple/10">
          <Wand2 className="size-3.5" aria-hidden="true" />
          Improve with AI
        </button>
      )}
      {error ? <AiError>{error}</AiError> : null}
      {result ? (
        <AiPanel
          title="Suggested wording"
         
          onClose={() => {
            clear();
            setOpen(false);
          }}
        >
          <p className="rounded-xl bg-mist/70 p-3 text-sm text-ink">{result.text}</p>
          <div className="mt-2 flex gap-2">
            <button
              type="button"
              onClick={() => {
                onUse(result.text);
                clear();
                setOpen(false);
              }}
              className="inline-flex min-h-9 items-center gap-1 rounded-full bg-ink px-3 text-xs font-semibold text-white"
            >
              <Check className="size-3.5" aria-hidden="true" />
              Use this
            </button>
            <button type="button" onClick={clear} className="min-h-9 rounded-full px-3 text-xs font-semibold text-ink-soft hover:bg-ink/5">
              Keep mine
            </button>
          </div>
        </AiPanel>
      ) : null}
    </div>
  );
}

/* ---------------- Experience bullets ---------------- */
export function AiBullets({
  job,
  targetTitle,
  onReplace,
  onAdd,
}: {
  job: ResumeData["experience"][number];
  targetTitle: string;
  onReplace: (bullets: string[]) => void;
  onAdd: (bullets: string[]) => void;
}) {
  const { run, pending, error, result, clear, locked } = useAiRequest<{ bullets: string[] }>("experience");
  const [notes, setNotes] = useState("");
  const [showNotes, setShowNotes] = useState(false);
  const generate = () => run(() => aiExperienceAction({ role: job.role, company: job.company, bullets: job.bullets, notes, targetTitle }));
  return (
    <div className="mt-2">
      <div className="flex flex-wrap items-center gap-2">
        <AiButton label="Write achievements" locked={locked} pending={pending} onClick={generate} />
        <button type="button" onClick={() => setShowNotes((v) => !v)} className="min-h-9 rounded-full px-2.5 text-xs font-semibold text-ink-soft hover:bg-ink/5">
          {showNotes ? "Hide notes" : "Add notes for AI"}
        </button>
      </div>
      {showNotes ? (
        <label className="mt-2 block">
          <span className="sr-only">Notes about this job for AI</span>
          <textarea
            value={notes}
            onChange={(event) => setNotes(event.target.value)}
            rows={3}
            maxLength={1500}
            placeholder="In your own words: what you did, tools you used, results (numbers help)…"
            className="w-full rounded-2xl border border-ink/10 bg-white px-3.5 py-2.5 text-base text-ink outline-none focus:border-brand-purple/50 focus:ring-4 focus:ring-brand-purple/10"
          />
        </label>
      ) : null}
      {error ? <AiError>{error}</AiError> : null}
      {result ? (
        <AiPanel title="Suggested achievements" onClose={clear}>
          <ul className="list-disc space-y-1 rounded-xl bg-mist/70 py-3 pl-7 pr-3 text-sm text-ink">
            {result.bullets.map((bullet, i) => (
              <li key={i}>{bullet}</li>
            ))}
          </ul>
          <div className="mt-2 flex flex-wrap gap-2">
            <button
              type="button"
              onClick={() => {
                onReplace(result.bullets);
                clear();
              }}
              className="inline-flex min-h-9 items-center gap-1 rounded-full bg-ink px-3 text-xs font-semibold text-white"
            >
              <Check className="size-3.5" aria-hidden="true" />
              Replace achievements
            </button>
            <button
              type="button"
              onClick={() => {
                onAdd(result.bullets);
                clear();
              }}
              className="min-h-9 rounded-full bg-mist px-3 text-xs font-semibold text-ink"
            >
              Add below mine
            </button>
          </div>
        </AiPanel>
      ) : null}
    </div>
  );
}

/* ---------------- Skills ---------------- */
export function AiSkills({ data, onAdd }: { data: ResumeData; onAdd: (skill: string) => void }) {
  const { run, pending, error, result, clear, locked } = useAiRequest<{ skills: string[] }>("skills");
  const [added, setAdded] = useState<string[]>([]);
  const remaining = result?.skills.filter((skill) => !added.includes(skill)) ?? [];
  return (
    <div className="mt-3">
      <AiButton
        label="Suggest skills"
        locked={locked}
        pending={pending}
        onClick={() => {
          setAdded([]);
          run(() => aiSkillsAction({ cv: data }));
        }}
      />
      {error ? <AiError>{error}</AiError> : null}
      {result ? (
        <AiPanel title="Skills you may have" onClose={clear}>
          <p className="mb-2 text-xs text-ink-soft">Only add skills you really have.</p>
          <div className="flex flex-wrap gap-1.5">
            {remaining.map((skill) => (
              <button
                key={skill}
                type="button"
                onClick={() => {
                  onAdd(skill);
                  setAdded((list) => [...list, skill]);
                }}
                className="min-h-9 rounded-full bg-brand-purple/10 px-3 text-xs font-semibold text-brand-purple hover:bg-brand-purple/15"
              >
                + {skill}
              </button>
            ))}
            {!remaining.length ? <span className="text-sm text-ink-soft">All suggestions added.</span> : null}
          </div>
        </AiPanel>
      ) : null}
    </div>
  );
}
