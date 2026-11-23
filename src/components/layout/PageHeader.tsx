import type { ReactNode } from "react";
import { Container } from "@/components/ui/Container";
import { GradientBlobs } from "@/components/ui/GradientBlobs";
import { SectionHeading } from "@/components/ui/SectionHeading";

interface PageHeaderProps {
  eyebrow?: ReactNode;
  title: ReactNode;
  description?: ReactNode;
  children?: ReactNode;
}

/** Branded header used at the top of inner pages (templates, features, pricing...). */
export function PageHeader({ eyebrow, title, description, children }: PageHeaderProps) {
  return (
    <section className="relative isolate overflow-hidden pt-32 pb-10 sm:pt-40 sm:pb-14">
      <GradientBlobs />
      <div aria-hidden="true" className="pointer-events-none absolute -top-32 left-1/2 -z-10 size-[36rem] -translate-x-1/2 rounded-full bg-brand-purple/15 blur-[120px]" />
      <Container>
        <SectionHeading as="h1" eyebrow={eyebrow} title={title} description={description} />
        {children ? <div className="mt-8 flex flex-wrap justify-center gap-3">{children}</div> : null}
      </Container>
    </section>
  );
}
