"use client";

import { useEffect, useState } from "react";
import { createPortal } from "react-dom";
import Link from "next/link";
import { generateInvoice, getInvoice, submitInvoice } from "@/utils/invoicesApi";
import type { OrganizerInvoiceRecord } from "@/server/invoices/types";
import {
  getEventInvoiceUi,
  type EventInvoiceSnapshot,
} from "@/server/invoices/invoiceEligibility";
import {
  ORGANIZER_COPY,
  organizerInvoicePill,
  type OrganizerPayoutProfile,
} from "@/constants/organizerCopy";
import InvoiceStatusPill from "@/components/InvoiceStatusPill";
import CopyToast, { useCopyToast } from "@/components/CopyToast";
import InvoiceSettlementWorkspace, {
  InvoiceMoneySummaryBlock,
  OrganizerPayoutFields,
  type InvoiceMoneySummary,
} from "@/components/InvoiceSettlementWorkspace";

type EventInvoiceActionsProps = {
  eventId: string;
  eventDate: string;
  eventDateLabel: string;
  paidTicketCount: number;
  faceValue: number;
  buyerFees: number;
  invoices: EventInvoiceSnapshot[];
  profile: OrganizerPayoutProfile;
  onChanged?: () => void;
};

function kindReason(kind: ReturnType<typeof getEventInvoiceUi>["kind"]): string {
  const copy = ORGANIZER_COPY.invoice;
  switch (kind) {
    case "event_in_future":
      return copy.futureEvent;
    case "no_paid_tickets":
      return copy.noPaidTickets;
    case "already_invoiced":
      return copy.alreadyInvoiced;
    case "draft_pending_submit":
      return copy.draftHint;
    case "ready_to_generate":
      return copy.readyHint;
    default: {
      const _exhaustive: never = kind;
      return _exhaustive;
    }
  }
}

export default function EventInvoiceActions({
  eventId,
  eventDate,
  eventDateLabel,
  paidTicketCount,
  faceValue,
  buyerFees,
  invoices,
  profile,
  onChanged,
}: EventInvoiceActionsProps) {
  const copy = ORGANIZER_COPY.invoice;
  const ui = getEventInvoiceUi({ eventDate, paidTicketCount, invoices });
  const pill = organizerInvoicePill(ui);
  const summary: InvoiceMoneySummary = {
    faceValue,
    ticketsSold: paidTicketCount,
    buyerFees,
  };

  const [workspaceOpen, setWorkspaceOpen] = useState(false);
  const [invoice, setInvoice] = useState<OrganizerInvoiceRecord | null>(null);
  const [generating, setGenerating] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [submittedJustNow, setSubmittedJustNow] = useState(false);
  const [mounted, setMounted] = useState(false);
  const { message, showToast } = useCopyToast();

  useEffect(() => {
    setMounted(true);
  }, []);

  const openExisting = async (id: string) => {
    setError(null);
    setSubmittedJustNow(false);
    setWorkspaceOpen(true);
    try {
      setInvoice(await getInvoice(id));
    } catch (e) {
      setError(e instanceof Error ? e.message : "Failed to load invoice");
    }
  };

  const handleGenerate = async () => {
    setGenerating(true);
    setError(null);
    try {
      const created = await generateInvoice(eventId);
      setInvoice(created);
      onChanged?.();
      setWorkspaceOpen(true);
      showToast(ORGANIZER_COPY.toasts.invoiceDraftCreated);
    } catch (e) {
      setError(e instanceof Error ? e.message : "Failed to generate invoice");
      setWorkspaceOpen(true);
    } finally {
      setGenerating(false);
    }
  };

  const handleSubmit = async () => {
    if (!invoice) return;
    setSubmitting(true);
    setError(null);
    try {
      const updated = await submitInvoice(invoice.id);
      setInvoice(updated);
      onChanged?.();
      setSubmittedJustNow(true);
    } catch (e) {
      setError(e instanceof Error ? e.message : "Failed to submit invoice");
    } finally {
      setSubmitting(false);
    }
  };

  const workspaceUi = getEventInvoiceUi({
    eventDate,
    paidTicketCount,
    invoices: invoice
      ? [
          {
            id: invoice.id,
            status: invoice.status,
            invoice_number: invoice.invoice_number,
            ticket_count: invoice.ticket_count,
          },
          ...invoices.filter((inv) => inv.id !== invoice.id),
        ]
      : invoices,
  });
  const generateDisabled = !ui.canGenerate || generating;
  const previewTarget = ui.draft ?? ui.latestActive;

  return (
    <div className="card card-border bg-base-100 shadow-md">
      <div className="card-body space-y-3 [&_p]:grow-0">
      <div className="flex items-center justify-between gap-2">
        <p className="text-xs font-bold uppercase tracking-wide text-primary">{copy.cardTitle}</p>
        <InvoiceStatusPill pill={pill} />
      </div>
      <p className="text-xs text-base-content/70 leading-relaxed">{copy.cardHelper}</p>

      <InvoiceMoneySummaryBlock summary={summary} />
      <OrganizerPayoutFields profile={profile} />

      {kindReason(ui.kind) !== copy.cardHelper && (
        <p className="text-xs text-base-content/70 leading-relaxed">{kindReason(ui.kind)}</p>
      )}
      <p className="text-xs text-base-content/70 leading-relaxed">{ORGANIZER_COPY.feesExplainer}</p>
      <p className="text-xs text-base-content/70">
        {copy.batchHelper}{" "}
        <Link href={copy.timingFaqHref} className="font-semibold text-primary hover:underline">
          {copy.timingHelper}
        </Link>
      </p>

      {error && !workspaceOpen && (
        <p className="alert alert-soft alert-error" role="alert">
          {error}
        </p>
      )}

      <div className="flex flex-col gap-2">
        <button
          type="button"
          disabled={generateDisabled}
          onClick={handleGenerate}
          className="btn btn-outline btn-primary btn-block"
        >
          {generating && <span className="loading loading-spinner loading-xs" aria-hidden />}
          {generating ? copy.generatingCta : copy.generateCta}
        </button>
        {previewTarget && previewTarget.status !== "draft" ? (
          <button
            type="button"
            onClick={() => openExisting(previewTarget.id)}
            className="btn btn-primary btn-block"
          >
            {copy.viewCta}
          </button>
        ) : (
          <button
            type="button"
            disabled={!ui.draft}
            onClick={() => ui.draft && openExisting(ui.draft.id)}
            className="btn btn-primary btn-block"
          >
            {copy.submitCta}
          </button>
        )}
      </div>

      {mounted &&
        createPortal(<CopyToast message={message} />, document.body)}
      {mounted &&
        workspaceOpen &&
        createPortal(
          <div className="modal modal-open z-[80]">
            <div
              role="dialog"
              aria-modal="true"
              aria-label={copy.cardTitle}
              className="modal-box flex h-full max-h-none w-full max-w-none flex-col overflow-hidden rounded-none p-0 lg:h-[90vh] lg:max-h-[90vh] lg:max-w-6xl lg:rounded-box"
            >
              <p className="sr-only">
                {eventDateLabel}
              </p>
              <InvoiceSettlementWorkspace
                ui={workspaceUi}
                invoice={invoice}
                summary={summary}
                profile={profile}
                generating={generating}
                submitting={submitting}
                error={error}
                submittedJustNow={submittedJustNow}
                onGenerate={handleGenerate}
                onSubmit={handleSubmit}
                onBack={() => setWorkspaceOpen(false)}
              />
            </div>
          </div>,
          document.body
        )}
      <CopyToast message={message} />
      </div>
    </div>
  );
}
