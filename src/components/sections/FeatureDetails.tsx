import { Check } from "lucide-react";
import { Container } from "@/components/ui/Container";
import { IconBadge } from "@/components/ui/IconBadge";
import { Reveal } from "@/components/ui/Reveal";
import { SectionHeading } from "@/components/ui/SectionHeading";
import { aiFeatures } from "@/config/features";
import { cn } from "@/lib/utils";

const panelTone = {
  purple: "from-brand-purple/15 via-brand-purple/5 to-brand-blue/10",
  blue: "from-brand-blue/15 via-brand-blue/5 to-brand-purple/10",
  pink: "from-brand-pink/15 via-brand-pink/5 to-brand-purple/10",
};

/** One anchored row per AI tool (targets of /features#<id> links). */
export function FeatureDetails() {
  return (
    <section className="section-y relative">
      <Container>
        <SectionHeading
          eyebrow="In detail"
          title={
            <>
              What Each Tool <span className="text-gradient">Will Do for You</span>
            </>
          }
          description="Here is how each AI tool is designed to work. They are being built in upcoming phases."
        />
        <div className="mx-auto mt-14 max-w-5xl space-y-6 sm:space-y-8">
          {aiFeatures.map((feature, index) => (
            <Reveal key={feature.id}>
              <article
                id={feature.id}
                className="scroll-mt-28 grid items-center gap-6 overflow-hidden rounded-4xl bg-white p-5 shadow-card ring-1 ring-ink/5 sm:p-8 md:grid-cols-2 md:gap-10"
              >
                <div className={cn(index % 2 === 1 && "md:order-2")}>
                  <p className="type-eyebrow text-brand-purple">{String(index + 1).padStart(2, "0")} · AI tool</p>
                  <h3 className="type-h3 mt-2 text-ink">{feature.title}</h3>
                  <p className="type-body mt-3 text-ink-soft">{feature.description}</p>
                  <ul className="mt-5 space-y-2.5">
                    {feature.highlights.map((item) => (
                      <li key={item} className="flex items-center gap-3 text-sm font-medium text-ink">
                        <span className="flex size-5 items-center justify-center rounded-full bg-brand-purple/10 text-brand-purple">
                          <Check className="size-3" strokeWidth={3} aria-hidden="true" />
                        </span>
                        {item}
                      </li>
                    ))}
                  </ul>
                </div>
                <div
                  aria-hidden="true"
                  className={cn("relative flex min-h-48 items-center justify-center overflow-hidden rounded-3xl bg-linear-to-br sm:min-h-56", panelTone[feature.tone])}
                >
                  <div className="absolute inset-0 bg-grid opacity-70" />
                  <div className="absolute size-40 animate-pulse rounded-full bg-white/60 blur-2xl" />
                  <IconBadge icon={feature.icon} tone={feature.tone} size="lg" className="relative size-20 rounded-3xl [&_svg]:size-10" />
                  {feature.highlights.slice(0, 2).map((item, i) => (
                    <span
                      key={item}
                      className={cn(
                        "absolute rounded-full bg-white px-3 py-1.5 text-xs font-semibold text-ink shadow-card",
                        i === 0 ? "left-[8%] top-[18%] animate-float" : "bottom-[16%] right-[8%] animate-float [animation-delay:-3s]",
                      )}
                    >
                      {item}
                    </span>
                  ))}
                </div>
              </article>
            </Reveal>
          ))}
        </div>
      </Container>
    </section>
  );
}
