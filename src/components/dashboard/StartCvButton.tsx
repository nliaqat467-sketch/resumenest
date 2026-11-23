"use client";

import { useRouter } from "next/navigation";
import { PenLine } from "lucide-react";
import { useTransition } from "react";
import { createResumeAction } from "@/app/dashboard/resumes/actions";
import { Button } from "@/components/ui/Button";
import { toast } from "@/components/ui/Toaster";
import type { ResumeDesign } from "@/lib/resume/document";

/** Creates a CV in the account from a template (+ chosen style) and opens it in the editor. */
export function StartCvButton({
  templateSlug,
  design,
  label = "Start My CV",
  variant = "primary",
  className,
}: {
  templateSlug: string;
  design?: Partial<ResumeDesign>;
  label?: string;
  variant?: "primary" | "secondary";
  className?: string;
}) {
  const router = useRouter();
  const [pending, startTransition] = useTransition();
  const start = () =>
    startTransition(async () => {
      const result = await createResumeAction({ templateSlug, design });
      if (result.ok && result.id) router.push(`/editor/${result.id}`);
      else if (result.code === "limit") {
        toast.error(result.message ?? "CV limit reached.");
        router.push("/dashboard/resumes");
      } else toast.error(result.message ?? "Couldn't create the CV.");
    });
  return (
    <Button onClick={start} loading={pending} variant={variant} className={className}>
      <PenLine className="size-4" aria-hidden="true" />
      {pending ? "Creating…" : label}
    </Button>
  );
}
