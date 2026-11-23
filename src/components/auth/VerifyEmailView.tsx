import { CircleCheck, MailCheck, TriangleAlert } from "lucide-react";
import { ResendVerificationForm } from "@/components/auth/forms";
import { AuthShell } from "@/components/auth/AuthShell";
import { Button } from "@/components/ui/Button";
import { safeNextPath } from "@/lib/validation";

/** Verification status screens: check inbox, success, or expired link. */
export function VerifyEmailView({ status, email, next }: { status?: string; email?: string; next?: string }) {
  const params = { email, next };
  if (status === "success") {
    return (
      <AuthShell title="Email verified!" subtitle="Your account is active. Let's personalise your experience.">
        <div className="flex flex-col items-center text-center">
          <span className="flex size-20 items-center justify-center rounded-full bg-emerald-50 text-success ring-8 ring-emerald-50/60">
            <CircleCheck className="size-10" aria-hidden="true" />
          </span>
          <p className="mt-5 text-ink-soft">Thanks for confirming your email address.</p>
          <Button href={safeNextPath(params.next, "/onboarding")} size="lg" className="mt-6 w-full">
            Continue
          </Button>
        </div>
      </AuthShell>
    );
  }

  if (status === "error") {
    return (
      <AuthShell title="Link expired" subtitle="This verification link is invalid, expired or was already used.">
        <div className="mb-6 flex justify-center">
          <span className="flex size-16 items-center justify-center rounded-full bg-amber-50 text-warning">
            <TriangleAlert className="size-8" aria-hidden="true" />
          </span>
        </div>
        <p className="mb-5 text-center text-sm text-ink-soft">Enter your email and we'll send a fresh verification link.</p>
        <ResendVerificationForm />
      </AuthShell>
    );
  }

  return (
    <AuthShell title="Check your inbox" subtitle="We sent you a verification link. Open it to activate your account.">
      <div className="flex flex-col items-center text-center">
        <span className="relative flex size-20 items-center justify-center rounded-full bg-brand-purple/10 text-brand-purple">
          <span className="absolute inset-0 animate-pulse-ring rounded-full bg-brand-purple/20" />
          <MailCheck className="relative size-10" aria-hidden="true" />
        </span>
        {params.email ? (
          <p className="mt-5 text-sm text-ink-soft">
            Sent to <span className="font-semibold text-ink">{params.email}</span>
          </p>
        ) : null}
        <ol className="mt-5 w-full space-y-2 rounded-2xl bg-mist p-4 text-left text-sm text-ink-soft">
          <li>1. Open the email from ResumeNest.</li>
          <li>2. Tap “Confirm your email”.</li>
          <li>3. You&apos;ll come straight back here to finish setting up.</li>
        </ol>
        <p className="mt-5 text-xs text-ink-soft">Can&apos;t find it? Check spam, or send a new link:</p>
      </div>
      <div className="mt-4">
        <ResendVerificationForm email={params.email} />
      </div>
    </AuthShell>
  );
}
