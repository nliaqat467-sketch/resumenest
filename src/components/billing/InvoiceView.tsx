"use client";

import { Printer } from "lucide-react";
import { formatMoney } from "@/config/pricing";
import { fmtDate } from "@/lib/billing/preview";
import type { InvoiceItem } from "@/types/billing";

/** A printable invoice ("Print / Save as PDF" uses the browser's print dialog). */
export function InvoiceView({ invoice }: { invoice: InvoiceItem }) {
  const s = invoice.seller;
  return (
    <div>
      <div className="mb-4 flex justify-end print:hidden">
        <button type="button" onClick={() => window.print()} className="inline-flex min-h-11 items-center gap-2 rounded-full bg-ink px-5 text-sm font-semibold text-white">
          <Printer className="size-4" aria-hidden="true" />
          Print / Save as PDF
        </button>
      </div>
      <article className="rounded-3xl bg-white p-6 text-ink shadow-card ring-1 ring-ink/8 sm:p-10 print:rounded-none print:p-0 print:shadow-none print:ring-0" aria-labelledby="invoice-title">
        <header className="flex flex-col gap-6 sm:flex-row sm:justify-between">
          <div>
            <p className="font-display text-xl font-bold">{s.name || s.app}</p>
            {s.address ? <p className="mt-1 whitespace-pre-line text-sm text-ink-soft">{s.address}</p> : null}
            {s.email ? <p className="text-sm text-ink-soft">{s.email}</p> : null}
            {s.tax_id ? <p className="text-sm text-ink-soft">Tax ID: {s.tax_id}</p> : null}
          </div>
          <div className="sm:text-right">
            <h1 id="invoice-title" className="font-display text-3xl font-extrabold tracking-tight">Invoice</h1>
            <p className="mt-1 text-sm font-semibold">{invoice.number}</p>
            <p className="text-sm text-ink-soft">Issued {fmtDate(invoice.issued_at)}</p>
            <p className="mt-2 inline-block rounded-full bg-emerald-50 px-3 py-0.5 text-xs font-bold uppercase text-emerald-700">{invoice.status === "paid" ? "Paid" : "Refunded"}</p>
          </div>
        </header>
        <section className="mt-8">
          <p className="text-xs font-semibold uppercase tracking-wider text-ink-soft">Billed to</p>
          <p className="mt-1 font-semibold">{invoice.customer_name || invoice.customer_email}</p>
          {invoice.customer_name ? <p className="text-sm text-ink-soft">{invoice.customer_email}</p> : null}
        </section>
        <div className="mt-8">
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b border-ink/10 text-left text-xs uppercase tracking-wider text-ink-soft">
                <th className="py-2 font-semibold">Description</th>
                <th className="hidden py-2 font-semibold sm:table-cell">Period</th>
                <th className="py-2 text-right font-semibold">Amount</th>
              </tr>
            </thead>
            <tbody>
              <tr className="border-b border-ink/10">
                <td className="py-3 pr-3">
                  {s.app ?? "Subscription"} — {invoice.plan_name} plan ({invoice.billing_interval})
                  <span className="mt-0.5 block text-xs text-ink-soft sm:hidden">
                    {fmtDate(invoice.period_start)} – {fmtDate(invoice.period_end)}
                  </span>
                </td>
                <td className="hidden py-3 sm:table-cell">
                  {fmtDate(invoice.period_start)} – {fmtDate(invoice.period_end)}
                </td>
                <td className="whitespace-nowrap py-3 text-right">{formatMoney(invoice.amount, invoice.currency)}</td>
              </tr>
            </tbody>
            <tfoot>
              <tr>
                <td className="pt-4 text-right font-semibold sm:hidden">
                  Total paid
                </td>
                <td colSpan={2} className="hidden pt-4 text-right font-semibold sm:table-cell">
                  Total paid
                </td>
                <td className="whitespace-nowrap pl-4 pt-4 text-right font-display text-lg font-bold">{formatMoney(invoice.amount, invoice.currency)}</td>
              </tr>
            </tfoot>
          </table>
        </div>
        <p className="mt-8 text-sm text-ink-soft">
          Paid with {invoice.provider === "stripe" ? "card via Stripe" : invoice.provider === "safepay" ? "Safepay" : invoice.provider}. Currency: {invoice.currency}.
        </p>
        {s.footer ? <p className="mt-6 border-t border-ink/10 pt-4 text-center text-sm text-ink-soft">{s.footer}</p> : null}
      </article>
    </div>
  );
}
