import type { ReactNode } from "react";
import { Badge } from "@/components/ui/Badge";
import { Reveal } from "@/components/ui/Reveal";
import { cn } from "@/lib/utils";

interface SectionHeadingProps {
  eyebrow?: ReactNode;
  title: ReactNode;
  description?: ReactNode;
  align?: "center" | "left";
  tone?: "light" | "dark";
  as?: "h1" | "h2";
  className?: string;
}

export function SectionHeading({ eyebrow, title, description, align = "center", tone = "light", as: Tag = "h2", className }: SectionHeadingProps) {
  const dark = tone === "dark";
  return (
    <div className={cn("max-w-3xl", align === "center" ? "mx-auto text-center" : "text-left", className)}>
      {eyebrow ? (
        <Reveal>
          <Badge tone={tone}>{eyebrow}</Badge>
        </Reveal>
      ) : null}
      <Reveal delay={0.06}>
        <Tag className={cn(Tag === "h1" ? "type-h1" : "type-h2", eyebrow ? "mt-5" : "", dark ? "text-white" : "text-ink")}>{title}</Tag>
      </Reveal>
      {description ? (
        <Reveal delay={0.12}>
          <p className={cn("type-lead mt-4", align === "center" && "mx-auto max-w-2xl", dark ? "text-white/70" : "text-ink-soft")}>{description}</p>
        </Reveal>
      ) : null}
    </div>
  );
}
