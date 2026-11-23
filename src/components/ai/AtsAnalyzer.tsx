"use client";

import Link from "next/link";
import { CheckCircle2, CircleAlert, CircleX, PenLine, Sparkles } from "lucide-react";
import { useMemo, useState, useTransition } from "react";
import { aiAtsReviewAction } from "@/app/ai/actions";
import { AiSetupNotice, PlanChip, PlanRequired, FieldLabel, NoCvs, aiDisclaimer, inputClass } from "@/components/ai/shared";
import { Button } from "@/components/ui/Button";
import { canUseAiFeature } from "@/config/pricing";
import { getAnyTemplateBySlug, getTemplateBySlug } from "@/config/templates";
import { analyzeResume, type CheckStatus } from "@/lib/ats/analyze";
import { cn } from "@/lib/utils";
import type { AiStatus, CloudResume } from "@/types/dashboard";

const statusIcon: Record<CheckStatus, { icon: typeof CheckCircle2; className: string; label: string }> = {
  pass: { icon: CheckCircle2, className: "text-success", label: "Good" },
  warn: { icon: CircleAlert, className: "text-amber-500", label: "Could be better" },
  fail: { icon: CircleX, className: "text-danger", label: "Needs work" },
};

function ScoreRing({ score }: { score: number }) {
  const r = 52;
  const c = 2 * Math.PI * r;
  const color = score >= 75 ? "#16a34a" : score >= 50 ? "#f59e0b" : "#dc2626";
  return (
    <div className="relative size-36 shrink-0" role="img" aria-label={`ATS score ${score} out of 100`}>
      <svg viewBox="0 0 120 120" className="size-full -rotate-90">
        <circle cx="60" cy="60" r={r} fill="none" stroke="currentColor" strokeWidth="10" className="text-ink/8" />
        <circle cx="60" cy="60" r={r} fill="none" stroke={color} strokeWidth="10" strokeLinecap="round" strokeDasharray={c} strokeDashoffset={c * (1 - score / 100)} className="transition-[stroke-dashoffset] duration-700" />
      </svg>
      <span className="absolute inset-0 flex flex-col items-center justify-center">
        <span className="font-display text-4xl font-bold text-ink" data-testid="ats-score">
          {score}
        </span>
        <span className="text-xs text-ink-soft">out of 100</span>
      </span>
    </div>
  );
}

export function AtsAnalyzer({ status, resumes }: { status: AiStatus; resumes: CloudResume[] }) {
  const [resumeId, setResumeId] = useState(resumes[0]?.id ?? "");
  const [jobDescription, setJobDescription] = useState("");
  const allowed = canUseAiFeature(status.plan, "ats_review");
  const [suggestions, setSuggestions] = useState<{ title: string; detail: string }[] | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [pending, start] = useTransition();

  const resume = resumes.find((r) => r.id === resumeId) ?? null;
  const report = useMemo(() => (resume ? analyzeResume(resume.doc.data, getAnyTemplateBySlug(resume.doc.design.templateSlug), jobDescription) : null), [resume, jobDescription]);

  if (!resumes.length) return <NoCvs action="check it" />;

  const askAi = () => {
    setError(null);
    start(async () => {
      const result = await aiAtsReviewAction({ resumeId, jobDescription, missing: report?.keywords?.missing ?? [] });
      if (result.ok && result.data) setSuggestions(result.data.suggestions);
      else setError(result.message ?? "Something went wrong.");
    });
  };

  return (
    <div className="grid gap-6 lg:grid-cols-[minmax(0,22rem)_minmax(0,1fr)]">
      <section aria-label="What to check" className="space-y-4 self-start rounded-4xl bg-white p-5 shadow-card ring-1 ring-ink/5 sm:p-6">
        <FieldLabel label="CV to check">
          <select
            value={resumeId}
            onChange={(e) => {
              setResumeId(e.target.value);
              setSuggestions(null);
            }}
            className={inputClass}
          >
            {resumes.map((r) => (
              <option key={r.id} value={r.id}>
                {r.title}
              </option>
            ))}
          </select>
        </FieldLabel>
        <FieldLabel label="Job description (optional)" hint="Paste a job ad to see which keywords you're missing.">
          <textarea
            value={jobDescription}
            onChange={(e) => {
              setJobDescription(e.target.value);
              setSuggestions(null);
            }}
            rows={9}
            maxLength={6000}
            className={inputClass}
          />
        </FieldLabel>
        <p className="text-xs text-ink-soft">The score updates instantly and is free. It&apos;s a guide based on common ATS rules, not a guarantee.</p>
      </section>

      {report ? (
        <div className="space-y-6">
          <section aria-label="ATS score" className="flex flex-col items-center gap-5 rounded-4xl bg-white p-5 shadow-card ring-1 ring-ink/5 sm:flex-row sm:p-6">
            <ScoreRing score={report.score} />
            <div className="min-w-0 flex-1 text-center sm:text-left">
              <p className="type-h3 text-ink">{report.score >= 75 ? "Looking strong" : report.score >= 50 ? "Good start — a few fixes" : "Needs some work"}</p>
              <p className="mt-1 text-sm text-ink-soft">
                {report.checks.filter((c) => c.status === "pass").length} of {report.checks.length} checks passed · about {report.wordCount} words
              </p>
              <Button href={`/editor/${resumeId}`} variant="secondary" size="sm" className="mt-3">
                <PenLine className="size-4" aria-hidden="true" />
                Fix in Editor
              </Button>
            </div>
          </section>

          {report.keywords ? (
            <section aria-labelledby="kw" className="rounded-4xl bg-white p-5 shadow-card ring-1 ring-ink/5 sm:p-6">
              <h2 id="kw" className="type-h3 text-ink">
                Job match: {report.keywords.matchPercent}%
              </h2>
              <div className="mt-3 h-2.5 overflow-hidden rounded-full bg-ink/8">
                <div className="h-full rounded-full bg-brand-gradient" style={{ width: `${report.keywords.matchPercent}%` }} />
              </div>
              <div className="mt-4 grid gap-4 sm:grid-cols-2">
                <div>
                  <p className="text-sm font-semibold text-ink">Missing from your CV</p>
                  <div className="mt-2 flex flex-wrap gap-1.5" data-testid="missing-keywords">
                    {report.keywords.missing.length ? (
                      report.keywords.missing.map((k) => (
                        <span key={k} className="rounded-full bg-red-50 px-2.5 py-1 text-xs font-semibold text-red-700 ring-1 ring-red-100">
                          {k}
                        </span>
                      ))
                    ) : (
                      <span className="text-sm text-ink-soft">None — great match.</span>
                    )}
                  </div>
                </div>
                <div>
                  <p className="text-sm font-semibold text-ink">Already in your CV</p>
                  <div className="mt-2 flex flex-wrap gap-1.5">
                    {report.keywords.matched.map((k) => (
                      <span key={k} className="rounded-full bg-emerald-50 px-2.5 py-1 text-xs font-semibold text-emerald-700 ring-1 ring-emerald-100">
                        {k}
                      </span>
                    ))}
                  </div>
                </div>
              </div>
              <p className="mt-3 text-xs text-ink-soft">Only add keywords that are true for you.</p>
            </section>
          ) : null}

          <section aria-labelledby="checks" className="rounded-4xl bg-white p-5 shadow-card ring-1 ring-ink/5 sm:p-6">
            <h2 id="checks" className="type-h3 text-ink">
              Checks
            </h2>
            <ul className="mt-3 divide-y divide-ink/5">
              {report.checks.map((check) => {
                const s = statusIcon[check.status];
                return (
                  <li key={check.id} className="flex gap-3 py-3">
                    <s.icon className={cn("mt-0.5 size-5 shrink-0", s.className)} aria-label={s.label} />
                    <div>
                      <p className="font-semibold text-ink">{check.label}</p>
                      <p className="text-sm text-ink-soft">{check.tip}</p>
                    </div>
                  </li>
                );
              })}
            </ul>
          </section>

          <section aria-labelledby="ai-review" className="rounded-4xl bg-linear-to-br from-brand-purple/5 to-brand-pink/5 p-5 ring-1 ring-brand-purple/15 sm:p-6">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h2 id="ai-review" className="type-h3 text-ink">
                AI recruiter review
              </h2>
              <PlanChip plan={status.plan} />
            </div>
            <p className="mt-1 text-sm text-ink-soft">Specific suggestions for this job, written by AI.</p>
            {!allowed ? (
              <div className="mt-3">
                <PlanRequired needs="pro" plan={status.plan} />
              </div>
            ) : !status.configured ? (
              <div className="mt-3">
                <AiSetupNotice />
              </div>
            ) : null}
            {error ? (
              <p role="alert" className="mt-3 rounded-2xl bg-amber-50 px-4 py-3 text-sm text-amber-900 ring-1 ring-amber-200">
                {error}
              </p>
            ) : null}
            {suggestions ? (
              <ol className="mt-4 space-y-3">
                {suggestions.map((s, i) => (
                  <li key={i} className="rounded-2xl bg-white p-4 shadow-xs ring-1 ring-ink/5">
                    <p className="font-semibold text-ink">
                      {i + 1}. {s.title}
                    </p>
                    <p className="mt-1 text-sm text-ink-soft">{s.detail}</p>
                  </li>
                ))}
                <p className="text-xs text-ink-soft">{aiDisclaimer}</p>
              </ol>
            ) : (
              <Button className="mt-4" onClick={askAi} loading={pending} disabled={!status.configured || !allowed || jobDescription.trim().length < 40}>
                <Sparkles className="size-4" aria-hidden="true" />
                {pending ? "Reviewing…" : "Get AI Suggestions"}
              </Button>
            )}
            {!suggestions && jobDescription.trim().length < 40 ? <p className="mt-2 text-xs text-ink-soft">Paste a job description first.</p> : null}
          </section>
        </div>
      ) : null}
    </div>
  );
}
