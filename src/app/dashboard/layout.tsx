import type { Metadata } from "next";
import { redirect } from "next/navigation";
import type { ReactNode } from "react";
import { DashboardShell } from "@/components/layout/DashboardShell";
import { getDashboardUser, getOnboarding } from "@/lib/data/dashboard";

export const metadata: Metadata = {
  title: "Dashboard",
  robots: { index: false, follow: false },
};

/** Server-side guard for every /dashboard page (in addition to the middleware). */
export default async function DashboardLayout({ children }: { children: ReactNode }) {
  const [user, onboarding] = await Promise.all([getDashboardUser(), getOnboarding()]);
  if (!onboarding.completed) redirect("/onboarding");
  return <DashboardShell user={user}>{children}</DashboardShell>;
}
