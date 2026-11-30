"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { supabase } from "@/utils/supabaseClient";
import { getProductRole } from "@/utils/roles";
import { listInvoices } from "@/utils/invoicesApi";
import type { OrganizerInvoiceRecord } from "@/server/invoices/types";
import { ORGANIZER_COPY, invoiceStatusHelper, invoiceStatusLabel } from "@/constants/organizerCopy";
import { DocumentTextIcon, ArrowLeftIcon } from "@heroicons/react/24/outline";

function invoiceStatusBadgeClass(status: string): string {
  switch (status) {
    case "paid":
      return "badge badge-success badge-soft uppercase";
    case "issued":
      return "badge badge-warning badge-soft uppercase";
    case "void":
      return "badge badge-error badge-soft uppercase";
    case "draft":
      return "badge badge-ghost uppercase";
    default:
      return "badge badge-outline uppercase";
  }
}

export default function OrganizerInvoicesPage() {
  const [invoices, setInvoices] = useState<OrganizerInvoiceRecord[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const router = useRouter();

  useEffect(() => {
    async function load() {
      const {
        data: { session },
      } = await supabase.auth.getSession();
      if (!session) {
        router.push("/login?redirect=/dashboard/invoices");
        return;
      }
      if (getProductRole(session.user) !== "organizer") {
        router.push("/dashboard");
        return;
      }
      try {
        setInvoices(await listInvoices());
      } catch (e) {
        setError(e instanceof Error ? e.message : "Failed to load invoices");
      } finally {
        setLoading(false);
      }
    }
    load();
  }, [router]);

  const formatMoney = (n: number) => `R${Number(n).toFixed(2)}`;

  return (
    <div className="min-h-screen bg-base-200 pb-24 md:pb-8">
      <div className="bg-primary text-primary-content px-4 py-8">
        <div className="max-w-4xl mx-auto">
          <Link href="/dashboard" className="inline-flex items-center gap-1 text-primary-content/80 hover:text-primary-content text-sm mb-4">
            <ArrowLeftIcon className="h-4 w-4" aria-hidden />
            Dashboard
          </Link>
          <h1 className="text-2xl sm:text-3xl font-bold">{ORGANIZER_COPY.invoice.listTitle}</h1>
          <p className="text-primary-content/80 mt-1 text-sm sm:text-base">
            {ORGANIZER_COPY.invoice.listSubtitle}
          </p>
        </div>
      </div>

      <div className="max-w-4xl mx-auto px-4 py-8">
        {loading && (
          <p className="flex items-center gap-2 text-base-content/70">
            <span className="loading loading-spinner loading-sm" aria-hidden />
            Loading invoices…
          </p>
        )}
        {error && (
          <div className="alert alert-soft alert-error">{error}</div>
        )}
        {!loading && !error && invoices.length === 0 && (
          <div className="card card-border bg-base-100 shadow-md">
            <div className="card-body text-center [&_p]:grow-0">
              <DocumentTextIcon className="h-12 w-12 text-base-content/30 mx-auto mb-3" aria-hidden />
              <p className="text-base-content font-medium">{ORGANIZER_COPY.invoice.emptyTitle}</p>
              <p className="text-sm text-base-content/70 mt-2">
                {ORGANIZER_COPY.empty.noInvoices}
              </p>
              <Link href="/dashboard" className="link link-primary font-semibold mt-4">
                Go to dashboard
              </Link>
            </div>
          </div>
        )}
        {!loading && invoices.length > 0 && (
          <ul className="space-y-3">
            {invoices.map((inv) => (
              <li key={inv.id}>
                <Link
                  href={`/dashboard/invoices/${inv.id}`}
                  className="card card-border bg-base-100 shadow-md hover:border-primary transition-all"
                >
                  <div className="card-body [&_p]:grow-0">
                    <div className="flex flex-wrap items-start justify-between gap-2">
                      <div>
                        <p className="font-bold text-base-content">{inv.invoice_number}</p>
                        <p className="text-sm text-base-content/70 mt-0.5">
                          {(inv.line_items as { event?: { title?: string } }).event?.title ?? "Event"}
                        </p>
                        <p className="text-xs text-base-content/70 mt-1">
                          {new Date(inv.issued_at).toLocaleDateString("en-ZA")} · {inv.ticket_count} tickets
                        </p>
                      </div>
                      <div className="text-right">
                        <span className={invoiceStatusBadgeClass(inv.status)}>
                          {invoiceStatusLabel(inv.status)}
                        </span>
                        {invoiceStatusHelper(inv.status) && (
                          <p className="text-xs text-base-content/70 mt-1 max-w-[14rem]">
                            {invoiceStatusHelper(inv.status)}
                          </p>
                        )}
                        <p className="font-bold text-primary mt-2 tabular-nums">{formatMoney(inv.net_amount_due)}</p>
                        <p className="text-xs text-base-content/70">net due</p>
                      </div>
                    </div>
                  </div>
                </Link>
              </li>
            ))}
          </ul>
        )}
      </div>
    </div>
  );
}
