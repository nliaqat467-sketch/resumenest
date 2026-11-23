import Link from "next/link";
import { ArrowLeft, Check } from "lucide-react";
import type { ReactNode } from "react";
import { ResumePreview } from "@/components/resume/ResumePreview";
import { GradientBlobs } from "@/components/ui/GradientBlobs";
import { Logo } from "@/components/ui/Logo";

interface AuthShellProps {
  title: string;
  subtitle: string;
  children: ReactNode;
}

const perks = ["Professional, ATS-friendly templates", "AI writing help at every step", "Download polished PDFs"];

/** Split-screen layout for login and register. */
export function AuthShell({ title, subtitle, children }: AuthShellProps) {
  return (
    <div className="grid min-h-screen lg:grid-cols-[1fr_1.1fr]">
      {/* Brand panel (desktop) */}
      <aside data-theme="dark" className="relative isolate hidden overflow-hidden bg-aurora p-12 text-white lg:flex lg:flex-col">
        <GradientBlobs tone="dark" />
        <Link href="/" aria-label="Go to homepage" className="w-fit rounded-lg">
          <Logo tone="dark" />
        </Link>
        <div className="my-auto">
          <h2 className="max-w-md font-display text-4xl font-bold leading-tight">
            Your next opportunity starts with a <span className="text-gradient">better resume.</span>
          </h2>
          <ul className="mt-8 space-y-3">
            {perks.map((perk) => (
              <li key={perk} className="flex items-center gap-3 text-white/80">
                <span className="flex size-6 items-center justify-center rounded-full bg-white/15">
                  <Check className="size-3.5" strokeWidth={3} aria-hidden="true" />
                </span>
                {perk}
              </li>
            ))}
          </ul>
          <div className="relative mt-12 h-64">
            <div className="absolute left-0 top-6 w-40 -rotate-6 animate-float [animation-delay:-3s]">
              <ResumePreview variant="bloom" accent="#be185d" className="rounded-md shadow-2xl" />
            </div>
            <div className="absolute left-32 top-0 w-44 rotate-3 animate-float">
              <ResumePreview variant="modern" accent="#6d28d9" className="rounded-md shadow-2xl" />
            </div>
          </div>
        </div>
      </aside>

      {/* Form side */}
      <div className="relative isolate flex flex-col overflow-hidden px-4 py-6 sm:px-8">
        <GradientBlobs className="lg:hidden" />
        <div className="flex items-center justify-between">
          <Link href="/" aria-label="Go to homepage" className="rounded-lg lg:hidden">
            <Logo size={34} />
          </Link>
          <Link
            href="/"
            className="ml-auto inline-flex min-h-11 items-center gap-1.5 rounded-full px-3 text-sm font-medium text-ink-soft transition hover:bg-ink/5 hover:text-ink"
          >
            <ArrowLeft className="size-4" aria-hidden="true" />
            Back to home
          </Link>
        </div>

        <div className="mx-auto my-auto w-full max-w-md py-10">
          <div className="rounded-4xl bg-white/90 p-6 shadow-lift ring-1 ring-ink/5 backdrop-blur sm:p-8">
            <h1 className="type-h2 text-ink">{title}</h1>
            <p className="mt-2 text-sm text-ink-soft sm:text-base">{subtitle}</p>
            <div className="mt-7">{children}</div>
          </div>
        </div>
      </div>
    </div>
  );
}
