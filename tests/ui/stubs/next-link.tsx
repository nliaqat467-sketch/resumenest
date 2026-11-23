import type { AnchorHTMLAttributes, ReactNode } from "react";

type Props = AnchorHTMLAttributes<HTMLAnchorElement> & {
  href: string | { pathname?: string };
  prefetch?: boolean;
  replace?: boolean;
  scroll?: boolean;
  children?: ReactNode;
};

export default function Link({ href, prefetch: _p, replace: _r, scroll: _s, children, ...rest }: Props) {
  const url = typeof href === "string" ? href : href.pathname ?? "/";
  return (
    <a href={url} data-next-link="1" {...rest}>
      {children}
    </a>
  );
}
