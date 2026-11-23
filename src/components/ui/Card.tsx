import type { HTMLAttributes, ReactNode } from "react";
import { cn } from "@/lib/utils";

export type CardVariant = "elevated" | "outline" | "glass" | "gradient" | "muted" | "dark";

const variants: Record<CardVariant, string> = {
  elevated: "bg-surface text-fg shadow-card ring-1 ring-line",
  outline: "bg-surface text-fg ring-1 ring-line",
  glass: "glass shadow-card",
  gradient: "border-gradient text-fg shadow-card",
  muted: "bg-surface-muted text-fg",
  dark: "bg-night-raised text-white ring-1 ring-white/10",
};

interface CardProps extends HTMLAttributes<HTMLDivElement> {
  variant?: CardVariant;
  /** Lift and glow on hover. */
  interactive?: boolean;
  padding?: "none" | "sm" | "md" | "lg";
  children: ReactNode;
}

const paddings = { none: "", sm: "p-4", md: "p-5 sm:p-6", lg: "p-6 sm:p-8" };

/** Card surface used across the app. Colors adapt to [data-theme="dark"] automatically. */
export function Card({ variant = "elevated", interactive = false, padding = "md", className, children, ...rest }: CardProps) {
  return (
    <div
      {...rest}
      className={cn(
        "relative rounded-3xl",
        variants[variant],
        paddings[padding],
        interactive && "transition duration-300 ease-(--ease-premium) hover:-translate-y-1 hover:shadow-lift",
        className,
      )}
    >
      {children}
    </div>
  );
}
