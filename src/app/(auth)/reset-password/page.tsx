import type { Metadata } from "next";
import Link from "next/link";
import { FormMessage } from "@/components/auth/AuthFields";
import { ResetPasswordForm } from "@/components/auth/forms";
import { AuthShell } from "@/components/auth/AuthShell";
import { getAuthUser } from "@/lib/data/dashboard";
import { isSupabaseConfigured } from "@/lib/supabase/config";

export const metadata: Metadata = {
  title: "Choose a New Password",
  robots: { index: false, follow: false },
};

/** Reached from the emailed reset link (/auth/confirm signs the user in for this one step). */
export default async function ResetPasswordPage() {
  const user = isSupabaseConfigured ? await getAuthUser() : null;
  return (
    <AuthShell title="Choose a new password" subtitle="Make it strong. You'll use it to log in from now on.">
      {isSupabaseConfigured && !user ? (
        <FormMessage tone="error">
          This reset link has expired or was already used.{" "}
          <Link href="/forgot-password" className="font-semibold underline">
            Request a new link
          </Link>
        </FormMessage>
      ) : (
        <ResetPasswordForm />
      )}
    </AuthShell>
  );
}
