"use client";

import { useRouter } from "next/navigation";
import { Loader2, Pencil, Plus, Search, Trash2, X } from "lucide-react";
import { useMemo, useState, useTransition, type ReactNode } from "react";
import { deleteCategoryAction, saveCategoryAction, saveCoverTemplateAction, saveTemplateAction } from "@/app/admin/actions";
import { Badge, EmptyRow, Panel, adminInput, adminPrimary, adminSecondary, td, th } from "@/components/admin/ui";
import { ResumePreview } from "@/components/resume/ResumePreview";
import { toast } from "@/components/ui/Toaster";
import { fontPairingKeys, fontPairings } from "@/config/fonts";
import { templateCatalog } from "@/config/templates/catalog";
import { cn } from "@/lib/utils";
import type { AdminCategoryRow, AdminTemplateRow } from "@/types/admin";
import type { CoverLetterTemplate } from "@/types/platform";
import type { ResumeTemplate } from "@/types/resume";

type Result = { ok: boolean; message?: string };

function useRun() {
  const router = useRouter();
  const [pending, start] = useTransition();
  const run = (task: () => Promise<Result>, after?: () => void) =>
    start(async () => {
      const r = await task();
      if (r.ok) {
        toast.success(r.message ?? "Saved.");
        after?.();
        router.refresh();
      } else toast.error(r.message ?? "Couldn't save.");
    });
  return { run, pending };
}

function Drawer({ title, onClose, children }: { title: string; onClose: () => void; children: ReactNode }) {
  return (
    <div className="fixed inset-0 z-50 flex justify-end" role="dialog" aria-modal="true" aria-label={title}>
      <button type="button" className="absolute inset-0 bg-black/60" aria-label="Close" onClick={onClose} />
      <div className="relative flex h-full w-full max-w-lg flex-col overflow-y-auto border-l border-white/10 bg-[#0f0a24] p-5 text-white">
        <div className="mb-4 flex items-center justify-between">
          <h2 className="font-display text-xl font-bold">{title}</h2>
          <button type="button" onClick={onClose} aria-label="Close" className="flex size-10 items-center justify-center rounded-xl hover:bg-white/5">
            <X className="size-5" aria-hidden="true" />
          </button>
        </div>
        {children}
      </div>
    </div>
  );
}

const L = ({ label, children }: { label: string; children: ReactNode }) => (
  <label className="block">
    <span className="mb-1 block text-xs text-white/55">{label}</span>
    {children}
  </label>
);

/** Layouts available for new templates (designs live in code; a new template is a new styled version of one). */
const layouts = [...new Map(templateCatalog.map((t) => [t.variant, t])).values()];
const variantOf = (row: AdminTemplateRow) => row.layout_component as ResumeTemplate["variant"];

interface Draft {
  slug: string;
  name: string;
  category: string;
  description: string;
  layout: string;
  colors: string;
  font: string;
  is_premium: boolean;
  is_active: boolean;
  sort_order: number;
  isNew: boolean;
}

export function TemplatesManager({ templates, categories, coverTemplates, canEdit }: { templates: AdminTemplateRow[]; categories: AdminCategoryRow[]; coverTemplates: CoverLetterTemplate[]; canEdit: boolean }) {
  const { run, pending } = useRun();
  const [query, setQuery] = useState("");
  const [filter, setFilter] = useState<"all" | "free" | "premium" | "inactive">("all");
  const [draft, setDraft] = useState<Draft | null>(null);
  const [newCategory, setNewCategory] = useState("");
  const [cover, setCover] = useState<Partial<CoverLetterTemplate> | null>(null);

  const shown = useMemo(
    () =>
      templates.filter((t) => {
        const q = query.trim().toLowerCase();
        if (q && !`${t.name} ${t.slug} ${t.category}`.toLowerCase().includes(q)) return false;
        if (filter === "free") return !t.is_premium && t.is_active;
        if (filter === "premium") return t.is_premium && t.is_active;
        if (filter === "inactive") return !t.is_active;
        return true;
      }),
    [templates, query, filter],
  );

  const edit = (t: AdminTemplateRow) =>
    setDraft({
      slug: t.slug,
      name: t.name,
      category: t.category,
      description: t.description,
      layout: t.layout_component,
      colors: (t.color_options ?? []).join(", "),
      font: String(t.preview_config?.default_font ?? ""),
      is_premium: t.is_premium,
      is_active: t.is_active,
      sort_order: t.sort_order,
      isNew: false,
    });
  const create = () =>
    setDraft({ slug: "", name: "", category: categories[0]?.name ?? "", description: "", layout: layouts[0].variant, colors: layouts[0].accents.join(", "), font: layouts[0].pairing, is_premium: false, is_active: true, sort_order: 100, isNew: true });

  const saveDraft = () =>
    draft &&
    run(
      () =>
        saveTemplateAction({
          slug: draft.slug,
          name: draft.name,
          category: draft.category,
          description: draft.description,
          layout_component: draft.isNew ? draft.layout : undefined,
          color_options: draft.colors.split(/[\s,]+/).filter(Boolean),
          default_font: draft.font || undefined,
          is_premium: draft.is_premium,
          is_active: draft.is_active,
          sort_order: draft.sort_order,
          isNew: draft.isNew,
        }),
      () => setDraft(null),
    );

  const counts = { all: templates.length, free: templates.filter((t) => !t.is_premium && t.is_active).length, premium: templates.filter((t) => t.is_premium && t.is_active).length, inactive: templates.filter((t) => !t.is_active).length };

  return (
    <div className="space-y-6">
      <Panel
        title="CV templates"
        description="Rename, recategorise, switch between Free and Premium, hide, or add a new styled version of an existing layout."
        id="cv-templates"
        actions={
          canEdit ? (
            <button type="button" onClick={create} className={adminPrimary}>
              <Plus className="size-4" aria-hidden="true" />
              New Template
            </button>
          ) : null
        }
      >
        <div className="mb-4 flex flex-col gap-2 sm:flex-row">
          <label className="relative flex-1">
            <span className="sr-only">Search templates</span>
            <Search className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-white/40" aria-hidden="true" />
            <input value={query} onChange={(e) => setQuery(e.target.value)} placeholder="Search templates…" className={`${adminInput} pl-9`} />
          </label>
          <div role="group" aria-label="Show" className="flex flex-wrap gap-1">
            {(["all", "free", "premium", "inactive"] as const).map((f) => (
              <button key={f} type="button" aria-pressed={filter === f} onClick={() => setFilter(f)} className={cn("min-h-11 rounded-xl px-3 text-sm font-semibold capitalize", filter === f ? "bg-violet-500 text-white" : "bg-white/5 text-white/60")}>
                {f} ({counts[f]})
              </button>
            ))}
          </div>
        </div>
        <ul className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-4 xl:grid-cols-6">
          {shown.map((t) => (
            <li key={t.slug} className={cn("rounded-2xl border border-white/8 bg-white/[0.03] p-2.5", !t.is_active && "opacity-55")}>
              <ResumePreview variant={variantOf(t)} accent={t.color_options?.[0] ?? "#7c3aed"} className="rounded-md" />
              <div className="mt-2 flex items-start justify-between gap-1">
                <div className="min-w-0">
                  <p className="truncate text-sm font-semibold text-white">{t.name}</p>
                  <p className="truncate text-xs text-white/50">{t.category}</p>
                </div>
                {canEdit ? (
                  <button type="button" onClick={() => edit(t)} aria-label={`Edit ${t.name}`} className="flex size-9 shrink-0 items-center justify-center rounded-lg text-white/60 hover:bg-white/5 hover:text-white">
                    <Pencil className="size-4" aria-hidden="true" />
                  </button>
                ) : null}
              </div>
              <div className="mt-1 flex flex-wrap gap-1">
                <Badge tone={t.is_premium ? "amber" : "green"}>{t.is_premium ? "Premium" : "Free"}</Badge>
                {!t.is_active ? <Badge tone="red">Hidden</Badge> : null}
              </div>
            </li>
          ))}
          {!shown.length ? <li className="col-span-full py-8 text-center text-sm text-white/50">No templates match.</li> : null}
        </ul>
      </Panel>

      <div className="grid gap-6 xl:grid-cols-2">
        <Panel title="Template categories" description="Shown as filters in the template library." id="categories">
          <div className="-mx-4 overflow-x-auto sm:mx-0">
            <table className="w-full min-w-[26rem]">
              <thead className="border-b border-white/8">
                <tr>
                  <th className={th}>Name</th>
                  <th className={th}>Order</th>
                  <th className={th}>Templates</th>
                  <th className={th}>Visible</th>
                  {canEdit ? <th className={th}>
                      <span className="sr-only">Actions</span>
                    </th> : null}
                </tr>
              </thead>
              <tbody className="divide-y divide-white/5">
                {categories.length ? (
                  categories.map((c) => (
                    <CategoryRow key={c.name} category={c} canEdit={canEdit} pending={pending} run={run} />
                  ))
                ) : (
                  <EmptyRow colSpan={5}>No categories.</EmptyRow>
                )}
              </tbody>
            </table>
          </div>
          {canEdit ? (
            <form
              className="mt-4 flex gap-2"
              onSubmit={(e) => {
                e.preventDefault();
                run(() => saveCategoryAction({ name: newCategory, sortOrder: categories.length + 1 }), () => setNewCategory(""));
              }}
            >
              <label className="flex-1">
                <span className="sr-only">New category name</span>
                <input value={newCategory} onChange={(e) => setNewCategory(e.target.value)} maxLength={40} placeholder="New category, e.g. Healthcare" className={adminInput} />
              </label>
              <button type="submit" disabled={pending || newCategory.trim().length < 2} className={adminPrimary}>
                Add
              </button>
            </form>
          ) : null}
        </Panel>

        <Panel
          title="Cover letter templates"
          description="Starting points on the Cover Letters page. Use {{name}}, {{job_title}} and {{company}}."
          id="cover-templates"
          actions={
            canEdit ? (
              <button type="button" onClick={() => setCover({ name: "", description: "", body: "", is_active: true, sort_order: coverTemplates.length + 1 })} className={adminSecondary}>
                <Plus className="size-4" aria-hidden="true" />
                New
              </button>
            ) : null
          }
        >
          <ul className="divide-y divide-white/5">
            {coverTemplates.map((c) => (
              <li key={c.id} className="flex items-center justify-between gap-3 py-3">
                <div className="min-w-0">
                  <p className="truncate font-semibold text-white">{c.name}</p>
                  <p className="truncate text-xs text-white/50">{c.description || "—"}</p>
                </div>
                <div className="flex shrink-0 items-center gap-2">
                  <Badge tone={c.is_active ? "green" : "red"}>{c.is_active ? "Active" : "Hidden"}</Badge>
                  {canEdit ? (
                    <button type="button" onClick={() => setCover(c)} aria-label={`Edit ${c.name}`} className="flex size-9 items-center justify-center rounded-lg text-white/60 hover:bg-white/5 hover:text-white">
                      <Pencil className="size-4" aria-hidden="true" />
                    </button>
                  ) : null}
                </div>
              </li>
            ))}
            {!coverTemplates.length ? <li className="py-6 text-center text-sm text-white/50">No cover letter templates yet.</li> : null}
          </ul>
        </Panel>
      </div>
      {!canEdit ? <p className="text-xs text-white/45">You have read-only access. Admins and super admins can edit templates.</p> : null}

      {draft ? (
        <Drawer title={draft.isNew ? "New template" : `Edit ${draft.name}`} onClose={() => setDraft(null)}>
          <div className="mb-4 rounded-2xl bg-white/[0.04] p-3">
            <div className="mx-auto max-w-[12rem]">
              <ResumePreview
                variant={draft.layout as ResumeTemplate["variant"]}
                accent={draft.colors.split(/[\s,]+/).find((c) => /^#[0-9a-fA-F]{6}$/.test(c)) ?? "#7c3aed"}
                pairing={(fontPairingKeys as string[]).includes(draft.font) ? (draft.font as never) : undefined}
                className="rounded-md"
              />
            </div>
          </div>
          <div className="grid gap-3 sm:grid-cols-2">
            <L label="ID (lowercase, used in links)">
              <input value={draft.slug} disabled={!draft.isNew} onChange={(e) => setDraft({ ...draft, slug: e.target.value.toLowerCase() })} placeholder="e.g. aurora-teal" className={adminInput} />
            </L>
            <L label="Name">
              <input value={draft.name} onChange={(e) => setDraft({ ...draft, name: e.target.value })} maxLength={60} className={adminInput} />
            </L>
            {draft.isNew ? (
              <L label="Layout (design)">
                <select
                  value={draft.layout}
                  onChange={(e) => {
                    const base = layouts.find((l) => l.variant === e.target.value)!;
                    setDraft({ ...draft, layout: base.variant, colors: base.accents.join(", "), font: base.pairing });
                  }}
                  className={adminInput}
                >
                  {layouts.map((l) => (
                    <option key={l.variant} value={l.variant}>
                      {l.name} layout
                    </option>
                  ))}
                </select>
              </L>
            ) : null}
            <L label="Category">
              <select value={draft.category} onChange={(e) => setDraft({ ...draft, category: e.target.value })} className={adminInput}>
                {categories.map((c) => (
                  <option key={c.name} value={c.name}>
                    {c.name}
                  </option>
                ))}
              </select>
            </L>
            <L label="Default font">
              <select value={draft.font} onChange={(e) => setDraft({ ...draft, font: e.target.value })} className={adminInput}>
                {fontPairingKeys.map((k) => (
                  <option key={k} value={k}>
                    {fontPairings[k].label}
                  </option>
                ))}
              </select>
            </L>
            <L label="Colours (hex, comma-separated)">
              <input value={draft.colors} onChange={(e) => setDraft({ ...draft, colors: e.target.value })} placeholder="#7c3aed, #0f766e" className={adminInput} />
            </L>
            <L label="Order in library">
              <input type="number" value={draft.sort_order} onChange={(e) => setDraft({ ...draft, sort_order: Number(e.target.value) })} className={adminInput} />
            </L>
            <div className="sm:col-span-2">
              <L label="Description">
                <textarea value={draft.description} onChange={(e) => setDraft({ ...draft, description: e.target.value })} rows={3} maxLength={300} className={`${adminInput} h-auto py-2`} />
              </L>
            </div>
            <label className="flex items-center gap-2 text-sm text-white/80">
              <input type="checkbox" checked={draft.is_premium} onChange={(e) => setDraft({ ...draft, is_premium: e.target.checked })} className="size-4 accent-violet-500" />
              Premium template
            </label>
            <label className="flex items-center gap-2 text-sm text-white/80">
              <input type="checkbox" checked={draft.is_active} onChange={(e) => setDraft({ ...draft, is_active: e.target.checked })} className="size-4 accent-violet-500" />
              Visible in the library
            </label>
          </div>
          <p className="mt-4 rounded-xl bg-white/[0.04] p-3 text-xs text-white/55">
            Hiding a template removes it from the library; CVs already using it keep working. Premium access is enforced by the database.
          </p>
          <div className="mt-4 flex gap-2">
            <button type="button" onClick={saveDraft} disabled={pending} className={adminPrimary}>
              {pending ? <Loader2 className="size-4 animate-spin" aria-hidden="true" /> : null}
              {draft.isNew ? "Create Template" : "Save"}
            </button>
            <button type="button" onClick={() => setDraft(null)} className={adminSecondary}>
              Cancel
            </button>
          </div>
        </Drawer>
      ) : null}

      {cover ? (
        <Drawer title={cover.id ? `Edit ${cover.name}` : "New cover letter template"} onClose={() => setCover(null)}>
          <div className="space-y-3">
            <L label="Name">
              <input value={cover.name ?? ""} onChange={(e) => setCover({ ...cover, name: e.target.value })} maxLength={60} className={adminInput} />
            </L>
            <L label="Short description">
              <input value={cover.description ?? ""} onChange={(e) => setCover({ ...cover, description: e.target.value })} maxLength={200} className={adminInput} />
            </L>
            <L label="Letter text">
              <textarea value={cover.body ?? ""} onChange={(e) => setCover({ ...cover, body: e.target.value })} rows={14} maxLength={6000} className={`${adminInput} h-auto py-2 font-mono text-xs`} />
            </L>
            <label className="flex items-center gap-2 text-sm text-white/80">
              <input type="checkbox" checked={cover.is_active !== false} onChange={(e) => setCover({ ...cover, is_active: e.target.checked })} className="size-4 accent-violet-500" />
              Show to users
            </label>
          </div>
          <div className="mt-4 flex gap-2">
            <button
              type="button"
              disabled={pending}
              onClick={() => run(() => saveCoverTemplateAction({ id: cover.id, name: cover.name ?? "", description: cover.description, body: cover.body ?? "", is_active: cover.is_active !== false, sort_order: cover.sort_order }), () => setCover(null))}
              className={adminPrimary}
            >
              {pending ? <Loader2 className="size-4 animate-spin" aria-hidden="true" /> : null}
              Save
            </button>
            <button type="button" onClick={() => setCover(null)} className={adminSecondary}>
              Cancel
            </button>
          </div>
        </Drawer>
      ) : null}
    </div>
  );
}

function CategoryRow({ category, canEdit, pending, run }: { category: AdminCategoryRow; canEdit: boolean; pending: boolean; run: (task: () => Promise<Result>, after?: () => void) => void }) {
  const [name, setName] = useState(category.name);
  const [order, setOrder] = useState(category.sort_order);
  const changed = name.trim() !== category.name || order !== category.sort_order;
  return (
    <tr>
      <td className={td}>
        {canEdit ? (
          <label>
            <span className="sr-only">Category name</span>
            <input value={name} onChange={(e) => setName(e.target.value)} maxLength={40} className={`${adminInput} h-9`} />
          </label>
        ) : (
          category.name
        )}
      </td>
      <td className={td}>
        {canEdit ? (
          <label>
            <span className="sr-only">Order</span>
            <input type="number" value={order} onChange={(e) => setOrder(Number(e.target.value))} className={`${adminInput} h-9 w-20`} />
          </label>
        ) : (
          category.sort_order
        )}
      </td>
      <td className={td}>{category.template_count}</td>
      <td className={td}>
        {canEdit ? (
          <label className="flex items-center gap-2">
            <input type="checkbox" checked={category.is_active} disabled={pending} onChange={(e) => run(() => saveCategoryAction({ name: category.name, active: e.target.checked }))} className="size-4 accent-violet-500" />
            <span className="sr-only">Visible</span>
          </label>
        ) : category.is_active ? (
          "Yes"
        ) : (
          "No"
        )}
      </td>
      {canEdit ? (
        <td className={td}>
          <div className="flex justify-end gap-1">
            {changed ? (
              <button type="button" disabled={pending} onClick={() => run(() => saveCategoryAction({ name: category.name, newName: name, sortOrder: order }))} className="min-h-9 rounded-lg bg-violet-500 px-3 text-xs font-semibold text-white">
                Save
              </button>
            ) : null}
            <button
              type="button"
              disabled={pending || category.template_count > 0}
              title={category.template_count > 0 ? "Move its templates first" : "Delete"}
              onClick={() => run(() => deleteCategoryAction(category.name))}
              aria-label={`Delete ${category.name}`}
              className="flex size-9 items-center justify-center rounded-lg text-red-300 hover:bg-red-500/10 disabled:opacity-30"
            >
              <Trash2 className="size-4" aria-hidden="true" />
            </button>
          </div>
        </td>
      ) : null}
    </tr>
  );
}
