import type { Metadata } from "next";
import { ArrowRight, Sparkles } from "lucide-react";
import { PageHeader } from "@/components/layout/PageHeader";
import { AiFeatures } from "@/components/sections/AiFeatures";
import { AtsSection } from "@/components/sections/AtsSection";
import { EditorShowcase } from "@/components/sections/EditorShowcase";
import { FeatureDetails } from "@/components/sections/FeatureDetails";
import { FinalCta } from "@/components/sections/FinalCta";
import { HowItWorks } from "@/components/sections/HowItWorks";
import { Button } from "@/components/ui/Button";

export const metadata: Metadata = {
  title: "Features — AI Resume Writer, ATS Checker and Cover Letters",
  description: "AI writing tools, a live resume editor and ATS checks: everything you need to build a better resume.",
};

export default function FeaturesPage() {
  return (
    <>
      <PageHeader
        eyebrow={
          <>
            <Sparkles className="size-4" aria-hidden="true" />
            Features
          </>
        }
        title={
          <>
            Everything You Need to <span className="text-gradient">Get Hired</span>
          </>
        }
        description="Smart AI writing tools, a flexible design studio and ATS-ready structure, all in one place."
      >
        <Button href="/builder" size="lg">
          Start Building Free
          <ArrowRight className="size-5" aria-hidden="true" />
        </Button>
        <Button href="/templates" variant="secondary" size="lg">
          Browse Templates
        </Button>
      </PageHeader>
      <AiFeatures
        id="ai-tools"
        title={
          <>
            Eight AI Tools. <span className="text-gradient-light">One Career Assistant.</span>
          </>
        }
      />
      <FeatureDetails />
      <EditorShowcase />
      <AtsSection />
      <HowItWorks />
      <FinalCta />
    </>
  );
}
