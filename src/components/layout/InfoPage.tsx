import type { ReactNode } from "react";
import { Info } from "lucide-react";
import { PageHeader } from "@/components/layout/PageHeader";
import { Container } from "@/components/ui/Container";

export interface InfoSection {
  heading: string;
  body: ReactNode;
}

interface InfoPageProps {
  eyebrow: string;
  title: ReactNode;
  description?: string;
  notice?: string;
  sections: InfoSection[];
  children?: ReactNode;
}

/** Simple, branded content page (About, Contact, Privacy, Terms). */
export function InfoPage({ eyebrow, title, description, notice, sections, children }: InfoPageProps) {
  return (
    <>
      <PageHeader eyebrow={eyebrow} title={title} description={description} />
      <section className="pb-20 sm:pb-28">
        <Container className="max-w-3xl">
          {notice ? (
            <p className="mb-8 flex items-start gap-2 rounded-2xl bg-amber-50 px-4 py-3 text-sm text-amber-900 ring-1 ring-amber-200">
              <Info className="mt-0.5 size-4 shrink-0" aria-hidden="true" />
              <span>{notice}</span>
            </p>
          ) : null}
          <div className="space-y-5">
            {sections.map((section) => (
              <article key={section.heading} className="rounded-3xl border border-white bg-white p-6 shadow-card sm:p-8">
                <h2 className="font-display text-xl font-bold text-ink">{section.heading}</h2>
                <div className="mt-3 space-y-3 text-base leading-relaxed text-ink-soft">{section.body}</div>
              </article>
            ))}
          </div>
          {children}
        </Container>
      </section>
    </>
  );
}
