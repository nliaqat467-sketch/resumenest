import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft } from "lucide-react";
import { InvoiceView } from "@/components/billing/InvoiceView";
import { getInvoice } from "@/lib/data/billing";
import { requireAuthUser } from "@/lib/data/dashboard";

export const metadata: Metadata = { title: "Invoice", robots: { index: false, follow: false } };
export const dynamic = "force-dynamic";

/** Customers can open only their own invoices (Row Level Security). */
export default async function InvoicePage({ params }: { params: Promise<{ number: string }> }) {
  const { number } = await params;
  await requireAuthUser(`/invoices/${encodeURIComponent(number)}`);
  const invoice = await getInvoice(number);
  if (!invoice) notFound();
  return (
    <div className="min-h-screen bg-mist/50 px-4 py-6 sm:px-6 print:bg-white print:p-0">
      <div className="mx-auto max-w-3xl">
        <Link href="/dashboard/billing" className="mb-2 inline-flex min-h-11 items-center gap-1.5 text-sm font-semibold text-ink-soft hover:text-ink print:hidden">
          <ArrowLeft className="size-4" aria-hidden="true" />
          Billing
        </Link>
        <InvoiceView invoice={invoice} />
      </div>
    </div>
  );
}
