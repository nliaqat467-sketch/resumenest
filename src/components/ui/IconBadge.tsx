import type { LucideIcon } from "lucide-react";
import { cn } from "@/lib/utils";

export type IconTone = "purple" | "blue" | "pink" | "navy";
export type IconStyle = "gradient" | "soft" | "outline";

const gradients: Record<IconTone, string> = {
  purple: "from-brand-purple to-[#9f67ff]",
  blue: "from-brand-blue to-[#38bdf8]",
  pink: "from-brand-pink to-[#fb7185]",
  navy: "from-ink to-[#374151]",
};
const soft: Record<IconTone, string> = {
  purple: "bg-brand-purple/10 text-brand-purple",
  blue: "bg-brand-blue/10 text-brand-blue",
  pink: "bg-brand-pink/10 text-brand-pink",
  navy: "bg-ink/5 text-ink",
};
const outline: Record<IconTone, string> = {
  purple: "ring-brand-purple/30 text-brand-purple",
  blue: "ring-brand-blue/30 text-brand-blue",
  pink: "ring-brand-pink/30 text-brand-pink",
  navy: "ring-ink/20 text-ink",
};

const sizes = { sm: "size-9 rounded-xl [&_svg]:size-4", md: "size-12 rounded-2xl [&_svg]:size-6", lg: "size-14 rounded-2xl [&_svg]:size-7" };

/** Consistent icon container: gradient, soft or outline style. */
export function IconBadge({
  icon: Icon,
  tone = "purple",
  look = "gradient",
  size = "md",
  className,
}: {
  icon: LucideIcon;
  tone?: IconTone;
  look?: IconStyle;
  size?: keyof typeof sizes;
  className?: string;
}) {
  return (
    <span
      className={cn(
        "inline-flex shrink-0 items-center justify-center",
        sizes[size],
        look === "gradient" && cn("bg-linear-to-br text-white shadow-lg", gradients[tone]),
        look === "soft" && soft[tone],
        look === "outline" && cn("ring-1", outline[tone]),
        className,
      )}
    >
      <Icon aria-hidden="true" strokeWidth={2} />
    </span>
  );
}
