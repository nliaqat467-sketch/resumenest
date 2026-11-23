import type { Metadata } from "next";
import { ShieldAlert } from "lucide-react";
import { logoutAction } from "@/app/(auth)/actions";
import { Button } from "@/components/ui/Button";
import { Container } from "@/components/ui/Container";
import { brand } from "@/config/brand";

export const metadata: Metadata = { title: "Account suspended", robots: { index: false } };

/** Shown when an admin has suspended the account (Admin → Users). */
export default function SuspendedPage() {
  return (
    <Container className="flex min-h-screen flex-col items-center justify-center py-16 text-center">
      <span className="flex size-16 items-center justify-center rounded-3xl bg-red-50 text-danger">
        <ShieldAlert className="size-8" aria-hidden="true" />
      </span>
      <h1 className="type-h2 mt-6 text-ink">Your account is suspended</h1>
      <p className="mt-3 max-w-md text-ink-soft">
        You can&apos;t use your account right now. If you think this is a mistake, please contact us at{" "}
        <a href={`mailto:${brand.supportEmail}`} className="font-semibold text-brand-purple underline">
          {brand.supportEmail}
        </a>
        .
      </p>
      <form action={logoutAction} className="mt-8">
        <Button type="submit" variant="secondary">
          Log Out
        </Button>
      </form>
    </Container>
  );
}
