import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { OnboardingFlow } from "@/components/onboarding/OnboardingFlow";
import { GradientBlobs } from "@/components/ui/GradientBlobs";
import { Logo } from "@/components/ui/Logo";
import { getDashboardUser, getOnboarding } from "@/lib/data/dashboard";

export const metadata: Metadata = {
  title: "Welcome",
  robots: { index: false, follow: false },
};

export default async function OnboardingPage() {
  const [user, onboarding] = await Promise.all([getDashboardUser(), getOnboarding()]);
  if (onboarding.completed) redirect("/dashboard");

  return (
    <div className="relative isolate flex min-h-screen flex-col overflow-hidden px-4 py-6 sm:px-6">
      <GradientBlobs />
      <header className="mx-auto flex w-full max-w-2xl items-center justify-between">
        <Link href="/" aria-label="Go to homepage" className="rounded-lg">
          <Logo size={34} />
        </Link>
      </header>
      <main className="flex flex-1 items-center py-8">
        <OnboardingFlow firstName={user.firstName} />
      </main>
    </div>
  );
}
