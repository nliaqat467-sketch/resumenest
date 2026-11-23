import { useId } from "react";
import { brand } from "@/config/brand";
import { cn } from "@/lib/utils";

interface LogoProps {
  tone?: "light" | "dark";
  showName?: boolean;
  size?: number;
  className?: string;
}

/**
 * Brand logo. Uses `brand.logo.imageSrc` when set, otherwise a built-in gradient mark.
 * The gradient reads the brand colors from the CSS theme in globals.css.
 */
export function Logo({ tone = "light", showName = true, size = 40, className }: LogoProps) {
  const gradientId = `logo-${useId().replace(/:/g, "")}`;

  return (
    <span className={cn("inline-flex items-center gap-2.5", className)}>
      {brand.logo.imageSrc ? (
        // eslint-disable-next-line @next/next/no-img-element
        <img src={brand.logo.imageSrc} alt="" width={size} height={size} className="shrink-0" />
      ) : (
        <svg width={size} height={size} viewBox="0 0 40 40" fill="none" aria-hidden="true" className="shrink-0">
          <defs>
            <linearGradient id={gradientId} x1="2" y1="2" x2="38" y2="38" gradientUnits="userSpaceOnUse">
              <stop offset="0" style={{ stopColor: "var(--color-brand-purple)" }} />
              <stop offset="0.55" style={{ stopColor: "var(--color-brand-blue)" }} />
              <stop offset="1" style={{ stopColor: "var(--color-brand-pink)" }} />
            </linearGradient>
          </defs>
          <rect width="40" height="40" rx="12" fill={`url(#${gradientId})`} />
          <path
            d="M13.5 10.5h8.2l5.8 5.8v11.2a2 2 0 0 1-2 2h-12a2 2 0 0 1-2-2v-15a2 2 0 0 1 2-2Z"
            fill="#fff"
            fillOpacity="0.95"
          />
          <path d="M16 21.5h8M16 25h5" stroke="#7c3aed" strokeWidth="1.6" strokeLinecap="round" />
          <path d="M29.5 7.5l.9 2.1 2.1.9-2.1.9-.9 2.1-.9-2.1-2.1-.9 2.1-.9.9-2.1Z" fill="#fff" />
        </svg>
      )}
      {showName ? (
        <span
          className={cn(
            "font-display text-[1.05rem] font-bold tracking-tight sm:text-lg",
            tone === "dark" ? "text-white" : "text-ink",
          )}
        >
          {brand.name}
        </span>
      ) : null}
    </span>
  );
}
