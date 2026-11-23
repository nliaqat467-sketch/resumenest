import { Container } from "@/components/ui/Container";
import { SectionHeading } from "@/components/ui/SectionHeading";
import { PricingCards } from "@/components/sections/PricingCards";

export function PricingPreview() {
  return (
    <section id="pricing" className="relative isolate scroll-mt-20 overflow-hidden section-y">
      <Container>
        <SectionHeading
          eyebrow="Pricing"
          title={
            <>
              Simple Plans for <span className="text-gradient">Every Career Stage</span>
            </>
          }
          description="Start free and upgrade only when you need more power."
        />
        <div className="mt-12">
          <PricingCards />
        </div>
      </Container>
    </section>
  );
}
