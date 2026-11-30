"use client";

import { visibleTikitiBillToEmail } from "@/constants/billing";
import { BRAND } from "@/constants/branding";
import { ORGANIZER_COPY, invoiceStatusLabel } from "@/constants/organizerCopy";
import type { InvoiceLineItems, OrganizerInvoiceRecord } from "@/server/invoices/types";

function formatMoney(amount: number, currency: string) {
  return new Intl.NumberFormat("en-ZA", {
    style: "currency",
    currency,
    minimumFractionDigits: 2,
  }).format(amount);
}

function formatDate(iso: string) {
  return new Date(iso).toLocaleString("en-ZA", {
    dateStyle: "medium",
    timeStyle: "short",
  });
}

type BillParty = {
  legalName?: string;
  tradingAs?: string;
  email?: string;
  vatNumber?: string;
  address?: string;
  companyName?: string;
  name?: string;
  surname?: string;
  cellphone?: string;
};

type InvoiceDocumentProps = {
  invoice: OrganizerInvoiceRecord;
  showPrintButton?: boolean;
};

const statusBadgeClass: Record<string, string> = {
  draft: "badge badge-outline badge-success uppercase",
  issued: "badge badge-warning badge-soft uppercase",
  paid: "badge badge-success badge-soft uppercase",
  void: "badge badge-ghost uppercase",
};

export default function InvoiceDocument({ invoice, showPrintButton = true }: InvoiceDocumentProps) {
  const lineItems = invoice.line_items as InvoiceLineItems;
  const billTo = invoice.bill_to as BillParty;
  const billToEmail = visibleTikitiBillToEmail(billTo.email);
  const seller = invoice.seller as BillParty;

  return (
    <article className="card card-border bg-base-100 shadow-md overflow-hidden print:shadow-none print:border-0">
      <div className="card-body gap-0 p-0 [&_p]:grow-0">
      <header className="border-b border-base-300 px-6 py-5 sm:px-8 sm:py-6 flex flex-col sm:flex-row sm:items-start sm:justify-between gap-4">
        <div>
          <p className="text-sm font-semibold uppercase tracking-wide text-primary">{BRAND.name}</p>
          <h1 className="text-2xl font-bold text-base-content mt-1">{ORGANIZER_COPY.invoice.cardTitle}</h1>
          <p className="text-sm text-base-content/70 mt-1">Invoice #{invoice.invoice_number}</p>
        </div>
        <div className="text-left sm:text-right space-y-2">
          <span className={statusBadgeClass[invoice.status] ?? "badge badge-ghost uppercase"}>
            {invoiceStatusLabel(invoice.status)}
          </span>
          <p className="text-sm text-base-content/70">
            {invoice.status === "draft" ? "Created" : "Issued"} {formatDate(invoice.issued_at)}
          </p>
          {showPrintButton && (
            <button
              type="button"
              onClick={() => window.print()}
              className="btn btn-ghost btn-sm print:hidden mt-2 text-primary"
            >
              {ORGANIZER_COPY.invoice.downloadCta}
            </button>
          )}
        </div>
      </header>

      <div className="grid sm:grid-cols-2 gap-6 px-6 py-5 sm:px-8 border-b border-base-300 bg-base-200/50">
        <div>
          <p className="text-xs font-bold uppercase text-base-content/70 mb-2">Bill to</p>
          <p className="font-semibold text-base-content">{billTo.legalName ?? billTo.tradingAs ?? BRAND.name}</p>
          {billTo.tradingAs && billTo.legalName && (
            <p className="text-sm text-base-content/70">Trading as {billTo.tradingAs}</p>
          )}
          {billToEmail && (
            <p className="text-sm text-base-content/70 mt-1">
              <a className="font-semibold text-primary hover:underline" href={`mailto:${billToEmail}`}>
                {billToEmail}
              </a>
            </p>
          )}
          {billTo.vatNumber && <p className="text-sm text-base-content/70">VAT: {billTo.vatNumber}</p>}
          {billTo.address && <p className="text-sm text-base-content/70">{billTo.address}</p>}
        </div>
        <div>
          <p className="text-xs font-bold uppercase text-base-content/70 mb-2">From (organizer)</p>
          <p className="font-semibold text-base-content">
            {seller.companyName ||
              [seller.name, seller.surname].filter(Boolean).join(" ") ||
              "Event organizer"}
          </p>
          {seller.email && <p className="text-sm text-base-content/70 mt-1">{seller.email}</p>}
          {seller.cellphone && <p className="text-sm text-base-content/70">{seller.cellphone}</p>}
        </div>
      </div>

      <div className="px-6 py-4 sm:px-8 border-b border-base-300">
        <p className="text-xs font-bold uppercase text-base-content/70 mb-1">Event</p>
        <p className="font-semibold text-base-content">{lineItems.event.title}</p>
        <p className="text-sm text-base-content/70">{formatDate(lineItems.event.date)} · {lineItems.event.location}</p>
      </div>

      <div className="px-6 py-5 sm:px-8">
        <h2 className="text-sm font-bold uppercase text-base-content/70 mb-3">Ticket sales by type</h2>
        <div className="overflow-x-auto">
          <table className="table table-zebra">
            <thead>
              <tr>
                <th>Ticket type</th>
                <th className="text-right">Unit price</th>
                <th className="text-right">Qty</th>
                <th className="text-right">Amount</th>
              </tr>
            </thead>
            <tbody>
              {lineItems.byTicketType.map((row) => (
                <tr key={row.ticketTypeId ?? row.name}>
                  <td className="text-base-content">{row.name}</td>
                  <td className="text-right tabular-nums">
                    {formatMoney(row.unitPrice, invoice.currency)}
                  </td>
                  <td className="text-right tabular-nums">{row.quantity}</td>
                  <td className="text-right tabular-nums font-medium">
                    {formatMoney(row.lineTotal, invoice.currency)}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      <div className="px-6 pb-5 sm:px-8">
        <h2 className="text-sm font-bold uppercase text-base-content/70 mb-3">Purchases (audit trail)</h2>
        <div className="overflow-x-auto max-h-64 overflow-y-auto border border-base-300 rounded-box">
          <table className="table table-zebra table-pin-rows table-xs">
            <thead>
              <tr>
                <th>Date</th>
                <th>Paystack ref</th>
                <th>Buyer</th>
                <th className="text-right">Tickets</th>
                <th className="text-right">Revenue</th>
                <th className="text-right">Platform fee</th>
              </tr>
            </thead>
            <tbody>
              {lineItems.byPurchase.map((row) => (
                <tr key={row.paystackReference ?? row.ticketIds.join("-")}>
                  <td className="whitespace-nowrap">{formatDate(row.purchasedAt)}</td>
                  <td className="font-mono text-[11px] max-w-[8rem] truncate" title={row.paystackReference ?? undefined}>
                    {row.paystackReference ?? "—"}
                  </td>
                  <td className="max-w-[10rem] truncate">{row.buyerEmail}</td>
                  <td className="text-right tabular-nums">{row.ticketCount}</td>
                  <td className="text-right tabular-nums">
                    {formatMoney(row.ticketRevenue, invoice.currency)}
                  </td>
                  <td className="text-right tabular-nums">
                    {formatMoney(row.serviceFee, invoice.currency)}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      <footer className="px-6 py-5 sm:px-8 bg-base-200 border-t border-base-300 space-y-2 text-sm">
        <div className="flex justify-between">
          <span className="text-base-content/70">Gross ticket revenue</span>
          <span className="font-semibold tabular-nums">
            {formatMoney(invoice.ticket_revenue, invoice.currency)}
          </span>
        </div>
        <div className="flex justify-between">
          <span className="text-base-content/70">Buyer-paid platform fees (retained by Tikiti)</span>
          <span className="font-semibold tabular-nums">
            {formatMoney(invoice.service_fee_total, invoice.currency)}
          </span>
        </div>
        <div className="flex justify-between pt-2 border-t border-base-300 text-base">
          <span className="font-bold text-base-content">Amount due to organizer (100% of face value)</span>
          <span className="font-bold text-primary tabular-nums">
            {formatMoney(invoice.net_amount_due, invoice.currency)}
          </span>
        </div>
        <p className="text-xs text-base-content/70 pt-2 leading-relaxed">
          This invoice is generated from verified paid tickets in Tikiti. Amounts match recorded sales
          at generation time. Platform fees are paid by buyers. Organizers receive 100% of ticket face
          value.
        </p>
      </footer>
      </div>
    </article>
  );
}
