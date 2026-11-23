"use client";

import { RefreshCw, TriangleAlert } from "lucide-react";
import { Button } from "@/components/ui/Button";
import { Container } from "@/components/ui/Container";

/** Shown if the template library fails to load (e.g. a database hiccup). */
export default function TemplatesError({ reset }: { error: Error; reset: () => void }) {
  return (
    <Container className="flex min-h-[70vh] flex-col items-center justify-center pt-28 text-center">
      <span className="flex size-14 items-center justify-center rounded-2xl bg-amber-50 text-warning">
        <TriangleAlert className="size-7" aria-hidden="true" />
      </span>
      <h1 className="type-h2 mt-5 text-ink">Templates couldn&apos;t load</h1>
      <p className="mt-2 max-w-md text-ink-soft">Please try again. If it keeps happening, refresh the page.</p>
      <div className="mt-6 flex gap-2">
        <Button onClick={reset}>
          <RefreshCw className="size-4" aria-hidden="true" />
          Try Again
        </Button>
        <Button href="/" variant="secondary">
          Home
        </Button>
      </div>
    </Container>
  );
}
