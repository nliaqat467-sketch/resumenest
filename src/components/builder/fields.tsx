"use client";

import { ArrowDown, ArrowUp, Plus, Trash2, X } from "lucide-react";
import { useState, type ReactNode } from "react";
import { cn } from "@/lib/utils";

export function PanelSection({ title, icon, children, action }: { title: string; icon?: ReactNode; children: ReactNode; action?: ReactNode }) {
  return (
    <section className="rounded-3xl border border-ink/5 bg-white p-4 shadow-card sm:p-5">
      <div className="mb-4 flex items-center justify-between gap-3">
        <h2 className="flex items-center gap-2 font-display text-base font-bold text-ink">
          {icon ? <span className="text-brand-purple">{icon}</span> : null}
          {title}
        </h2>
        {action}
      </div>
      {children}
    </section>
  );
}

const inputClass =
  "w-full rounded-2xl border border-ink/10 bg-white px-3.5 text-base text-ink outline-none transition placeholder:text-ink-soft/60 focus:border-brand-purple/50 focus:ring-4 focus:ring-brand-purple/10";

export function TextField({
  label,
  value,
  onChange,
  placeholder,
  type = "text",
}: {
  label: string;
  value: string;
  onChange: (value: string) => void;
  placeholder?: string;
  type?: string;
}) {
  return (
    <label className="block">
      <span className="mb-1.5 block text-xs font-semibold uppercase tracking-wider text-ink-soft">{label}</span>
      <input type={type} value={value} placeholder={placeholder} onChange={(event) => onChange(event.target.value)} className={cn(inputClass, "h-12")} />
    </label>
  );
}

export function TextArea({ label, value, onChange, rows = 4 }: { label: string; value: string; onChange: (value: string) => void; rows?: number }) {
  return (
    <label className="block">
      <span className="mb-1.5 block text-xs font-semibold uppercase tracking-wider text-ink-soft">{label}</span>
      <textarea value={value} rows={rows} onChange={(event) => onChange(event.target.value)} className={cn(inputClass, "resize-y py-3 leading-relaxed")} />
    </label>
  );
}

export function IconButton({ label, onClick, children, danger, disabled }: { label: string; onClick: () => void; children: ReactNode; danger?: boolean; disabled?: boolean }) {
  return (
    <button
      type="button"
      aria-label={label}
      title={label}
      disabled={disabled}
      onClick={onClick}
      className={cn(
        "flex size-10 shrink-0 items-center justify-center rounded-full transition disabled:opacity-30",
        danger ? "text-red-500 hover:bg-red-50" : "text-ink-soft hover:bg-ink/5 hover:text-ink",
      )}
    >
      {children}
    </button>
  );
}

export function ItemToolbar({ index, count, onMove, onRemove, label }: { index: number; count: number; onMove: (direction: -1 | 1) => void; onRemove: () => void; label: string }) {
  return (
    <div className="flex items-center">
      <IconButton label={`Move ${label} up`} onClick={() => onMove(-1)} disabled={index === 0}>
        <ArrowUp className="size-4" />
      </IconButton>
      <IconButton label={`Move ${label} down`} onClick={() => onMove(1)} disabled={index === count - 1}>
        <ArrowDown className="size-4" />
      </IconButton>
      <IconButton label={`Remove ${label}`} onClick={onRemove} danger>
        <Trash2 className="size-4" />
      </IconButton>
    </div>
  );
}

export function AddButton({ label, onClick }: { label: string; onClick: () => void }) {
  return (
    <button
      type="button"
      onClick={onClick}
      className="flex min-h-11 w-full items-center justify-center gap-2 rounded-2xl border-2 border-dashed border-brand-purple/25 text-sm font-semibold text-brand-purple transition hover:border-brand-purple/50 hover:bg-brand-purple/5"
    >
      <Plus className="size-4" aria-hidden="true" />
      {label}
    </button>
  );
}

/** Editable list of short items (skills, languages...) with custom entry and quick suggestions. */
export function ChipEditor({
  items,
  onAdd,
  onRemove,
  placeholder,
  suggestions = [],
  addLabel,
}: {
  items: string[];
  onAdd: (value: string) => void;
  onRemove: (index: number) => void;
  placeholder: string;
  suggestions?: string[];
  addLabel: string;
}) {
  const [draft, setDraft] = useState("");
  const available = suggestions.filter((item) => !items.some((existing) => existing.toLowerCase() === item.toLowerCase()));

  const submit = () => {
    const value = draft.trim();
    if (!value) return;
    if (!items.some((existing) => existing.toLowerCase() === value.toLowerCase())) onAdd(value);
    setDraft("");
  };

  return (
    <div>
      {items.length ? (
        <ul className="flex flex-wrap gap-2">
          {items.map((item, index) => (
            <li key={`${index}-${item}`} className="flex items-center gap-1 rounded-full bg-brand-purple/10 py-1 pl-3.5 pr-1 text-sm font-semibold text-brand-purple">
              {item}
              <button
                type="button"
                aria-label={`Remove ${item}`}
                onClick={() => onRemove(index)}
                className="flex size-8 items-center justify-center rounded-full hover:bg-brand-purple/15"
              >
                <X className="size-3.5" />
              </button>
            </li>
          ))}
        </ul>
      ) : (
        <p className="text-sm text-ink-soft">Nothing added yet.</p>
      )}

      <div className="mt-3 flex gap-2">
        <input
          value={draft}
          onChange={(event) => setDraft(event.target.value)}
          onKeyDown={(event) => {
            if (event.key === "Enter") {
              event.preventDefault();
              submit();
            }
          }}
          placeholder={placeholder}
          aria-label={placeholder}
          className={cn(inputClass, "h-12 min-w-0 flex-1")}
        />
        <button
          type="button"
          onClick={submit}
          className="flex h-12 shrink-0 items-center gap-1.5 rounded-2xl bg-ink px-4 text-sm font-semibold text-white transition hover:bg-ink/90"
        >
          <Plus className="size-4" aria-hidden="true" />
          {addLabel}
        </button>
      </div>

      {available.length ? (
        <div className="mt-3">
          <p className="mb-2 text-xs font-medium text-ink-soft">Quick add:</p>
          <div className="flex flex-wrap gap-1.5">
            {available.slice(0, 10).map((item) => (
              <button
                key={item}
                type="button"
                onClick={() => onAdd(item)}
                className="min-h-9 rounded-full border border-ink/10 px-3 text-xs font-medium text-ink-soft transition hover:border-brand-purple/40 hover:text-brand-purple"
              >
                + {item}
              </button>
            ))}
          </div>
        </div>
      ) : null}
    </div>
  );
}
