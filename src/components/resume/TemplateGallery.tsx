"use client";

import { Search, SearchX } from "lucide-react";
import { useCallback, useMemo, useState } from "react";
import { TemplateCard } from "@/components/resume/TemplateCard";
import { TemplatePreviewModal } from "@/components/resume/TemplatePreviewModal";
import { Button } from "@/components/ui/Button";
import { EmptyState } from "@/components/ui/EmptyState";
import { Reveal } from "@/components/ui/Reveal";
import { resumeTemplates, templateCategories } from "@/config/templates";
import { cn } from "@/lib/utils";
import type { TemplateCategory } from "@/types/resume";

interface TemplateGalleryProps {
  /** Show the search box and category filters (used on /templates). */
  showFilters?: boolean;
  /** Show only the first N templates (used on the homepage). */
  limit?: number;
  /** Category tabs without the search box (homepage). */
  showTabs?: boolean;
}

type CategoryFilter = "All" | TemplateCategory;

export function TemplateGallery({ showFilters = false, showTabs = false, limit }: TemplateGalleryProps) {
  const [category, setCategory] = useState<CategoryFilter>("All");
  const [query, setQuery] = useState("");
  const [accents, setAccents] = useState<Record<string, number>>({});
  const [previewSlug, setPreviewSlug] = useState<string | null>(null);

  const visible = useMemo(() => {
    const search = query.trim().toLowerCase();
    const matches = resumeTemplates.filter((template) => {
      const matchesCategory = category === "All" || template.category === category;
      const matchesSearch =
        search === "" ||
        template.name.toLowerCase().includes(search) ||
        template.category.toLowerCase().includes(search);
      return matchesCategory && matchesSearch;
    });
    return limit ? matches.slice(0, limit) : matches;
  }, [category, query, limit]);

  const previewTemplate = resumeTemplates.find((template) => template.slug === previewSlug) ?? null;
  const closePreview = useCallback(() => setPreviewSlug(null), []);
  const setAccent = (slug: string, index: number) => setAccents((current) => ({ ...current, [slug]: index }));

  const resetFilters = () => {
    setCategory("All");
    setQuery("");
  };

  return (
    <div>
      {showFilters || showTabs ? (
        <div className="mb-8 flex flex-col gap-4 sm:mb-10">
          {showFilters ? (
          <label className="relative mx-auto block w-full max-w-md">
            <span className="sr-only">Search templates</span>
            <Search className="pointer-events-none absolute left-4 top-1/2 size-5 -translate-y-1/2 text-ink-soft" />
            <input
              type="search"
              value={query}
              onChange={(event) => setQuery(event.target.value)}
              placeholder="Search templates…"
              className="h-12 w-full rounded-full border border-ink/10 bg-white pl-12 pr-4 text-base text-ink shadow-card outline-none transition placeholder:text-ink-soft/70 focus:border-brand-purple/50 focus:ring-4 focus:ring-brand-purple/10"
            />
          </label>
          ) : null}
          <div
            className="no-scrollbar -mx-4 flex gap-2 overflow-x-auto px-4 pb-1 sm:mx-0 sm:flex-wrap sm:justify-center sm:overflow-visible sm:px-0"
            role="group"
            aria-label="Filter by category"
          >
            {(["All", ...templateCategories] as CategoryFilter[]).map((item) => (
              <button
                key={item}
                type="button"
                aria-pressed={category === item}
                onClick={() => setCategory(item)}
                className={cn(
                  "min-h-10 shrink-0 rounded-full px-4 text-sm font-semibold transition duration-300",
                  category === item
                    ? "bg-brand-gradient text-white shadow-glow"
                    : "bg-white text-ink-soft ring-1 ring-ink/10 hover:text-ink hover:ring-brand-purple/40",
                )}
              >
                {item}
                {item !== "All" ? (
                  <span className={cn("ml-1.5 text-xs", category === item ? "text-white/75" : "text-ink-soft/60")}>
                    {resumeTemplates.filter((template) => template.category === item).length}
                  </span>
                ) : null}
              </button>
            ))}
          </div>
        </div>
      ) : null}

      {visible.length === 0 ? (
        <EmptyState
          icon={<SearchX className="size-7" />}
          title="No templates found"
          description="Try a different search or clear the filters to see every template."
          action={
            <Button variant="secondary" onClick={resetFilters}>
              Clear filters
            </Button>
          }
        />
      ) : (
        <div className="grid grid-cols-2 gap-3 sm:gap-6 md:grid-cols-3 xl:grid-cols-4">
          {visible.map((template, index) => (
            <Reveal key={template.slug} delay={(index % 4) * 0.07} y={28} className="h-full">
              <TemplateCard
                template={template}
                accentIndex={accents[template.slug] ?? 0}
                onAccentChange={(accentIndex) => setAccent(template.slug, accentIndex)}
                onPreview={() => setPreviewSlug(template.slug)}
              />
            </Reveal>
          ))}
        </div>
      )}

      <TemplatePreviewModal
        template={previewTemplate}
        accentIndex={previewTemplate ? (accents[previewTemplate.slug] ?? 0) : 0}
        onAccentChange={(accentIndex) => previewTemplate && setAccent(previewTemplate.slug, accentIndex)}
        onClose={closePreview}
      />
    </div>
  );
}
