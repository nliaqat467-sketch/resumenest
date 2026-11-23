import type { ReactNode } from "react";
import { cn } from "@/lib/utils";

interface BadgeProps {
  children: ReactNode;
  tone?: "light" | "dark" | "solid" | "success" | "warning";
  className?: string;
}

const tones = {
  light: "border border-brand-purple/20 bg-white/80 text-brand-purple",
  dark: "border border-white/15 bg-white/10 text-white",
  solid: "bg-brand-gradient text-white shadow-glow",
  success: "bg-emerald-50 text-emerald-700 ring-1 ring-emerald-200",
  warning: "bg-amber-50 text-amber-800 ring-1 ring-amber-200",
};

export function Badge({ children, tone = "light", className }: BadgeProps) {
  return (
    <span className={cn("inline-flex items-center gap-2 rounded-full px-3.5 py-1.5 text-xs font-semibold backdrop-blur sm:text-[0.8125rem]", tones[tone], className)}>
      {children}
    </span>
  );
}
