"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { supabase } from "@/utils/supabaseClient";
import { isStaffOrAdmin } from "@/utils/roles";
import { listInvoices, updateInvoiceStatusClient } from "@/utils/invoicesApi";
import type { OrganizerInvoiceRecord } from "@/server/invoices/types";
import { invoiceStatusLabel } from "@/constants/organizerCopy";
import { ArrowLeftIcon } from "@heroicons/react/24/outline";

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

export default function StaffInvoicesPage() {
  const [invoices, setInvoices] = useState<OrganizerInvoiceRecord[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [updatingId, setUpdatingId] = useState<string | null>(null);
  const router = useRouter();

  useEffect(() => {
    async function load() {
      const {
        data: { session },
      } = await supabase.auth.getSession();
      if (!session || !isStaffOrAdmin(session.user)) {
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

  const handleStatus = async (invoiceId: string, status: "paid" | "void") => {
    if (!confirm(`Mark this invoice as ${status}?`)) return;
    setUpdatingId(invoiceId);
    try {
      const updated = await updateInvoiceStatusClient(invoiceId, status);
      setInvoices((prev) => prev.map((inv) => (inv.id === invoiceId ? updated : inv)));
    } catch (e) {
      alert(e instanceof Error ? e.message : "Update failed");
    } finally {
      setUpdatingId(null);
    }
  };

  const formatMoney = (n: number) => `R${Number(n).toFixed(2)}`;
  const sellerName = (inv: OrganizerInvoiceRecord) => {
    const s = inv.seller as { companyName?: string; email?: string };
    return s.companyName || s.email || inv.organizer_id.slice(0, 8);
  };

  return (
    <div className="min-h-screen bg-base-200 pb-24 md:pb-8">
      <div className="bg-neutral text-neutral-content px-4 py-8">
        <div className="max-w-6xl mx-auto">
          <Link href="/dashboard/admin" className="inline-flex items-center gap-1 text-neutral-content/70 hover:text-neutral-content text-sm mb-4">
            <ArrowLeftIcon className="h-4 w-4" aria-hidden />
            Admin
          </Link>
          <h1 className="text-2xl font-bold">Organizer invoices</h1>
          <p className="text-neutral-content/70 text-sm mt-1">Track settlement invoices issued to Tikiti</p>
        </div>
      </div>

      <div className="max-w-6xl mx-auto px-4 py-8">
        {loading && (
          <p className="flex items-center gap-2 text-base-content/70">
            <span className="loading loading-spinner loading-sm" aria-hidden />
            Loading…
          </p>
        )}
        {error && <div className="alert alert-soft alert-error">{error}</div>}
        {!loading && invoices.length === 0 && (
          <p className="text-base-content/70">No organizer invoices yet.</p>
        )}
        {invoices.length > 0 && (
          <div className="card card-border bg-base-100 shadow-md">
            <div className="overflow-x-auto">
              <table className="table table-zebra">
                <thead>
                  <tr>
                    <th>Invoice</th>
                    <th>Organizer</th>
                    <th>Event</th>
                    <th className="text-right">Tickets</th>
                    <th className="text-right">Net due</th>
                    <th>Status</th>
                    <th>Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {invoices.map((inv) => (
                    <tr key={inv.id}>
                      <td>
                        <Link href={`/dashboard/invoices/${inv.id}`} className="link link-primary font-mono">
                          {inv.invoice_number}
                        </Link>
                        <p className="text-xs text-base-content/70">{new Date(inv.issued_at).toLocaleDateString("en-ZA")}</p>
                      </td>
                      <td>{sellerName(inv)}</td>
                      <td className="max-w-[12rem] truncate">
                        {(inv.line_items as { event?: { title?: string } }).event?.title ?? "—"}
                      </td>
                      <td className="text-right tabular-nums">{inv.ticket_count}</td>
                      <td className="text-right tabular-nums font-semibold">{formatMoney(inv.net_amount_due)}</td>
                      <td>
                        <span className={invoiceStatusBadgeClass(inv.status)}>{invoiceStatusLabel(inv.status)}</span>
                      </td>
                      <td className="space-x-2 whitespace-nowrap">
                        {inv.status === "issued" && (
                          <>
                            <button
                              type="button"
                              disabled={updatingId === inv.id}
                              onClick={() => handleStatus(inv.id, "paid")}
                              className="btn btn-primary btn-xs"
                            >
                              Mark paid
                            </button>
                            <button
                              type="button"
                              disabled={updatingId === inv.id}
                              onClick={() => handleStatus(inv.id, "void")}
                              className="btn btn-error btn-xs"
                            >
                              Void
                            </button>
                          </>
                        )}
                        {inv.status === "draft" && (
                          <span className="text-xs text-base-content/70">Awaiting organizer submit</span>
                        )}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
