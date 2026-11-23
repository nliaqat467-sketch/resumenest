"use client";

import { Award, Briefcase, Camera, FolderKanban, GraduationCap, Languages, Lightbulb, Plus, Trash2, Upload, UserRound } from "lucide-react";
import { AiBullets, AiImprove, AiSkills, AiSummary } from "@/components/builder/AiAssist";
import { AddButton, ChipEditor, IconButton, ItemToolbar, PanelSection, TextArea, TextField } from "@/components/builder/fields";
import type { ResumeListPath } from "@/components/resume/ResumeEditContext";
import { cn, initials } from "@/lib/utils";
import type { ResumeData } from "@/types/resume";

export interface ContentActions {
  set: (path: string, value: string) => void;
  add: (list: ResumeListPath, value?: unknown) => void;
  remove: (list: string, index: number) => void;
  move: (list: string, index: number, direction: -1 | 1) => void;
  pickPhoto: () => void;
  removePhoto: () => void;
  /** Replace a job's achievement list (used by AI suggestions). */
  setBullets: (jobIndex: number, bullets: string[]) => void;
}

const skillSuggestions = [
  "Communication",
  "Teamwork",
  "Leadership",
  "Problem Solving",
  "Time Management",
  "Project Management",
  "Microsoft Excel",
  "Customer Service",
  "Data Analysis",
  "Public Speaking",
  "Adobe Photoshop",
  "SEO",
];
const languageSuggestions = ["English", "Urdu", "Arabic", "Hindi", "French", "Spanish", "German", "Chinese"];

interface ContentPanelProps {
  data: ResumeData;
  actions: ContentActions;
  showPhoto: boolean;
  photoSupported: boolean;
  onToggleShowPhoto: (value: boolean) => void;
  photoError: string | null;
  /** True while a photo is being uploaded to the account. */
  photoBusy?: boolean;
  /** Show AI writing helpers (the editor wraps the panel in <AiProvider>). */
  withAi?: boolean;
}

export function ContentPanel({ data, actions, showPhoto, photoSupported, onToggleShowPhoto, photoError, photoBusy = false, withAi = false }: ContentPanelProps) {
  const { set, add, remove, move } = actions;

  return (
    <div className="space-y-4">
      <PanelSection title="Profile photo" icon={<Camera className="size-5" />}>
        <div className="flex items-center gap-4">
          <button
            type="button"
            onClick={actions.pickPhoto}
            className="group relative size-20 shrink-0 overflow-hidden rounded-2xl bg-brand-gradient text-xl font-bold text-white shadow-glow"
            aria-label="Upload photo"
          >
            {data.photo ? (
              // eslint-disable-next-line @next/next/no-img-element
              <img src={data.photo} alt="Your profile" className="size-full object-cover" />
            ) : (
              <span className="flex size-full items-center justify-center">{initials(data.name) || <UserRound className="size-8" />}</span>
            )}
            <span className="absolute inset-0 flex items-center justify-center bg-black/40 opacity-0 transition group-hover:opacity-100">
              <Camera className="size-6" />
            </span>
          </button>
          <div className="flex flex-1 flex-col gap-2">
            <button
              type="button"
              onClick={actions.pickPhoto}
              disabled={photoBusy}
              className="flex min-h-11 disabled:opacity-60 items-center justify-center gap-2 rounded-full bg-brand-gradient px-4 text-sm font-semibold text-white shadow-glow transition hover:brightness-110"
            >
              <Upload className="size-4" aria-hidden="true" />
              {photoBusy ? "Uploading…" : data.photo ? "Change photo" : "Upload photo"}
            </button>
            {data.photo ? (
              <button type="button" onClick={actions.removePhoto} className="min-h-10 rounded-full text-sm font-semibold text-ink-soft hover:bg-ink/5 hover:text-ink">
                Remove photo
              </button>
            ) : null}
          </div>
        </div>
        {photoError ? (
          <p role="alert" className="mt-3 rounded-xl bg-red-50 px-3 py-2 text-sm text-red-700">
            {photoError}
          </p>
        ) : null}
        <label className={cn("mt-4 flex min-h-11 items-center justify-between gap-3 text-sm font-medium text-ink", !photoSupported && "opacity-50")}>
          Show photo on resume
          <input
            type="checkbox"
            checked={showPhoto && photoSupported}
            disabled={!photoSupported}
            onChange={(event) => onToggleShowPhoto(event.target.checked)}
            className="size-5 accent-brand-purple"
          />
        </label>
        {!photoSupported ? <p className="text-xs text-ink-soft">This ATS template stays photo-free so tracking systems read it easily.</p> : null}
      </PanelSection>

      <PanelSection title="Personal details" icon={<UserRound className="size-5" />}>
        <div className="grid gap-3 sm:grid-cols-2">
          <TextField label="Full name" value={data.name} onChange={(value) => set("name", value)} />
          <TextField label="Job title" value={data.title} onChange={(value) => set("title", value)} />
          <TextField label="Email" type="email" value={data.email} onChange={(value) => set("email", value)} />
          <TextField label="Phone" type="tel" value={data.phone} onChange={(value) => set("phone", value)} />
          <div className="sm:col-span-2">
            <TextField label="Location" value={data.location} onChange={(value) => set("location", value)} />
          </div>
          <div className="sm:col-span-2">
            <TextArea label="Professional summary" value={data.summary} onChange={(value) => set("summary", value)} />
            {withAi ? <AiSummary data={data} onUse={(text) => set("summary", text)} /> : null}
          </div>
        </div>
      </PanelSection>

      <PanelSection title="Skills" icon={<Lightbulb className="size-5" />}>
        <ChipEditor
          items={data.skills}
          onAdd={(value) => add("skills", value)}
          onRemove={(index) => remove("skills", index)}
          placeholder="Type any skill, e.g. Graphic Design"
          addLabel="Add"
          suggestions={skillSuggestions}
        />
        {withAi ? <AiSkills data={data} onAdd={(skill) => add("skills", skill)} /> : null}
      </PanelSection>

      <PanelSection title="Experience" icon={<Briefcase className="size-5" />}>
        <div className="space-y-4">
          {data.experience.map((job, i) => (
            <div key={i} className="rounded-2xl bg-mist/70 p-3 sm:p-4">
              <div className="mb-2 flex items-center justify-between">
                <p className="text-sm font-bold text-ink">Job {i + 1}</p>
                <ItemToolbar index={i} count={data.experience.length} label="job" onMove={(direction) => move("experience", i, direction)} onRemove={() => remove("experience", i)} />
              </div>
              <div className="grid gap-3 sm:grid-cols-2">
                <TextField label="Job title" value={job.role} onChange={(value) => set(`experience.${i}.role`, value)} />
                <TextField label="Company" value={job.company} onChange={(value) => set(`experience.${i}.company`, value)} />
                <div className="sm:col-span-2">
                  <TextField label="Dates" value={job.period} onChange={(value) => set(`experience.${i}.period`, value)} placeholder="2022 – Present" />
                </div>
              </div>
              <p className="mb-1.5 mt-3 text-xs font-semibold uppercase tracking-wider text-ink-soft">Achievements</p>
              <div className="space-y-2">
                {job.bullets.map((bullet, b) => (
                  <div key={b}>
                  <div className="flex items-start gap-1">
                    <textarea
                      value={bullet}
                      rows={2}
                      aria-label={`Achievement ${b + 1}`}
                      onChange={(event) => set(`experience.${i}.bullets.${b}`, event.target.value)}
                      className="min-w-0 flex-1 resize-y rounded-2xl border border-ink/10 bg-white px-3.5 py-2.5 text-base text-ink outline-none focus:border-brand-purple/50 focus:ring-4 focus:ring-brand-purple/10"
                    />
                    <IconButton label="Remove achievement" danger onClick={() => remove(`experience.${i}.bullets`, b)}>
                      <Trash2 className="size-4" />
                    </IconButton>
                  </div>
                  {withAi && bullet.trim().length > 8 ? <AiImprove text={bullet} kind="bullet" onUse={(text) => set(`experience.${i}.bullets.${b}`, text)} /> : null}
                  </div>
                ))}
                <button
                  type="button"
                  onClick={() => add(`experience.${i}.bullets`)}
                  className="inline-flex min-h-10 items-center gap-1.5 rounded-full px-3 text-sm font-semibold text-brand-purple hover:bg-brand-purple/10"
                >
                  <Plus className="size-4" aria-hidden="true" />
                  Add achievement
                </button>
              </div>
              {withAi ? (
                <AiBullets
                  job={job}
                  targetTitle={data.title}
                  onReplace={(bullets) => actions.setBullets(i, bullets)}
                  onAdd={(bullets) => actions.setBullets(i, [...job.bullets.filter((b) => b.trim()), ...bullets])}
                />
              ) : null}
            </div>
          ))}
          <AddButton label="Add experience" onClick={() => add("experience")} />
        </div>
      </PanelSection>

      <PanelSection title="Education" icon={<GraduationCap className="size-5" />}>
        <div className="space-y-4">
          {data.education.map((edu, i) => (
            <div key={i} className="rounded-2xl bg-mist/70 p-3 sm:p-4">
              <div className="mb-2 flex items-center justify-between">
                <p className="text-sm font-bold text-ink">Education {i + 1}</p>
                <ItemToolbar index={i} count={data.education.length} label="education" onMove={(direction) => move("education", i, direction)} onRemove={() => remove("education", i)} />
              </div>
              <div className="grid gap-3 sm:grid-cols-2">
                <TextField label="Degree" value={edu.degree} onChange={(value) => set(`education.${i}.degree`, value)} />
                <TextField label="School" value={edu.school} onChange={(value) => set(`education.${i}.school`, value)} />
                <div className="sm:col-span-2">
                  <TextField label="Dates" value={edu.period} onChange={(value) => set(`education.${i}.period`, value)} />
                </div>
              </div>
            </div>
          ))}
          <AddButton label="Add education" onClick={() => add("education")} />
        </div>
      </PanelSection>

      <PanelSection title="Languages" icon={<Languages className="size-5" />}>
        <ChipEditor
          items={data.languages}
          onAdd={(value) => add("languages", value)}
          onRemove={(index) => remove("languages", index)}
          placeholder="Add a language"
          addLabel="Add"
          suggestions={languageSuggestions}
        />
      </PanelSection>

      <PanelSection title="Certifications" icon={<Award className="size-5" />}>
        <ChipEditor
          items={data.certifications}
          onAdd={(value) => add("certifications", value)}
          onRemove={(index) => remove("certifications", index)}
          placeholder="Add a certification or award"
          addLabel="Add"
        />
      </PanelSection>

      <PanelSection title="Projects" icon={<FolderKanban className="size-5" />}>
        <p className="-mt-2 mb-3 text-xs text-ink-soft">Shown on templates with a projects section (Campus, Atelier).</p>
        <div className="space-y-3">
          {data.projects.map((project, i) => (
            <div key={i} className="rounded-2xl bg-mist/70 p-3 sm:p-4">
              <div className="mb-2 flex items-center justify-between">
                <p className="text-sm font-bold text-ink">Project {i + 1}</p>
                <ItemToolbar index={i} count={data.projects.length} label="project" onMove={(direction) => move("projects", i, direction)} onRemove={() => remove("projects", i)} />
              </div>
              <div className="grid gap-3">
                <TextField label="Name" value={project.name} onChange={(value) => set(`projects.${i}.name`, value)} />
                <TextField label="Description" value={project.description} onChange={(value) => set(`projects.${i}.description`, value)} />
              </div>
            </div>
          ))}
          <AddButton label="Add project" onClick={() => add("projects")} />
        </div>
      </PanelSection>
    </div>
  );
}
