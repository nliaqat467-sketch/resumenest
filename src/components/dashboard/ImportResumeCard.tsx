"use client";

import { FileUp } from "lucide-react";
import { useState } from "react";
import { ConfirmDialog } from "@/components/ui/ConfirmDialog";
import { IconBadge } from "@/components/ui/IconBadge";

/** "Import Existing Resume" quick action: explains the upcoming feature instead of faking it. */
export function ImportResumeCard() {
  const [open, setOpen] = useState(false);
  return (
    <>
      <button
        type="button"
        onClick={() => setOpen(true)}
        className="group relative flex flex-col rounded-3xl bg-white p-5 text-left shadow-card ring-1 ring-ink/5 transition duration-300 ease-(--ease-premium) hover:-translate-y-1 hover:shadow-lift hover:ring-brand-purple/25"
      >
        <div className="flex items-start justify-between">
          <IconBadge icon={FileUp} tone="navy" className="transition duration-300 group-hover:scale-110" />
          <span className="rounded-full bg-ink/5 px-2 py-0.5 text-[0.6rem] font-bold uppercase text-ink-soft">Soon</span>
        </div>
        <p className="mt-4 font-semibold text-ink">Import Existing Resume</p>
        <p className="mt-1 text-sm text-ink-soft">Upload a PDF or Word file and we&apos;ll fill a template.</p>
      </button>
      <ConfirmDialog
        open={open}
        tone="default"
        title="Resume import is coming soon"
        description="Importing a PDF or Word resume needs file processing and AI parsing, which arrive with the editor and AI phases. For now, start from a template and copy your details in. Everything saves automatically."
        confirmLabel="Start From a Template"
        onConfirm={() => {
          setOpen(false);
          window.location.assign("/dashboard/templates");
        }}
        onClose={() => setOpen(false)}
      />
    </>
  );
}
