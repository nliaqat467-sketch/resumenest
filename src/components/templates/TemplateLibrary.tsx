"use client";

import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { Check, Eye, Search, SearchX, SlidersHorizontal, Sparkles, X } from "lucide-react";
import { useEffect, useMemo, useState } from "react";
import { ResumePreview } from "@/components/resume/ResumePreview";
import { AccessBadge, useTemplateSelection } from "@/components/templates/TemplateChoice";
import { Button } from "@/components/ui/Button";
import { EmptyState } from "@/components/ui/EmptyState";
import { isNewTemplate, resumeTemplates, templateCategories } from "@/config/templates";
import {
  accentForFamily,
  colorFamilies,
  emptyFilters,
  filterTemplates,
  filtersFromParams,
  filtersToParams,
  sortTemplates,
  type LibraryFilters,
  type SortKey,
} from "@/lib/templates/library";
import { cn } from "@/lib/utils";
import type { LibraryViewer } from "@/types/dashboard";
import type { ResumeTemplate } from "@/types/resume";

const sortOptions: { key: SortKey; label: string }[] = [
  { key: "recommended", label: "Recommended" },
  { key: "newest", label: "Newest" },
  { key: "popular", label: "Popular" },
];

type FilterGroup = { key: "style" | "layout" | "photo" | "access"; label: string; options: { value: string; label: string }[] };
const filterGroups: FilterGroup[] = [
  { key: "access", label: "Access", options: [{ value: "free", label: "Free" }, { value: "premium", label: "Premium" }] },
  { key: "style", label: "Style", options: [{ value: "modern", label: "Modern" }, { value: "traditional", label: "Traditional" }] },
  { key: "layout", label: "Layout", options: [{ value: "one-column", label: "One column" }, { value: "two-column", label: "Two columns" }] },
  { key: "photo", label: "Photo", options: [{ value: "with", label: "With photo" }, { value: "without", label: "No photo" }] },
];

interface TemplateLibraryProps {
  viewer: LibraryViewer;
  popularity: Record<string, number>;
}

export function TemplateLibrary({ viewer, popularity }: TemplateLibraryProps) {
  const router = useRouter();
  const searchParams = useSearchParams();
  const initial = useMemo(() => filtersFromParams(new URLSearchParams(searchParams.toString()), templateCategories), [searchParams]);
  const [filters, setFilters] = useState<LibraryFilters>(initial.filters);
  const [sort, setSort] = useState<SortKey>(initial.sort);
  const [showFilters, setShowFilters] = useState(false);
  const { select, selectedSlug, dialog } = useTemplateSelection(viewer);

  // Keep the URL in sync (shareable, and filters survive "back").
  useEffect(() => {
    const query = filtersToParams(filters, sort).toString();
    router.replace(query ? `?${query}` : "?", { scroll: false });
  }, [filters, sort, router]);

  const results = useMemo(
    () => sortTemplates(filterTemplates(resumeTemplates, filters), sort, { popularity, preferredCategory: viewer.preferredCategory }),
    [filters, sort, popularity, viewer.preferredCategory],
  );

  const set = <K extends keyof LibraryFilters>(key: K, value: LibraryFilters[K]) => setFilters((current) => ({ ...current, [key]: current[key] === value ? null : value }));
  const activeCount = [filters.style, filters.layout, filters.photo, filters.access, filters.color].filter(Boolean).length;
  const hasPopularity = Object.values(popularity).some((score) => score > 0);

  return (
    <div>
      {/* Search + sort */}
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
        <label className="relative block flex-1">
          <span className="sr-only">Search templates by name</span>
          <Search className="pointer-events-none absolute left-4 top-1/2 size-5 -translate-y-1/2 text-ink-soft" aria-hidden="true" />
          <input
            type="search"
            value={filters.query}
            maxLength={60}
            onChange={(event) => setFilters((current) => ({ ...current, query: event.target.value }))}
            placeholder="Search templates by name…"
            className="h-12 w-full rounded-full border border-ink/10 bg-white pl-12 pr-4 text-base text-ink shadow-xs outline-none transition placeholder:text-ink-soft/70 focus:border-brand-purple/50 focus:ring-4 focus:ring-brand-purple/10"
          />
        </label>
        <div className="flex gap-2">
          <label className="relative flex-1 sm:flex-none">
            <span className="sr-only">Sort templates</span>
            <select
              value={sort}
              onChange={(event) => setSort(event.target.value as SortKey)}
              className="h-12 w-full appearance-none rounded-full border border-ink/10 bg-white pl-4 pr-10 text-sm font-semibold text-ink shadow-xs outline-none focus:ring-4 focus:ring-brand-purple/10"
            >
              {sortOptions.map((option) => (
                <option key={option.key} value={option.key}>
                  Sort: {option.label}
                </option>
              ))}
            </select>
            <span className="pointer-events-none absolute right-4 top-1/2 -translate-y-1/2 text-xs text-ink-soft" aria-hidden="true">
              ▼
            </span>
          </label>
          <button
            type="button"
            onClick={() => setShowFilters((value) => !value)}
            aria-expanded={showFilters}
            aria-controls="library-filters"
            className={cn(
              "flex h-12 items-center gap-2 rounded-full px-4 text-sm font-semibold shadow-xs ring-1 transition",
              showFilters || activeCount ? "bg-ink text-white ring-ink" : "bg-white text-ink ring-ink/10",
            )}
          >
            <SlidersHorizontal className="size-4" aria-hidden="true" />
            Filters
            {activeCount ? <span className="flex size-5 items-center justify-center rounded-full bg-brand-gradient text-[0.65rem]">{activeCount}</span> : null}
          </button>
        </div>
      </div>

      {/* Categories */}
      <div role="group" aria-label="Category" className="no-scrollbar -mx-4 mt-4 flex gap-2 overflow-x-auto px-4 pb-1 sm:mx-0 sm:flex-wrap sm:px-0">
        {[null, ...templateCategories].map((category) => {
          const active = filters.category === category;
          const count = category ? resumeTemplates.filter((t) => t.category === category).length : resumeTemplates.length;
          return (
            <button
              key={category ?? "all"}
              type="button"
              aria-pressed={active}
              onClick={() => setFilters((current) => ({ ...current, category }))}
              className={cn(
                "min-h-10 shrink-0 rounded-full px-4 text-sm font-semibold transition duration-300",
                active ? "bg-brand-gradient text-white shadow-glow" : "bg-white text-ink-soft ring-1 ring-ink/10 hover:text-ink hover:ring-brand-purple/40",
              )}
            >
              {category ?? "All"}
              <span className={cn("ml-1.5 text-xs", active ? "text-white/75" : "text-ink-soft/60")}>{count}</span>
            </button>
          );
        })}
      </div>

      {/* Extra filters */}
      {showFilters ? (
        <div id="library-filters" className="mt-4 grid gap-4 rounded-3xl bg-white p-4 shadow-card ring-1 ring-ink/5 sm:grid-cols-2 sm:p-5 lg:grid-cols-5">
          {filterGroups.map((group) => (
            <fieldset key={group.key}>
              <legend className="type-eyebrow mb-2 text-ink-soft">{group.label}</legend>
              <div className="flex flex-wrap gap-1.5">
                {group.options.map((option) => {
                  const active = filters[group.key] === option.value;
                  return (
                    <button
                      key={option.value}
                      type="button"
                      aria-pressed={active}
                      onClick={() => set(group.key, option.value as never)}
                      className={cn("min-h-9 rounded-full px-3 text-xs font-semibold transition", active ? "bg-ink text-white" : "bg-mist text-ink-soft hover:text-ink")}
                    >
                      {option.label}
                    </button>
                  );
                })}
              </div>
            </fieldset>
          ))}
          <fieldset>
            <legend className="type-eyebrow mb-2 text-ink-soft">Color</legend>
            <div className="flex flex-wrap gap-1">
              {colorFamilies.map((family) => {
                const active = filters.color === family.key;
                return (
                  <button
                    key={family.key}
                    type="button"
                    aria-pressed={active}
                    aria-label={`${family.label} color themes`}
                    title={family.label}
                    onClick={() => set("color", family.key)}
                    className="flex size-9 items-center justify-center rounded-full"
                  >
                    <span className={cn("flex size-7 items-center justify-center rounded-full ring-2 ring-offset-2 transition", active ? "ring-ink" : "ring-transparent")} style={{ background: family.swatch }}>
                      {active ? <Check className="size-3.5 text-white" strokeWidth={3} aria-hidden="true" /> : null}
                    </span>
                  </button>
                );
              })}
            </div>
          </fieldset>
        </div>
      ) : null}

      <div className="mt-5 flex flex-wrap items-center justify-between gap-2 text-sm text-ink-soft">
        <p aria-live="polite">
          <span className="font-semibold text-ink">{results.length}</span> {results.length === 1 ? "template" : "templates"}
          {sort === "popular" && !hasPopularity ? <span className="ml-1">· popularity appears as people choose templates</span> : null}
          {sort === "recommended" && viewer.preferredCategory ? <span className="ml-1">· {viewer.preferredCategory} first, based on your setup</span> : null}
        </p>
        {activeCount || filters.category || filters.query ? (
          <button type="button" onClick={() => setFilters(emptyFilters)} className="inline-flex min-h-9 items-center gap-1 font-semibold text-brand-purple hover:underline">
            <X className="size-4" aria-hidden="true" />
            Clear all
          </button>
        ) : null}
      </div>

      {results.length === 0 ? (
        <EmptyState
          className="mt-6"
          icon={<SearchX className="size-7" />}
          title="No templates match"
          description="Try fewer filters or a different search. Every template can be recolored, so the color filter is the strictest."
          action={
            <Button variant="secondary" onClick={() => setFilters(emptyFilters)}>
              Clear Filters
            </Button>
          }
        />
      ) : (
        <ul className="mt-5 grid grid-cols-2 gap-3 sm:gap-5 lg:grid-cols-3 xl:grid-cols-4">
          {results.map((template) => (
            <li key={template.slug} className="[contain-intrinsic-size:auto_480px] [content-visibility:auto]">
              <LibraryCard
                template={template}
                accent={accentForFamily(template, filters.color)}
                selected={selectedSlug === template.slug}
                recommended={Boolean(viewer.preferredCategory && template.category === viewer.preferredCategory)}
                onSelect={() => select(template, { accent: accentForFamily(template, filters.color) })}
              />
            </li>
          ))}
        </ul>
      )}
      {dialog}
    </div>
  );
}

function LibraryCard({
  template,
  accent,
  selected,
  recommended,
  onSelect,
}: {
  template: ResumeTemplate;
  accent: string;
  selected: boolean;
  recommended: boolean;
  onSelect: () => void;
}) {
  const href = accent === template.accents[0] ? `/templates/${template.slug}` : `/templates/${template.slug}?accent=${encodeURIComponent(accent)}`;
  return (
    <article className="group flex h-full flex-col rounded-[1.6rem] bg-white p-2.5 shadow-card ring-1 ring-ink/5 transition duration-500 ease-(--ease-premium) hover:-translate-y-1.5 hover:shadow-lift hover:ring-brand-purple/30 sm:p-3">
      <Link href={href} aria-label={`Preview ${template.name}`} className="relative block overflow-hidden rounded-2xl bg-linear-to-br from-brand-purple/10 via-brand-blue/10 to-brand-pink/15 p-3 sm:p-5">
        <ResumePreview variant={template.variant} accent={accent} className="rounded-md shadow-[0_18px_36px_-14px_rgba(40,24,120,0.45)] ring-1 ring-ink/5 transition duration-700 ease-(--ease-premium) group-hover:scale-[1.04]" />
        <span className="absolute left-2 top-2 flex flex-wrap gap-1 sm:left-3 sm:top-3">
          <AccessBadge template={template} />
          {isNewTemplate(template) ? <span className="rounded-full bg-ink px-2.5 py-1 text-[0.68rem] font-bold uppercase tracking-wider text-white">New</span> : null}
        </span>
        {selected ? (
          <span className="absolute right-2 top-2 flex items-center gap-1 rounded-full bg-success px-2.5 py-1 text-[0.68rem] font-bold text-white sm:right-3 sm:top-3">
            <Check className="size-3" strokeWidth={3} aria-hidden="true" />
            Selected
          </span>
        ) : null}
        <span className="pointer-events-none absolute inset-0 hidden items-end justify-center bg-linear-to-t from-ink/55 via-transparent to-transparent pb-5 opacity-0 transition duration-300 group-hover:opacity-100 md:flex">
          <span className="flex translate-y-3 items-center gap-1.5 rounded-full bg-white px-4 py-2 text-sm font-semibold text-ink shadow-lift transition duration-300 group-hover:translate-y-0">
            <Eye className="size-4" aria-hidden="true" />
            Preview
          </span>
        </span>
      </Link>
      <div className="mt-3 flex flex-1 flex-col px-1">
        <div className="flex items-start justify-between gap-2">
          <h3 className="font-display text-base font-bold text-ink sm:text-lg">{template.name}</h3>
          {recommended ? (
            <span className="mt-1 hidden items-center gap-1 text-[0.68rem] font-semibold text-brand-purple sm:inline-flex">
              <Sparkles className="size-3" aria-hidden="true" />
              For you
            </span>
          ) : null}
        </div>
        <p className="text-xs font-medium text-ink-soft">{template.category}</p>
        <p className="mt-1.5 hidden text-sm leading-relaxed text-ink-soft sm:block">{template.description}</p>
      </div>
      <div className="mt-3 grid grid-cols-1 gap-1.5 sm:grid-cols-2">
        <Button href={href} variant="secondary" size="sm" className="px-3">
          Preview
        </Button>
        <Button size="sm" className="px-3" onClick={onSelect} aria-label={`Select ${template.name}`}>
          {selected ? "Selected" : "Select"}
        </Button>
      </div>
    </article>
  );
}
