import type { Metadata } from "next";
import { Gem } from "lucide-react";
import { PageHeader } from "@/components/layout/PageHeader";
import { Faq } from "@/components/sections/Faq";
import { FinalCta } from "@/components/sections/FinalCta";
import { PricingCards } from "@/components/sections/PricingCards";
import { Container } from "@/components/ui/Container";

export const metadata: Metadata = {
  title: "Pricing — Free, Premium and Pro Resume Builder Plans",
  description: "Start free and upgrade to Premium or Pro when you need more templates and AI tools.",
};

export default function PricingPage() {
  return (
    <>
      <PageHeader
        eyebrow={
          <>
            <Gem className="size-4" aria-hidden="true" />
            Pricing
          </>
        }
        title={
          <>
            Choose the Plan That <span className="text-gradient">Fits Your Goals</span>
          </>
        }
        description="Start free. Upgrade any time to unlock every template and the full AI career assistant."
      />
      <section className="pb-8 sm:pb-12">
        <Container>
          <PricingCards showComparison />
        </Container>
      </section>
      <Faq />
      <FinalCta />
    </>
  );
}
