import type { Metadata } from "next";
import { ForgotPasswordForm } from "@/components/auth/forms";
import { AuthShell } from "@/components/auth/AuthShell";

export const metadata: Metadata = {
  title: "Forgot Password",
  description: "Reset your ResumeNest password.",
};

export default async function ForgotPasswordPage({ searchParams }: { searchParams: Promise<Record<string, string | undefined>> }) {
  const params = await searchParams;
  return (
    <AuthShell title="Forgot your password?" subtitle="Enter your email and we'll send you a secure link to choose a new one.">
      <ForgotPasswordForm expired={params.status === "expired"} />
    </AuthShell>
  );
}
