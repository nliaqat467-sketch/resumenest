import type { Metadata } from "next";
import { RegisterForm } from "@/components/auth/forms";
import { AuthShell } from "@/components/auth/AuthShell";

export const metadata: Metadata = {
  title: "Create Your Free Account",
  description: "Create a free account and start building a resume that opens doors.",
};

export default async function RegisterPage({ searchParams }: { searchParams: Promise<Record<string, string | undefined>> }) {
  const params = await searchParams;
  return (
    <AuthShell title="Create your free account" subtitle="Start building a resume that opens doors.">
      <RegisterForm templateSlug={params.template} planId={params.plan} />
    </AuthShell>
  );
}
