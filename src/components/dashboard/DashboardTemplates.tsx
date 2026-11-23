"use client";

import Link from "next/link";
import { Bookmark, BookmarkCheck, Check, Eye } from "lucide-react";
import { useState, useTransition } from "react";
import { toggleSavedTemplateAction } from "@/app/dashboard/actions";
import { ResumePreview } from "@/components/resume/ResumePreview";
import { AccessBadge, useTemplateSelection } from "@/components/templates/TemplateChoice";
import { EmptyState } from "@/components/ui/EmptyState";
import { toast } from "@/components/ui/Toaster";
import { resumeTemplates, templateCategories } from "@/config/templates";
import { cn } from "@/lib/utils";
import type { LibraryViewer } from "@/types/dashboard";
import type { TemplateCategory } from "@/types/resume";

type View = "all" | "saved" | TemplateCategory;

/** Template library inside the dashboard. Bookmarks are saved to the database (saved_templates). */
export function DashboardTemplates({
  savedSlugs,
  initialView = "all",
  recommendedStyle,
  viewer,
}: {
  savedSlugs: string[];
  initialView?: "all" | "saved";
  recommendedStyle?: TemplateCategory | null;
  viewer: LibraryViewer;
}) {
  const [view, setView] = useState<View>(initialView);
  const [saved, setSaved] = useState(() => new Set(savedSlugs));
  const [, startTransition] = useTransition();
  const apply = (slug: string, save: boolean) =>
    setSaved((current) => {
      const next = new Set(current);
      if (save) next.add(slug);
      else next.delete(slug);
      return next;
    });
  const { select, selectedSlug, pending, dialog } = useTemplateSelection(viewer);

  const toggle = (slug: string) => {
    const save = !saved.has(slug);
    apply(slug, save); // instant feedback
    startTransition(async () => {
      const result = await toggleSavedTemplateAction(slug, save);
      if (result.ok) toast.success(result.message ?? "Saved");
      else {
        apply(slug, !save); // undo on failure
        toast.error(result.message ?? "Something went wrong.");
      }
    });
  };

  const list = resumeTemplates.filter((template) => (view === "all" ? true : view === "saved" ? saved.has(template.slug) : template.category === view));
  const tabs: { key: View; label: string; count?: number }[] = [
    { key: "all", label: "All", count: resumeTemplates.length },
    { key: "saved", label: "Saved", count: saved.size },
    ...templateCategories.map((category) => ({ key: category as View, label: category })),
  ];

  return (
    <div>
      <div role="group" aria-label="Filter templates" className="no-scrollbar -mx-4 flex gap-2 overflow-x-auto px-4 pb-2 sm:mx-0 sm:flex-wrap sm:px-0">
        {tabs.map((tab) => (
          <button
            key={tab.key}
            type="button"
            aria-pressed={view === tab.key}
            onClick={() => setView(tab.key)}
            className={cn(
              "min-h-10 shrink-0 rounded-full px-4 text-sm font-semibold transition",
              view === tab.key ? "bg-ink text-white" : "bg-white text-ink-soft ring-1 ring-ink/10 hover:text-ink",
            )}
          >
            {tab.label}
            {tab.count !== undefined ? <span className="ml-1.5 text-xs opacity-60">{tab.count}</span> : null}
          </button>
        ))}
      </div>

      {list.length === 0 ? (
        <EmptyState
          className="mt-6"
          icon={<Bookmark className="size-7" />}
          title={view === "saved" ? "No saved templates yet" : "No templates here"}
          description={view === "saved" ? "Tap the bookmark on any template to keep it here for later." : "Try another category."}
        />
      ) : (
        <ul className="mt-6 grid grid-cols-2 gap-3 sm:gap-5 md:grid-cols-3 xl:grid-cols-4">
          {list.map((template) => {
            const isSaved = saved.has(template.slug);
            return (
              <li key={template.slug} className="group flex flex-col rounded-3xl bg-white p-2.5 shadow-card ring-1 ring-ink/5 transition duration-300 hover:-translate-y-1 hover:shadow-lift sm:p-3">
                <div className="relative overflow-hidden rounded-2xl bg-linear-to-br from-brand-purple/10 via-brand-blue/10 to-brand-pink/10 p-3">
                  <ResumePreview variant={template.variant} accent={template.accents[0]} dataset={template.dataset} className="rounded-md shadow-md ring-1 ring-ink/5" />
                  <span className="absolute left-2 top-2 flex flex-col items-start gap-1">
                    <AccessBadge template={template} />
                    {recommendedStyle && template.category === recommendedStyle ? (
                      <span className="rounded-full bg-brand-gradient px-2 py-0.5 text-[0.6rem] font-bold text-white">For you</span>
                    ) : null}
                  </span>
                  <button
                    type="button"
                    onClick={() => toggle(template.slug)}
                    aria-pressed={isSaved}
                    aria-label={isSaved ? `Remove ${template.name} from saved templates` : `Save ${template.name}`}
                    className={cn(
                      "absolute right-2 top-2 flex size-10 items-center justify-center rounded-full shadow-card transition",
                      isSaved ? "bg-brand-gradient text-white" : "bg-white/90 text-ink-soft hover:text-brand-purple",
                    )}
                  >
                    {isSaved ? <BookmarkCheck className="size-5" aria-hidden="true" /> : <Bookmark className="size-5" aria-hidden="true" />}
                  </button>
                </div>
                <div className="mt-2.5 px-1">
                  <p className="font-semibold text-ink">{template.name}</p>
                  <p className="text-xs text-ink-soft">{template.category}</p>
                </div>
                <div className="mt-2.5 grid grid-cols-2 gap-1.5">
                  <Link href={`/templates/${template.slug}`} className="flex min-h-10 items-center justify-center gap-1.5 rounded-full text-xs font-semibold text-ink ring-1 ring-ink/10 hover:ring-brand-purple/40">
                    <Eye className="size-3.5" aria-hidden="true" />
                    Preview
                  </Link>
                  <button
                    type="button"
                    onClick={() => select(template)}
                    disabled={pending}
                    aria-label={`Select ${template.name}`}
                    className={cn(
                      "flex min-h-10 items-center justify-center gap-1 rounded-full text-xs font-semibold text-white disabled:opacity-60",
                      selectedSlug === template.slug ? "bg-success" : "bg-brand-gradient",
                    )}
                  >
                    {selectedSlug === template.slug ? <Check className="size-3.5" strokeWidth={3} aria-hidden="true" /> : null}
                    {selectedSlug === template.slug ? "Selected" : "Select"}
                  </button>
                </div>
              </li>
            );
          })}
        </ul>
      )}

      {dialog}
    </div>
  );
}
