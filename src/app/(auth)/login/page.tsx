import type { Metadata } from "next";
import { LoginForm } from "@/components/auth/forms";
import { AuthShell } from "@/components/auth/AuthShell";
import { safeNextPath } from "@/lib/validation";

export const metadata: Metadata = {
  title: "Log In",
  description: "Log in to continue building your resume.",
};

export default async function LoginPage({ searchParams }: { searchParams: Promise<Record<string, string | undefined>> }) {
  const params = await searchParams;
  return (
    <AuthShell title="Welcome back" subtitle="Log in to continue building your resume.">
      <LoginForm next={safeNextPath(params.next)} reason={params.reason} />
    </AuthShell>
  );
}
