"use client";

import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { Copy, Download, FilePlus2, FileText, HardDriveUpload, LayoutTemplate, MoreHorizontal, PenLine, Trash2, Type } from "lucide-react";
import { useEffect, useState, useTransition } from "react";
import { createResumeAction, deleteResumeAction, duplicateResumeAction, importBrowserResumeAction, renameResumeAction } from "@/app/dashboard/resumes/actions";
import { ResumePreview } from "@/components/resume/ResumePreview";
import { AccessBadge } from "@/components/templates/TemplateChoice";
import { Button } from "@/components/ui/Button";
import { ConfirmDialog } from "@/components/ui/ConfirmDialog";
import { toast } from "@/components/ui/Toaster";
import { getAnyTemplateBySlug, getTemplateBySlug, resumeTemplates } from "@/config/templates";
import { STORAGE_KEY, isResumeDocument, type ResumeDocument } from "@/lib/resume/document";
import { cn, timeAgo } from "@/lib/utils";
import type { CloudResume, ResumeQuota, TemplateSelection } from "@/types/dashboard";

interface ResumeLibraryProps {
  resumes: CloudResume[];
  quota: ResumeQuota;
  selection: TemplateSelection | null;
  /** Dashboard home: show the 3 latest with a "View all" link. */
  compact?: boolean;
}

export function ResumeLibrary({ resumes, quota, selection, compact = false }: ResumeLibraryProps) {
  const router = useRouter();
  const searchParams = useSearchParams();
  const [newOpen, setNewOpen] = useState(false);
  const [renaming, setRenaming] = useState<CloudResume | null>(null);
  const [deleting, setDeleting] = useState<CloudResume | null>(null);
  const [pending, startTransition] = useTransition();
  const [busyId, setBusyId] = useState<string | null>(null);

  const full = quota.limit !== null && quota.used >= quota.limit;
  const shown = compact ? resumes.slice(0, 3) : resumes;

  // "?new=1" (from quick actions) opens the New CV dialog.
  useEffect(() => {
    if (!compact && searchParams.get("new") === "1" && !full) setNewOpen(true);
  }, [compact, searchParams, full]);

  const run = (id: string, task: () => Promise<void>) => {
    setBusyId(id);
    startTransition(async () => {
      await task();
      setBusyId(null);
    });
  };

  const duplicate = (resume: CloudResume) =>
    run(resume.id, async () => {
      const result = await duplicateResumeAction(resume.id);
      if (result.ok) {
        toast.success(result.message ?? "CV duplicated.");
        router.refresh();
      } else toast.error(result.message ?? "Couldn't duplicate this CV.");
    });

  const remove = (resume: CloudResume) =>
    run(resume.id, async () => {
      setDeleting(null);
      const result = await deleteResumeAction(resume.id);
      if (result.ok || result.code === "not_found") {
        toast.success(result.message ?? "CV deleted.");
        router.refresh();
      } else toast.error(result.message ?? "Couldn't delete this CV.");
    });

  return (
    <section aria-labelledby="my-cvs" className="rounded-4xl bg-white p-5 shadow-card ring-1 ring-ink/5 sm:p-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 id="my-cvs" className="type-h3 text-ink">
            {compact ? "My recent CVs" : "All CVs"}
          </h2>
          <p className="mt-0.5 text-sm text-ink-soft" data-testid="cv-quota">
            {quota.limit === null ? `${quota.used} saved · unlimited on your plan` : `${quota.used} of ${quota.limit} CVs used on the Free plan`}
          </p>
        </div>
        <div className="flex items-center gap-2">
          {compact && resumes.length ? (
            <Link href="/dashboard/resumes" className="inline-flex min-h-10 items-center px-2 text-sm font-semibold text-brand-purple hover:underline">
              View all
            </Link>
          ) : null}
          <Button onClick={() => (full ? toast.info(`You've used all ${quota.limit} CVs on the Free plan. Delete one to create a new CV.`) : setNewOpen(true))} aria-disabled={full} className={cn(full && "opacity-60")}>
            <FilePlus2 className="size-4" aria-hidden="true" />
            New CV
          </Button>
        </div>
      </div>

      {full ? (
        <p role="note" className="mt-4 rounded-2xl bg-amber-50 px-4 py-3 text-sm text-amber-900 ring-1 ring-amber-200">
          You&apos;ve reached the Free plan&apos;s limit of {quota.limit} CVs. Delete a CV to make room, or <a href="/checkout?plan=premium" className="font-semibold underline">upgrade to Premium</a> for unlimited CVs.
        </p>
      ) : null}

      {!compact ? <BrowserCvImport disabled={full} /> : null}

      {shown.length === 0 ? (
        <div className="mt-5 flex flex-col items-center rounded-3xl border-2 border-dashed border-brand-purple/20 bg-mist/50 px-6 py-10 text-center">
          <span className="relative flex h-20 w-16 items-center justify-center rounded-lg bg-brand-gradient text-white shadow-glow">
            <FileText className="size-7" aria-hidden="true" />
          </span>
          <p className="mt-5 font-display text-lg font-bold text-ink">You haven&apos;t created a CV yet.</p>
          <p className="mt-1 max-w-sm text-sm text-ink-soft">Start from your chosen template. Your CV saves to your account automatically as you type.</p>
          <Button className="mt-5" onClick={() => setNewOpen(true)}>
            <FilePlus2 className="size-4" aria-hidden="true" />
            Create Your First CV
          </Button>
        </div>
      ) : (
        <ul className={cn("mt-5 grid gap-4", compact ? "sm:grid-cols-2 xl:grid-cols-3" : "sm:grid-cols-2 xl:grid-cols-3")}>
          {shown.map((resume) => (
            <ResumeCard
              key={resume.id}
              resume={resume}
              busy={pending && busyId === resume.id}
              onRename={() => setRenaming(resume)}
              onDuplicate={() => (full ? toast.info(`The Free plan keeps ${quota.limit} CVs. Delete one before duplicating.`) : duplicate(resume))}
              onDelete={() => setDeleting(resume)}
            />
          ))}
        </ul>
      )}

      <NewCvDialog open={newOpen} onClose={() => setNewOpen(false)} selection={selection} />
      <RenameDialog resume={renaming} onClose={() => setRenaming(null)} onDone={() => router.refresh()} />
      <ConfirmDialog
        open={Boolean(deleting)}
        title={`Delete "${deleting?.title ?? ""}"?`}
        description="This permanently deletes the CV and its photo from your account. This can't be undone."
        confirmLabel="Delete CV"
        onConfirm={() => deleting && remove(deleting)}
        onClose={() => setDeleting(null)}
      />
    </section>
  );
}

function ResumeCard({ resume, busy, onRename, onDuplicate, onDelete }: { resume: CloudResume; busy: boolean; onRename: () => void; onDuplicate: () => void; onDelete: () => void }) {
  const [menu, setMenu] = useState(false);
  const template = getAnyTemplateBySlug(resume.doc.design.templateSlug) ?? resumeTemplates[0];
  return (
    <li className={cn("relative flex flex-col rounded-3xl bg-mist/60 p-3 ring-1 ring-ink/5 transition", busy && "opacity-60")} aria-busy={busy}>
      <Link href={`/editor/${resume.id}`} aria-label={`Edit ${resume.title}`} className="group block overflow-hidden rounded-2xl bg-linear-to-br from-brand-purple/10 via-brand-blue/10 to-brand-pink/15 p-4">
        <ResumePreview
          variant={template.variant}
          accent={resume.doc.design.accent}
          data={resume.doc.data}
          pairing={resume.doc.design.pairing}
          photoShape={resume.doc.design.photoShape}
          showPhoto={resume.doc.design.showPhoto}
          textScale={resume.doc.design.textScale ?? 1}
          className="mx-auto max-w-[13rem] rounded shadow-lg ring-1 ring-ink/5 transition duration-500 group-hover:-translate-y-1"
        />
      </Link>
      <div className="mt-3 flex items-start justify-between gap-2 px-1">
        <div className="min-w-0">
          <h3 className="truncate font-semibold text-ink">{resume.title}</h3>
          <p className="mt-0.5 flex flex-wrap items-center gap-x-1.5 text-xs text-ink-soft">
            <span>{template.name}</span>
            <span aria-hidden="true">·</span>
            <span>Edited {timeAgo(resume.updatedAt)}</span>
          </p>
        </div>
        <AccessBadge template={template} className="shrink-0 px-2 py-0.5 text-[0.6rem]" />
      </div>
      <div className="mt-3 grid grid-cols-[1fr_1fr_auto] gap-1.5">
        <Link href={`/editor/${resume.id}`} className="flex min-h-11 items-center justify-center gap-1.5 rounded-full bg-brand-gradient text-sm font-semibold text-white">
          <PenLine className="size-4" aria-hidden="true" />
          Edit
        </Link>
        <Link href={`/editor/${resume.id}?download=1`} className="flex min-h-11 items-center justify-center gap-1.5 rounded-full bg-white text-sm font-semibold text-ink ring-1 ring-ink/10 hover:ring-brand-purple/40">
          <Download className="size-4" aria-hidden="true" />
          PDF
        </Link>
        <div className="relative">
          <button
            type="button"
            onClick={() => setMenu((open) => !open)}
            aria-expanded={menu}
            aria-label={`More actions for ${resume.title}`}
            className="flex size-11 items-center justify-center rounded-full bg-white text-ink ring-1 ring-ink/10 hover:ring-brand-purple/40"
          >
            <MoreHorizontal className="size-5" aria-hidden="true" />
          </button>
          {menu ? (
            <>
              <button type="button" tabIndex={-1} aria-hidden="true" className="fixed inset-0 z-10 cursor-default" onClick={() => setMenu(false)} />
              <div role="menu" className="absolute bottom-12 right-0 z-20 w-44 overflow-hidden rounded-2xl bg-white p-1.5 shadow-lift ring-1 ring-ink/10">
                {[
                  { label: "Rename", icon: Type, action: onRename },
                  { label: "Duplicate", icon: Copy, action: onDuplicate },
                  { label: "Delete", icon: Trash2, action: onDelete, danger: true },
                ].map((item) => (
                  <button
                    key={item.label}
                    type="button"
                    role="menuitem"
                    onClick={() => {
                      setMenu(false);
                      item.action();
                    }}
                    className={cn("flex min-h-11 w-full items-center gap-2 rounded-xl px-3 text-sm font-semibold", item.danger ? "text-danger hover:bg-red-50" : "text-ink hover:bg-mist")}
                  >
                    <item.icon className="size-4" aria-hidden="true" />
                    {item.label}
                  </button>
                ))}
              </div>
            </>
          ) : null}
        </div>
      </div>
    </li>
  );
}

function NewCvDialog({ open, onClose, selection }: { open: boolean; onClose: () => void; selection: TemplateSelection | null }) {
  const router = useRouter();
  const [start, setStart] = useState<"example" | "blank">("example");
  const [pending, startTransition] = useTransition();
  const template = getTemplateBySlug(selection?.templateSlug) ?? resumeTemplates[0];

  const create = () =>
    startTransition(async () => {
      const result = await createResumeAction({
        templateSlug: template.slug,
        start,
        design: selection
          ? { accent: selection.accent ?? undefined, pairing: (selection.fontPairing ?? undefined) as never, textScale: selection.textScale, showPhoto: selection.showPhoto }
          : undefined,
      });
      if (result.ok && result.id) {
        onClose();
        router.push(`/editor/${result.id}`);
      } else toast.error(result.message ?? "Couldn't create the CV.");
    });

  return (
    <ConfirmDialog open={open} tone="default" title="Create a new CV" description="It saves to your account automatically as you edit." confirmLabel={pending ? "Creating…" : "Create CV"} busy={pending} onConfirm={create} onClose={onClose}>
      <div className="mt-4 space-y-4 text-left">
        <div className="flex items-center gap-3 rounded-2xl bg-mist p-3">
          <div className="w-14 shrink-0">
            <ResumePreview variant={template.variant} accent={selection?.accent ?? template.accents[0]} className="rounded shadow ring-1 ring-ink/5" />
          </div>
          <div className="min-w-0 flex-1">
            <p className="text-xs text-ink-soft">{selection ? "Your selected template" : "Template"}</p>
            <p className="font-semibold text-ink">{template.name}</p>
            <Link href="/templates" className="inline-flex min-h-9 items-center gap-1 text-xs font-semibold text-brand-purple hover:underline">
              <LayoutTemplate className="size-3.5" aria-hidden="true" />
              Choose a different template
            </Link>
          </div>
        </div>
        <fieldset>
          <legend className="mb-2 text-sm font-semibold text-ink">Start with</legend>
          <div className="grid gap-2">
            {[
              { value: "example" as const, label: "Example text", hint: "Your name and email, plus sample sections to replace." },
              { value: "blank" as const, label: "Only my details", hint: "Your name and email; you add every section yourself." },
            ].map((option) => (
              <label key={option.value} className={cn("flex cursor-pointer items-start gap-3 rounded-2xl p-3 ring-1 transition", start === option.value ? "bg-brand-purple/5 ring-brand-purple/40" : "ring-ink/10")}>
                <input type="radio" name="start" value={option.value} checked={start === option.value} onChange={() => setStart(option.value)} className="mt-1 size-4 accent-brand-purple" />
                <span>
                  <span className="block text-sm font-semibold text-ink">{option.label}</span>
                  <span className="block text-xs text-ink-soft">{option.hint}</span>
                </span>
              </label>
            ))}
          </div>
        </fieldset>
      </div>
    </ConfirmDialog>
  );
}

function RenameDialog({ resume, onClose, onDone }: { resume: CloudResume | null; onClose: () => void; onDone: () => void }) {
  const [title, setTitle] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [pending, startTransition] = useTransition();
  useEffect(() => {
    setTitle(resume?.title ?? "");
    setError(null);
  }, [resume]);

  const save = () =>
    startTransition(async () => {
      if (!resume) return;
      const result = await renameResumeAction(resume.id, title);
      if (result.ok) {
        toast.success("CV renamed.");
        onClose();
        onDone();
      } else setError(result.message ?? "Couldn't rename.");
    });

  return (
    <ConfirmDialog open={Boolean(resume)} tone="default" title="Rename CV" description="Only you see this name." confirmLabel={pending ? "Saving…" : "Save Name"} busy={pending} onConfirm={save} onClose={onClose}>
      <label className="mt-4 block text-left">
        <span className="text-sm font-semibold text-ink">CV name</span>
        <input
          value={title}
          maxLength={80}
          onChange={(event) => setTitle(event.target.value)}
          onKeyDown={(event) => event.key === "Enter" && save()}
          aria-invalid={Boolean(error)}
          className="mt-1.5 h-12 w-full rounded-2xl border border-ink/10 bg-white px-4 text-base text-ink outline-none focus:border-brand-purple/50 focus:ring-4 focus:ring-brand-purple/10"
        />
        {error ? <span className="mt-1 block text-sm text-danger">{error}</span> : null}
      </label>
    </ConfirmDialog>
  );
}

/** A CV made before signing in lives in this browser. Offer to move it into the account (once). */
function BrowserCvImport({ disabled }: { disabled: boolean }) {
  const router = useRouter();
  const [doc, setDoc] = useState<ResumeDocument | null>(null);
  const [pending, startTransition] = useTransition();

  useEffect(() => {
    try {
      if (window.localStorage.getItem(`${STORAGE_KEY}.importedAs`)) return;
      const raw = window.localStorage.getItem(STORAGE_KEY);
      const saved: unknown = raw ? JSON.parse(raw) : null;
      if (isResumeDocument(saved)) setDoc(saved);
    } catch {
      // ignore
    }
  }, []);

  if (!doc) return null;
  const dismiss = () => {
    try {
      window.localStorage.setItem(`${STORAGE_KEY}.importedAs`, "dismissed");
    } catch {
      // ignore
    }
    setDoc(null);
  };
  const move = () =>
    startTransition(async () => {
      const result = await importBrowserResumeAction(doc, doc.data.photo.startsWith("data:") ? doc.data.photo : undefined);
      if (result.ok && result.id) {
        try {
          window.localStorage.setItem(`${STORAGE_KEY}.importedAs`, result.id);
        } catch {
          // ignore
        }
        setDoc(null);
        toast.success("CV saved to your account.");
        router.refresh();
      } else toast.error(result.message ?? "Couldn't save this CV.");
    });

  return (
    <div className="mt-4 flex flex-col gap-3 rounded-3xl bg-brand-purple/5 p-4 ring-1 ring-brand-purple/20 sm:flex-row sm:items-center">
      <span className="flex size-11 shrink-0 items-center justify-center rounded-2xl bg-brand-gradient text-white">
        <HardDriveUpload className="size-5" aria-hidden="true" />
      </span>
      <div className="min-w-0 flex-1">
        <p className="font-semibold text-ink">A CV is saved in this browser</p>
        <p className="text-sm text-ink-soft">
          {doc.data.name || "Untitled"} · {getAnyTemplateBySlug(doc.design.templateSlug)?.name ?? "Template"}. Save it to your account to edit it on any device.
        </p>
      </div>
      <div className="flex gap-2">
        <Button size="sm" variant="ghost" onClick={dismiss}>
          Not now
        </Button>
        <Button size="sm" onClick={move} loading={pending} disabled={disabled}>
          Save to Account
        </Button>
      </div>
    </div>
  );
}
