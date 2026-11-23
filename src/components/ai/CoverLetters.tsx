"use client";

import { useRouter } from "next/navigation";
import { Copy, Download, FileText, Mail, Plus, Save, Sparkles, Trash2 } from "lucide-react";
import { useState, useTransition } from "react";
import { aiCoverLetterAction, deleteCoverLetterAction, saveCoverLetterAction } from "@/app/ai/actions";
import { AiSetupNotice, PlanChip, PlanRequired, FieldLabel, NoCvs, aiDisclaimer, inputClass } from "@/components/ai/shared";
import { Button } from "@/components/ui/Button";
import { ConfirmDialog } from "@/components/ui/ConfirmDialog";
import { toast } from "@/components/ui/Toaster";
import { canUseAiFeature } from "@/config/pricing";
import { cn, timeAgo } from "@/lib/utils";
import type { AiStatus, CloudResume } from "@/types/dashboard";
import type { CoverLetterRow } from "@/types/database";
import type { CoverLetterTemplate } from "@/types/platform";

interface Draft {
  id?: string;
  resumeId: string;
  title: string;
  company: string;
  jobTitle: string;
  body: string;
}

/** Fills {{name}}, {{job_title}} and {{company}} in a cover letter template. */
export function fillLetterTemplate(body: string, values: { name: string; jobTitle: string; company: string }) {
  return body
    .replace(/\{\{\s*name\s*\}\}/g, values.name || "[Your name]")
    .replace(/\{\{\s*job_title\s*\}\}/g, values.jobTitle || "[Job title]")
    .replace(/\{\{\s*company\s*\}\}/g, values.company || "[Company]");
}

export function CoverLetters({
  status,
  resumes,
  letters,
  templates = [],
  userName = "",
}: {
  status: AiStatus;
  resumes: Pick<CloudResume, "id" | "title">[];
  letters: CoverLetterRow[];
  templates?: CoverLetterTemplate[];
  userName?: string;
}) {
  const router = useRouter();
  const allowed = canUseAiFeature(status.plan, "cover_letter");
  const [resumeId, setResumeId] = useState(resumes[0]?.id ?? "");
  const [company, setCompany] = useState("");
  const [jobTitle, setJobTitle] = useState("");
  const [jobDescription, setJobDescription] = useState("");
  const [tone, setTone] = useState("professional");
  const [error, setError] = useState<string | null>(null);
  const [draft, setDraft] = useState<Draft | null>(null);
  const [deleting, setDeleting] = useState<CoverLetterRow | null>(null);
  const [generating, startGenerate] = useTransition();
  const [saving, startSave] = useTransition();

  const generate = () => {
    setError(null);
    if (!resumeId) return setError("Choose one of your CVs.");
    if (!jobTitle.trim()) return setError("Add the job title you're applying for.");
    startGenerate(async () => {
      const result = await aiCoverLetterAction({ resumeId, company, jobTitle, jobDescription, tone });
      if (result.ok && result.data) {
        setDraft({ resumeId, company, jobTitle, title: `${jobTitle}${company ? ` — ${company}` : ""}`.slice(0, 120), body: result.data.letter });
      } else setError(result.message ?? "Something went wrong.");
    });
  };

  const save = () =>
    draft &&
    startSave(async () => {
      const result = await saveCoverLetterAction({ ...draft, resumeId: draft.resumeId || null });
      if (result.ok && result.data) {
        setDraft({ ...draft, id: result.data.id });
        toast.success("Cover letter saved to your account.");
        router.refresh();
      } else toast.error(result.message ?? "Couldn't save.");
    });

  const copy = async (text: string) => {
    try {
      await navigator.clipboard.writeText(text);
      toast.success("Copied.");
    } catch {
      toast.error("Couldn't copy. Select the text and copy it instead.");
    }
  };

  const download = (letter: { title: string; body: string }) => {
    const blob = new Blob([letter.body], { type: "text/plain;charset=utf-8" });
    const link = document.createElement("a");
    link.href = URL.createObjectURL(blob);
    link.download = `${letter.title.replace(/[^\w\- ]+/g, "").trim() || "cover-letter"}.txt`;
    link.click();
    URL.revokeObjectURL(link.href);
  };

  return (
    <div className="space-y-6">
      <div className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_minmax(0,1fr)]">
        <section aria-labelledby="new-letter" className="space-y-4 rounded-4xl bg-white p-5 shadow-card ring-1 ring-ink/5 sm:p-6">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h2 id="new-letter" className="type-h3 text-ink">
              Write a cover letter
            </h2>
            <PlanChip plan={status.plan} />
          </div>
          {!allowed ? <PlanRequired needs="pro" plan={status.plan} /> : !status.configured ? <AiSetupNotice /> : null}
          {resumes.length === 0 ? (
            <NoCvs action="write a cover letter from it" />
          ) : (
            <>
              <FieldLabel label="Use this CV">
                <select value={resumeId} onChange={(e) => setResumeId(e.target.value)} className={inputClass}>
                  {resumes.map((r) => (
                    <option key={r.id} value={r.id}>
                      {r.title}
                    </option>
                  ))}
                </select>
              </FieldLabel>
              <div className="grid gap-4 sm:grid-cols-2">
                <FieldLabel label="Job title">
                  <input value={jobTitle} onChange={(e) => setJobTitle(e.target.value)} maxLength={120} placeholder="e.g. Marketing Executive" className={inputClass} />
                </FieldLabel>
                <FieldLabel label="Company (optional)">
                  <input value={company} onChange={(e) => setCompany(e.target.value)} maxLength={120} className={inputClass} />
                </FieldLabel>
              </div>
              <FieldLabel label="Job description (recommended)" hint="Paste the job ad so the letter matches what they want.">
                <textarea value={jobDescription} onChange={(e) => setJobDescription(e.target.value)} rows={5} maxLength={4000} className={inputClass} />
              </FieldLabel>
              <fieldset>
                <legend className="text-sm font-semibold text-ink">Tone</legend>
                <div className="mt-1.5 grid grid-cols-3 gap-1.5">
                  {["professional", "confident", "friendly"].map((t) => (
                    <button
                      key={t}
                      type="button"
                      aria-pressed={tone === t}
                      onClick={() => setTone(t)}
                      className={cn("min-h-11 rounded-full text-sm font-semibold capitalize transition", tone === t ? "bg-ink text-white" : "bg-mist text-ink-soft")}
                    >
                      {t}
                    </button>
                  ))}
                </div>
              </fieldset>
              {error ? (
                <p role="alert" className="rounded-2xl bg-amber-50 px-4 py-3 text-sm text-amber-900 ring-1 ring-amber-200">
                  {error}
                </p>
              ) : null}
              <Button className="w-full" size="lg" onClick={generate} loading={generating} disabled={!status.configured || !allowed}>
                <Sparkles className="size-5" aria-hidden="true" />
                {generating ? "Writing…" : "Write with AI"}
              </Button>
              {templates.length ? (
                <div className="rounded-2xl bg-mist p-3">
                  <p className="text-sm font-semibold text-ink">{allowed ? "Or start from a template" : "Start from a template (free)"}</p>
                  <div className="mt-2 grid gap-1.5 sm:grid-cols-2">
                    {templates.map((template) => (
                      <button
                        key={template.id}
                        type="button"
                        onClick={() =>
                          setDraft({
                            resumeId,
                            company,
                            jobTitle,
                            title: `${jobTitle || "Cover letter"}${company ? ` — ${company}` : ""}`.slice(0, 120),
                            body: fillLetterTemplate(template.body, { name: userName, jobTitle, company }),
                          })
                        }
                        className="min-h-11 rounded-xl bg-white px-3 py-2 text-left text-sm ring-1 ring-ink/10 hover:ring-brand-purple/40"
                      >
                        <span className="block font-semibold text-ink">{template.name}</span>
                        {template.description ? <span className="block text-xs text-ink-soft">{template.description}</span> : null}
                      </button>
                    ))}
                  </div>
                </div>
              ) : null}
              <button
                type="button"
                onClick={() => setDraft({ resumeId, company, jobTitle, title: jobTitle || "Cover letter", body: "" })}
                className="mx-auto flex min-h-10 items-center gap-1.5 text-sm font-semibold text-brand-purple"
              >
                <Plus className="size-4" aria-hidden="true" />
                {allowed ? "Or write one yourself" : "Write one yourself (free)"}
              </button>
            </>
          )}
        </section>

        <section aria-labelledby="letter-editor" className="rounded-4xl bg-white p-5 shadow-card ring-1 ring-ink/5 sm:p-6">
          <h2 id="letter-editor" className="type-h3 text-ink">
            {draft?.id ? "Edit letter" : "Your letter"}
          </h2>
          {draft ? (
            <div className="mt-4 space-y-3">
              <FieldLabel label="Name">
                <input value={draft.title} onChange={(e) => setDraft({ ...draft, title: e.target.value })} maxLength={120} className={inputClass} />
              </FieldLabel>
              <label className="block">
                <span className="sr-only">Letter text</span>
                <textarea
                  value={draft.body}
                  onChange={(e) => setDraft({ ...draft, body: e.target.value })}
                  rows={16}
                  maxLength={8000}
                  aria-label="Letter text"
                  className={cn(inputClass, "font-[Georgia,serif] leading-relaxed")}
                />
              </label>
              <p className="text-xs text-ink-soft">{aiDisclaimer}</p>
              <div className="grid grid-cols-3 gap-2">
                <Button onClick={save} loading={saving} disabled={!draft.body.trim()}>
                  <Save className="size-4" aria-hidden="true" />
                  Save
                </Button>
                <Button variant="secondary" onClick={() => copy(draft.body)} disabled={!draft.body.trim()}>
                  <Copy className="size-4" aria-hidden="true" />
                  Copy
                </Button>
                <Button variant="secondary" onClick={() => download(draft)} disabled={!draft.body.trim()}>
                  <Download className="size-4" aria-hidden="true" />
                  .txt
                </Button>
              </div>
            </div>
          ) : (
            <div className="mt-6 flex flex-col items-center rounded-3xl border-2 border-dashed border-brand-purple/20 bg-mist/50 px-6 py-12 text-center">
              <Mail className="size-8 text-brand-purple" aria-hidden="true" />
              <p className="mt-3 text-sm text-ink-soft">Your letter appears here to edit, save, copy or download.</p>
            </div>
          )}
        </section>
      </div>

      <section aria-labelledby="saved-letters" className="rounded-4xl bg-white p-5 shadow-card ring-1 ring-ink/5 sm:p-6">
        <h2 id="saved-letters" className="type-h3 text-ink">
          Saved letters
        </h2>
        {letters.length === 0 ? (
          <p className="mt-3 text-sm text-ink-soft">No saved cover letters yet.</p>
        ) : (
          <ul className="mt-4 divide-y divide-ink/5">
            {letters.map((letter) => (
              <li key={letter.id} className="flex flex-wrap items-center gap-3 py-3">
                <span className="flex size-10 shrink-0 items-center justify-center rounded-2xl bg-brand-purple/10 text-brand-purple">
                  <FileText className="size-5" aria-hidden="true" />
                </span>
                <div className="min-w-0 flex-1">
                  <p className="truncate font-semibold text-ink">{letter.title}</p>
                  <p className="text-xs text-ink-soft">Edited {timeAgo(letter.updated_at)}</p>
                </div>
                <div className="flex gap-1">
                  <Button
                    size="sm"
                    variant="secondary"
                    onClick={() => {
                      setDraft({ id: letter.id, resumeId: letter.resume_id ?? "", title: letter.title, company: letter.company, jobTitle: letter.job_title, body: letter.body });
                      document.getElementById("letter-editor")?.scrollIntoView({ behavior: "smooth" });
                    }}
                  >
                    Open
                  </Button>
                  <button type="button" onClick={() => copy(letter.body)} aria-label={`Copy ${letter.title}`} className="flex size-10 items-center justify-center rounded-full text-ink-soft hover:bg-ink/5">
                    <Copy className="size-4" aria-hidden="true" />
                  </button>
                  <button type="button" onClick={() => setDeleting(letter)} aria-label={`Delete ${letter.title}`} className="flex size-10 items-center justify-center rounded-full text-danger hover:bg-red-50">
                    <Trash2 className="size-4" aria-hidden="true" />
                  </button>
                </div>
              </li>
            ))}
          </ul>
        )}
      </section>

      <ConfirmDialog
        open={Boolean(deleting)}
        title={`Delete "${deleting?.title ?? ""}"?`}
        description="This permanently deletes the cover letter."
        confirmLabel="Delete Letter"
        onClose={() => setDeleting(null)}
        onConfirm={async () => {
          const target = deleting;
          setDeleting(null);
          if (!target) return;
          const result = await deleteCoverLetterAction(target.id);
          if (result.ok) {
            if (draft?.id === target.id) setDraft(null);
            toast.success("Cover letter deleted.");
            router.refresh();
          } else toast.error("Couldn't delete.");
        }}
      />
    </div>
  );
}
