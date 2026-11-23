import { Compass } from "lucide-react";
import { MarketingShell } from "@/components/layout/MarketingShell";
import { Button } from "@/components/ui/Button";
import { Container } from "@/components/ui/Container";
import { GradientBlobs } from "@/components/ui/GradientBlobs";

export default function NotFound() {
  return (
    <MarketingShell>
      <section className="relative isolate flex min-h-[80vh] items-center overflow-hidden pt-28 pb-16">
        <GradientBlobs />
        <Container className="text-center">
          <div className="mx-auto flex size-16 items-center justify-center rounded-3xl bg-brand-gradient text-white shadow-glow">
            <Compass className="size-8" aria-hidden="true" />
          </div>
          <p className="mt-8 font-display text-7xl font-extrabold text-gradient sm:text-8xl">404</p>
          <h1 className="mt-4 font-display text-2xl font-bold text-ink sm:text-3xl">This page took a different career path.</h1>
          <p className="mx-auto mt-3 max-w-md text-ink-soft">
            The page you are looking for does not exist or has moved.
          </p>
          <div className="mt-8 flex flex-col justify-center gap-3 sm:flex-row">
            <Button href="/" size="lg">
              Back to Home
            </Button>
            <Button href="/templates" variant="secondary" size="lg">
              Explore Templates
            </Button>
          </div>
        </Container>
      </section>
    </MarketingShell>
  );
}
