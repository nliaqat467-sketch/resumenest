import type { InputHTMLAttributes, ReactNode, SelectHTMLAttributes, TextareaHTMLAttributes } from "react";
import { cn } from "@/lib/utils";

/** Shared input look. 16px text prevents iOS zoom on focus. */
export const inputBase =
  "w-full rounded-2xl border bg-surface text-base text-fg outline-none transition placeholder:text-fg-muted/60 focus:ring-4 disabled:opacity-60";
const ok = "border-line focus:border-brand-purple/60 focus:ring-brand-purple/12";
const bad = "border-danger/70 focus:ring-danger/15";

interface FieldProps {
  id: string;
  label: string;
  hint?: string;
  error?: string;
  children: ReactNode;
}

/** Label + control + hint/error, with the right aria wiring via ids. */
export function Field({ id, label, hint, error, children }: FieldProps) {
  return (
    <div>
      <label htmlFor={id} className="mb-1.5 block text-sm font-semibold text-fg">
        {label}
      </label>
      {children}
      {error ? (
        <p id={`${id}-error`} className="mt-1.5 text-sm text-danger">
          {error}
        </p>
      ) : hint ? (
        <p id={`${id}-hint`} className="mt-1.5 text-xs text-fg-muted">
          {hint}
        </p>
      ) : null}
    </div>
  );
}

interface InputProps extends InputHTMLAttributes<HTMLInputElement> {
  icon?: ReactNode;
  trailing?: ReactNode;
  invalid?: boolean;
}

export function Input({ icon, trailing, invalid, className, id, ...rest }: InputProps) {
  return (
    <div className={cn("flex h-12 items-center rounded-2xl border bg-surface transition focus-within:ring-4", invalid ? bad : ok, "focus-within:border-brand-purple/60", className)}>
      {icon ? (
        <span className="pl-4 text-fg-muted" aria-hidden="true">
          {icon}
        </span>
      ) : null}
      <input
        id={id}
        aria-invalid={invalid || undefined}
        aria-describedby={invalid && id ? `${id}-error` : undefined}
        {...rest}
        className="h-full min-w-0 flex-1 bg-transparent px-3.5 text-base text-fg outline-none placeholder:text-fg-muted/60"
      />
      {trailing}
    </div>
  );
}

export function Textarea({ invalid, className, ...rest }: TextareaHTMLAttributes<HTMLTextAreaElement> & { invalid?: boolean }) {
  return <textarea {...rest} aria-invalid={invalid || undefined} className={cn(inputBase, invalid ? bad : ok, "resize-y px-3.5 py-3 leading-relaxed", className)} />;
}

export function Select({ className, children, ...rest }: SelectHTMLAttributes<HTMLSelectElement>) {
  return (
    <select {...rest} className={cn(inputBase, ok, "h-12 appearance-none bg-[length:1rem] bg-[right_1rem_center] bg-no-repeat px-3.5 pr-10", className)} style={{ backgroundImage: "url(\"data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 24 24' fill='none' stroke='%236b7280' stroke-width='2'%3E%3Cpath d='m6 9 6 6 6-6'/%3E%3C/svg%3E\")" }}>
      {children}
    </select>
  );
}

export function Checkbox({ label, className, ...rest }: InputHTMLAttributes<HTMLInputElement> & { label: ReactNode }) {
  return (
    <label className={cn("flex min-h-11 cursor-pointer items-start gap-3 text-sm text-fg-muted", className)}>
      <input type="checkbox" {...rest} className="mt-0.5 size-5 shrink-0 accent-brand-purple" />
      <span>{label}</span>
    </label>
  );
}

/** Accessible on/off switch. */
export function Switch({ checked, onChange, label }: { checked: boolean; onChange: (value: boolean) => void; label: string }) {
  return (
    <button
      type="button"
      role="switch"
      aria-checked={checked}
      aria-label={label}
      onClick={() => onChange(!checked)}
      className={cn("relative inline-flex h-8 w-14 shrink-0 items-center rounded-full transition", checked ? "bg-brand-gradient" : "bg-ink/15")}
    >
      <span className={cn("inline-block size-6 rounded-full bg-white shadow transition-transform", checked ? "translate-x-7" : "translate-x-1")} />
    </button>
  );
}
