import { cn, initials } from "@/lib/utils";

/** Profile picture with a gradient-initials fallback. */
export function UserAvatar({ name, src, className }: { name: string; src?: string | null; className?: string }) {
  return (
    <span className={cn("relative inline-flex size-10 shrink-0 items-center justify-center overflow-hidden rounded-full bg-brand-gradient font-semibold text-white", className)}>
      {src ? (
        // eslint-disable-next-line @next/next/no-img-element
        <img src={src} alt="" className="size-full object-cover" />
      ) : (
        <span aria-hidden="true">{initials(name) || "?"}</span>
      )}
    </span>
  );
}

export function PlanBadge({ plan, className }: { plan: "free" | "premium" | "pro"; className?: string }) {
  const label = plan === "free" ? "Free plan" : plan === "premium" ? "Premium" : "Pro";
  return (
    <span
      className={cn(
        "inline-flex items-center rounded-full px-2.5 py-0.5 text-[0.7rem] font-bold uppercase tracking-wider",
        plan === "free" ? "bg-ink/5 text-ink-soft" : "bg-brand-gradient text-white",
        className,
      )}
    >
      {label}
    </span>
  );
}
