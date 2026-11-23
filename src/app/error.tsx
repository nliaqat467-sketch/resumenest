"use client";

import { RefreshCw, TriangleAlert } from "lucide-react";
import { useEffect } from "react";
import { Button } from "@/components/ui/Button";
import { GradientBlobs } from "@/components/ui/GradientBlobs";

export default function ErrorPage({ error, reset }: { error: Error & { digest?: string }; reset: () => void }) {
  useEffect(() => {
    // Hook up an error-reporting service here in a later phase.
    console.error(error);
  }, [error]);

  return (
    <section className="relative isolate flex min-h-screen items-center justify-center overflow-hidden px-4 text-center">
      <GradientBlobs />
      <div className="max-w-md">
        <div className="mx-auto flex size-16 items-center justify-center rounded-3xl bg-amber-100 text-amber-600">
          <TriangleAlert className="size-8" aria-hidden="true" />
        </div>
        <h1 className="mt-6 font-display text-3xl font-bold text-ink">Something went wrong</h1>
        <p className="mt-3 text-ink-soft">An unexpected error occurred. Please try again.</p>
        <div className="mt-8 flex flex-col justify-center gap-3 sm:flex-row">
          <Button onClick={reset} size="lg">
            <RefreshCw className="size-5" aria-hidden="true" />
            Try Again
          </Button>
          <Button href="/" variant="secondary" size="lg">
            Back to Home
          </Button>
        </div>
      </div>
    </section>
  );
}
