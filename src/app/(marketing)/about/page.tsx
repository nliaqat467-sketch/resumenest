import type { Metadata } from "next";
import { InfoPage } from "@/components/layout/InfoPage";
import { Button } from "@/components/ui/Button";
import { brand } from "@/config/brand";

export const metadata: Metadata = {
  title: "About Us",
  description: `Learn about ${brand.name} and our mission to help people land their next opportunity.`,
};

export default function AboutPage() {
  return (
    <InfoPage
      eyebrow="About Us"
      title={
        <>
          Helping You Tell Your <span className="text-gradient">Career Story</span>
        </>
      }
      description={`${brand.name} combines beautiful design with helpful AI so anyone can create a resume they are proud of.`}
      sections={[
        {
          heading: "Our mission",
          body: (
            <p>
              A great resume should not require design skills or hours of rewriting. We are building tools that make
              it simple to present your experience clearly, confidently and beautifully.
            </p>
          ),
        },
        {
          heading: "What we believe",
          body: (
            <p>
              You stay in control. AI suggests, you decide. Every template is built to be readable by people and by
              applicant tracking systems.
            </p>
          ),
        },
        {
          heading: "Where we are today",
          body: (
            <p>
              {brand.name} is in active development. Accounts, saved resumes and AI tools are rolling out in upcoming
              releases.
            </p>
          ),
        },
      ]}
    >
      <div className="mt-10 text-center">
        <Button href="/templates" size="lg">
          Explore Templates
        </Button>
      </div>
    </InfoPage>
  );
}
