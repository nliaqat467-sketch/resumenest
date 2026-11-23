"use client";

import { useRouter } from "next/navigation";
import { Wand2 } from "lucide-react";
import { useState, useTransition } from "react";
import { aiResumeDraftAction } from "@/app/ai/actions";
import { AiSetupNotice, PlanChip, PlanRequired, FieldLabel, aiDisclaimer, inputClass } from "@/components/ai/shared";
import { Button } from "@/components/ui/Button";
import { toast } from "@/components/ui/Toaster";
import { canUseAiFeature } from "@/config/pricing";
import { getTemplateBySlug, resumeTemplates } from "@/config/templates";
import type { AiStatus } from "@/types/dashboard";

const levels = [
  { value: "student", label: "Student / no experience yet" },
  { value: "entry", label: "Entry level (0–2 years)" },
  { value: "mid", label: "Mid level (3–7 years)" },
  { value: "senior", label: "Senior (8+ years)" },
];

export function ResumeGenerator({ status, templateSlug }: { status: AiStatus; templateSlug?: string | null }) {
  const router = useRouter();
  const [jobTitle, setJobTitle] = useState("");
  const [level, setLevel] = useState("entry");
  const [background, setBackground] = useState("");
  const [template, setTemplate] = useState(getTemplateBySlug(templateSlug)?.slug ?? resumeTemplates[0].slug);
  const [error, setError] = useState<string | null>(null);
  const allowed = canUseAiFeature(status.plan, "resume_draft");
  const [pending, start] = useTransition();

  const submit = () => {
    setError(null);
    if (!jobTitle.trim()) return setError("Add the job title you want.");
    if (background.trim().length < 60) return setError("Tell us a bit more (at least a few sentences) so the AI has real facts to use.");
    start(async () => {
      const result = await aiResumeDraftAction({ jobTitle, level, background, templateSlug: template });
      if (result.ok && result.data) {
        toast.success("Your AI draft is ready. Check it and fill in any [placeholders].");
        router.push(`/editor/${result.data.id}`);
      } else setError(result.message ?? "Something went wrong.");
    });
  };

  return (
    <div className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_20rem]">
      <section className="space-y-5 rounded-4xl bg-white p-5 shadow-card ring-1 ring-ink/5 sm:p-7">
        {!allowed ? <PlanRequired needs="pro" plan={status.plan} /> : !status.configured ? <AiSetupNotice /> : null}
        <FieldLabel label="Job you want">
          <input value={jobTitle} onChange={(e) => setJobTitle(e.target.value)} maxLength={120} placeholder="e.g. Junior Data Analyst" className={inputClass} />
        </FieldLabel>
        <FieldLabel label="Career level">
          <select value={level} onChange={(e) => setLevel(e.target.value)} className={inputClass}>
            {levels.map((l) => (
              <option key={l.value} value={l.value}>
                {l.label}
              </option>
            ))}
          </select>
        </FieldLabel>
        <FieldLabel label="About you, in your own words" hint="Jobs (title, company, dates, what you did), education, skills, languages, certificates. Write freely — bullet points or sentences, any order.">
          <textarea
            value={background}
            onChange={(e) => setBackground(e.target.value)}
            rows={9}
            maxLength={5000}
            placeholder={"e.g. BS Statistics, University of the Punjab, 2024.\nIntern at BankCo (Jun–Dec 2025): made weekly Excel sales reports, cleaned data with SQL…\nSkills: Excel, SQL, Power BI. Languages: English, Urdu."}
            className={inputClass}
          />
          <span className="mt-1 block text-right text-xs text-ink-soft">{background.length} / 5000</span>
        </FieldLabel>
        <FieldLabel label="Template">
          <select value={template} onChange={(e) => setTemplate(e.target.value)} className={inputClass}>
            {resumeTemplates.map((t) => (
              <option key={t.slug} value={t.slug}>
                {t.name} — {t.category}
                {t.access === "premium" ? " (Premium)" : ""}
              </option>
            ))}
          </select>
        </FieldLabel>
        {error ? (
          <p role="alert" className="rounded-2xl bg-amber-50 px-4 py-3 text-sm text-amber-900 ring-1 ring-amber-200">
            {error}
          </p>
        ) : null}
        <Button size="lg" className="w-full" onClick={submit} loading={pending} disabled={!status.configured || !allowed}>
          <Wand2 className="size-5" aria-hidden="true" />
          {pending ? "Writing your CV…" : "Generate My CV"}
        </Button>
        <p className="text-center text-xs text-ink-soft">{aiDisclaimer} The AI only uses what you write here; it won&apos;t invent jobs or degrees.</p>
      </section>
      <aside className="space-y-4">
        <PlanChip plan={status.plan} />
        <div className="rounded-3xl bg-white p-5 shadow-card ring-1 ring-ink/5">
          <p className="font-semibold text-ink">How it works</p>
          <ol className="mt-3 list-decimal space-y-2 pl-5 text-sm text-ink-soft">
            <li>Write about your work and studies in your own words.</li>
            <li>AI organises it into a clear CV with a summary and achievements.</li>
            <li>It opens in the editor, saved to your account, for you to check and finish.</li>
          </ol>
        </div>
      </aside>
    </div>
  );
}
