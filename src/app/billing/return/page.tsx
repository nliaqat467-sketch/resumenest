import type { Metadata } from "next";
import Link from "next/link";
import { ReturnStatus } from "@/components/billing/ReturnStatus";
import { GradientBlobs } from "@/components/ui/GradientBlobs";
import { Logo } from "@/components/ui/Logo";
import { requireAuthUser } from "@/lib/data/dashboard";
import { PaymentError, confirmReturn, type ConfirmResult } from "@/lib/payments/service";

export const metadata: Metadata = { title: "Payment", robots: { index: false, follow: false } };
export const dynamic = "force-dynamic";

type Search = Promise<Record<string, string | undefined>>;

/**
 * Where Stripe/Safepay send the customer back. The URL proves nothing: the server asks
 * the gateway directly whether this checkout was paid, then applies it (once).
 */
export default async function PaymentReturnPage({ searchParams }: { searchParams: Search }) {
  const params = await searchParams;
  const user = await requireAuthUser("/dashboard/billing");
  const provider = params.provider === "stripe" || params.provider === "safepay" ? params.provider : null;
  let result: ConfirmResult = { state: "failed", message: "Payment not found." };
  if (provider && params.checkout) {
    try {
      result = await confirmReturn(provider, params.checkout, user.id, { sessionId: params.session_id ?? null, canceled: params.canceled === "1" });
    } catch (error) {
      if (!(error instanceof PaymentError)) console.error("[payment return]", error);
      // Can't reach the gateway right now: the webhook will still apply a real payment.
      result = { state: "pending" };
    }
  }
  return (
    <div className="relative isolate flex min-h-screen flex-col overflow-hidden px-4 py-6 sm:px-6">
      <GradientBlobs />
      <header className="mx-auto flex w-full max-w-md items-center justify-center">
        <Link href="/" aria-label="Go to homepage" className="rounded-lg">
          <Logo size={34} />
        </Link>
      </header>
      <main className="flex flex-1 items-center justify-center py-8">
        <ReturnStatus state={result.state} invoiceNumber={result.invoiceNumber} message={result.message} />
      </main>
    </div>
  );
}
