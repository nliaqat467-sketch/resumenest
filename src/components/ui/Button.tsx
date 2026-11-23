import Link from "next/link";
import type { ButtonHTMLAttributes, ComponentProps, ReactNode } from "react";
import { Spinner } from "@/components/ui/Spinner";
import { cn } from "@/lib/utils";

export type ButtonVariant = "primary" | "secondary" | "dark" | "ghost" | "outline" | "gradient-outline" | "white" | "outline-light";
export type ButtonSize = "sm" | "md" | "lg" | "icon";

interface CommonProps {
  variant?: ButtonVariant;
  size?: ButtonSize;
  loading?: boolean;
  className?: string;
  children: ReactNode;
}

type LinkButtonProps = CommonProps & { href: string } & Omit<ComponentProps<typeof Link>, "href" | "className" | "children">;
type NativeButtonProps = CommonProps & { href?: undefined } & Omit<ButtonHTMLAttributes<HTMLButtonElement>, "className" | "children">;
export type ButtonProps = LinkButtonProps | NativeButtonProps;

const base =
  "group/btn inline-flex items-center justify-center gap-2 whitespace-nowrap rounded-full font-semibold transition duration-300 ease-(--ease-premium) active:scale-[0.97] disabled:pointer-events-none disabled:opacity-50 [&_svg]:transition-transform [&_svg]:duration-300";

export const buttonVariants: Record<ButtonVariant, string> = {
  primary: "shine bg-brand-gradient text-white shadow-glow hover:-translate-y-0.5 hover:shadow-[0_22px_50px_-14px_rgb(124_58_237/0.7)] [&_svg:last-child]:hover:translate-x-0.5",
  secondary: "bg-white text-ink ring-1 ring-ink/10 shadow-xs hover:-translate-y-0.5 hover:shadow-card hover:ring-brand-purple/40",
  dark: "shine bg-ink text-white hover:-translate-y-0.5 hover:bg-ink/90 hover:shadow-lift",
  ghost: "text-ink hover:bg-ink/5",
  outline: "text-ink ring-1 ring-ink/15 hover:bg-ink/[0.03] hover:ring-ink/30",
  "gradient-outline": "border-gradient text-ink hover:-translate-y-0.5 hover:shadow-glow",
  white: "shine bg-white text-brand-purple shadow-lift hover:-translate-y-0.5",
  "outline-light": "text-white ring-1 ring-white/30 hover:bg-white/10",
};

export const buttonSizes: Record<ButtonSize, string> = {
  sm: "h-10 px-4 text-sm",
  md: "h-11 px-6 text-sm sm:text-[0.95rem]",
  lg: "h-12 px-7 text-[0.95rem] sm:h-14 sm:px-8 sm:text-base",
  icon: "size-11",
};

/** The one button for the whole app. Renders a Next.js Link when `href` is given. */
export function Button(props: ButtonProps) {
  const { variant = "primary", size = "md", loading = false, className, children } = props;
  const classes = cn(base, buttonVariants[variant], buttonSizes[size], className);
  const content = (
    <>
      {loading ? <Spinner className="size-4" /> : null}
      {children}
    </>
  );

  if (props.href !== undefined) {
    const { variant: _v, size: _s, loading: _l, className: _c, children: _ch, ...linkProps } = props;
    return (
      <Link {...linkProps} className={classes}>
        {content}
      </Link>
    );
  }

  const { variant: _v, size: _s, loading: _l, className: _c, children: _ch, href: _h, disabled, ...buttonProps } = props;
  return (
    <button type="button" {...buttonProps} disabled={disabled || loading} aria-busy={loading || undefined} className={classes}>
      {content}
    </button>
  );
}
