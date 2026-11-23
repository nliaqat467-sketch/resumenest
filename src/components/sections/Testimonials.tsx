import { Info, Quote } from "lucide-react";
import { Container } from "@/components/ui/Container";
import { Reveal } from "@/components/ui/Reveal";
import { SectionHeading } from "@/components/ui/SectionHeading";
import { sampleTestimonials, testimonialsDisclaimer } from "@/config/testimonials";
import { cn, initials } from "@/lib/utils";

export function Testimonials() {
  return (
    <section id="testimonials" className="relative isolate scroll-mt-20 overflow-hidden bg-mist/60 section-y">
      <Container>
        <SectionHeading
          eyebrow="Testimonials"
          title={
            <>
              Designed for <span className="text-gradient">Job Seekers Like You</span>
            </>
          }
          description="Here is how the experience is meant to feel."
        />

        <Reveal>
          <p className="mx-auto mt-6 flex max-w-xl items-start justify-center gap-2 rounded-2xl bg-amber-50 px-4 py-3 text-sm text-amber-900 ring-1 ring-amber-200">
            <Info className="mt-0.5 size-4 shrink-0" aria-hidden="true" />
            <span>{testimonialsDisclaimer}</span>
          </p>
        </Reveal>

        <div className="mt-12 grid gap-5 md:grid-cols-3 md:gap-6">
          {sampleTestimonials.map((item, index) => (
            <Reveal key={item.name} delay={index * 0.08} className="h-full">
              <figure
                className={cn(
                  "relative flex h-full flex-col rounded-[2rem] p-6 transition duration-500 ease-(--ease-premium) hover:-translate-y-1.5 sm:p-8",
                  index === 1 ? "bg-aurora text-white shadow-lift md:-translate-y-4 md:hover:-translate-y-5" : "bg-white shadow-card ring-1 ring-ink/5 hover:shadow-lift",
                )}
              >
                {item.isSample ? (
                  <span className={cn("absolute right-5 top-5 rounded-full px-2.5 py-1 text-[0.65rem] font-bold uppercase tracking-wider", index === 1 ? "bg-white/10 text-white/70" : "bg-ink/5 text-ink-soft")}>
                    Sample
                  </span>
                ) : null}
                <Quote className={cn("size-9", index === 1 ? "text-brand-purple-light/60" : "text-brand-purple/30")} aria-hidden="true" />
                <blockquote className={cn("mt-4 flex-1 text-base leading-relaxed", index === 1 ? "text-white/90" : "text-ink")}>{item.quote}</blockquote>
                <figcaption className={cn("mt-6 flex items-center gap-3 border-t pt-5", index === 1 ? "border-white/10" : "border-ink/5")}>
                  <span className="flex size-11 items-center justify-center rounded-full bg-brand-gradient text-sm font-bold text-white">
                    {initials(item.name)}
                  </span>
                  <span>
                    <span className={cn("block text-sm font-semibold", index === 1 ? "text-white" : "text-ink")}>{item.name}</span>
                    <span className={cn("block text-xs", index === 1 ? "text-white/60" : "text-ink-soft")}>{item.role}</span>
                  </span>
                </figcaption>
              </figure>
            </Reveal>
          ))}
        </div>
      </Container>
    </section>
  );
}
