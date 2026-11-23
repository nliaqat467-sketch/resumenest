import { AiFeatures } from "@/components/sections/AiFeatures";
import { AtsSection } from "@/components/sections/AtsSection";
import { EditorShowcase } from "@/components/sections/EditorShowcase";
import { Faq } from "@/components/sections/Faq";
import { FinalCta } from "@/components/sections/FinalCta";
import { Hero } from "@/components/sections/Hero";
import { HowItWorks } from "@/components/sections/HowItWorks";
import { PricingPreview } from "@/components/sections/PricingPreview";
import { TemplateShowcase } from "@/components/sections/TemplateShowcase";
import { Testimonials } from "@/components/sections/Testimonials";
import { TrustStrip } from "@/components/sections/TrustStrip";
import type { Metadata } from "next";
import { JsonLd } from "@/components/seo/JsonLd";
import { brand } from "@/config/brand";
import { faqItems } from "@/config/faq";
import { pricingPlans } from "@/config/pricing";
import { publicEnv } from "@/lib/env";
import { ensureRuntime } from "@/lib/platform/load";

export const metadata: Metadata = {
  title: { absolute: `${brand.name} | AI Resume Builder with ATS-Friendly Templates` },
  description:
    "Create a professional, ATS-friendly resume in minutes. 36 designer templates, AI writing for your summary and experience, cover letters, an ATS checker and instant PDF downloads. Start free.",
  alternates: { canonical: "/" },
};

export default async function HomePage() {
  await ensureRuntime();
  const structured = [
    {
      "@context": "https://schema.org",
      "@type": "SoftwareApplication",
      name: brand.name,
      applicationCategory: "BusinessApplication",
      operatingSystem: "Web",
      url: publicEnv.siteUrl,
      description: brand.description,
      offers: pricingPlans.map((p) => ({ "@type": "Offer", name: p.name, price: p.price.monthly, priceCurrency: "USD", url: `${publicEnv.siteUrl}/pricing` })),
    },
    { "@context": "https://schema.org", "@type": "Organization", name: brand.name, url: publicEnv.siteUrl, logo: `${publicEnv.siteUrl}/apple-icon.png`, email: brand.supportEmail },
    {
      "@context": "https://schema.org",
      "@type": "FAQPage",
      mainEntity: faqItems.map((f) => ({ "@type": "Question", name: f.question, acceptedAnswer: { "@type": "Answer", text: f.answer } })),
    },
  ];
  return (
    <>
      <JsonLd data={structured} />
      <Hero />
      <TrustStrip />
      <TemplateShowcase />
      <AiFeatures />
      <HowItWorks />
      <EditorShowcase />
      <AtsSection />
      <PricingPreview />
      <Testimonials />
      <Faq />
      <FinalCta />
    </>
  );
}
