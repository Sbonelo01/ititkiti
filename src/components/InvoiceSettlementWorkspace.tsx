"use client";

import Link from "next/link";
import type { OrganizerInvoiceRecord } from "@/server/invoices/types";
import InvoiceDocument from "@/components/InvoiceDocument";
import InvoiceStatusPill from "@/components/InvoiceStatusPill";
import TikitiWordmark from "@/components/TikitiWordmark";
import {
  ORGANIZER_COPY,
  organizerInvoicePill,
  type OrganizerPayoutProfile,
} from "@/constants/organizerCopy";
import type { EventInvoiceUi } from "@/server/invoices/invoiceEligibility";

export function formatZar(amount: number): string {
  return new Intl.NumberFormat("en-ZA", {
    style: "currency",
    currency: "ZAR",
    minimumFractionDigits: 2,
  }).format(Number(amount) || 0);
}

export type InvoiceMoneySummary = {
  faceValue: number;
  ticketsSold: number;
  buyerFees: number;
};

function payoutRows(profile: OrganizerPayoutProfile) {
  return [
    { label: "Company", value: profile.companyName },
    { label: "Name", value: [profile.name, profile.surname].filter(Boolean).join(" ") },
    { label: "Email", value: profile.email },
    { label: "Phone", value: profile.cellphone },
  ];
}

export function InvoiceMoneySummaryBlock({ summary }: { summary: InvoiceMoneySummary }) {
  const copy = ORGANIZER_COPY.invoice;
  return (
    <dl className="space-y-3">
      <div>
        <dt className="text-xs font-semibold uppercase tracking-wide text-primary">{copy.grossLabel}</dt>
        <dd className="text-2xl font-bold text-base-content tabular-nums">{formatZar(summary.faceValue)}</dd>
      </div>
      <div className="flex justify-between text-sm">
        <dt className="text-base-content/70">{copy.ticketsSoldLabel}</dt>
        <dd className="font-semibold tabular-nums">{summary.ticketsSold}</dd>
      </div>
      <div className="flex justify-between text-sm gap-4">
        <dt>
          <p className="text-base-content/70">{copy.buyerFeesLabel}</p>
          <p className="text-xs text-base-content/70">{copy.buyerFeesHint}</p>
        </dt>
        <dd className="font-medium tabular-nums text-base-content/70">{formatZar(summary.buyerFees)}</dd>
      </div>
      <div className="flex justify-between items-end border-t border-base-300 pt-3">
        <dt>
          <p className="text-sm font-semibold text-base-content">{copy.youReceiveLabel}</p>
          <p className="text-xs text-primary">{copy.youReceiveHint}</p>
        </dt>
        <dd className="text-xl font-bold text-primary tabular-nums">{formatZar(summary.faceValue)}</dd>
      </div>
    </dl>
  );
}

export function OrganizerPayoutFields({ profile }: { profile: OrganizerPayoutProfile }) {
  const rows = payoutRows(profile);
  const empty = rows.every((row) => !row.value);
  return (
    <div>
      <p className="text-xs font-semibold uppercase tracking-wide text-primary mb-2">
        {ORGANIZER_COPY.invoice.payoutTitle}
      </p>
      <p className="text-xs text-base-content/70 mb-3 leading-relaxed">{ORGANIZER_COPY.invoice.payoutHint}</p>
      {empty ? (
        <p className="text-sm text-base-content/70">{ORGANIZER_COPY.invoice.emptyProfile}</p>
      ) : (
        <dl className="space-y-1.5 text-sm">
          {rows.map((row) =>
            row.value ? (
              <div key={row.label} className="flex justify-between gap-3">
                <dt className="text-base-content/70">{row.label}</dt>
                <dd className="font-medium text-base-content text-right">{row.value}</dd>
              </div>
            ) : null
          )}
        </dl>
      )}
    </div>
  );
}

type InvoiceSettlementWorkspaceProps = {
  ui: EventInvoiceUi;
  invoice: OrganizerInvoiceRecord | null;
  summary: InvoiceMoneySummary;
  profile: OrganizerPayoutProfile;
  generating: boolean;
  submitting: boolean;
  error: string | null;
  submittedJustNow?: boolean;
  onGenerate: () => void;
  onSubmit: () => void;
  onBack: () => void;
  showGenerate?: boolean;
};

export default function InvoiceSettlementWorkspace({
  ui,
  invoice,
  summary,
  profile,
  generating,
  submitting,
  error,
  submittedJustNow = false,
  onGenerate,
  onSubmit,
  onBack,
  showGenerate = true,
}: InvoiceSettlementWorkspaceProps) {
  const copy = ORGANIZER_COPY.invoice;
  const pill = organizerInvoicePill(ui);
  const canSubmit = invoice?.status === "draft" && !submitting;
  const readOnly = invoice?.status === "issued" || invoice?.status === "paid";

  return (
    <div className="flex h-full min-h-0 flex-1 flex-col bg-base-200">
      <div className="lg:grid lg:grid-cols-5 lg:min-h-0 lg:flex-1">
        <aside className="lg:col-span-2 p-5 sm:p-6 space-y-5 border-b lg:border-b-0 lg:border-r border-base-300 overflow-y-auto">
          <div className="flex items-center justify-between gap-2">
            <TikitiWordmark />
            <InvoiceStatusPill pill={pill} />
          </div>
          <InvoiceMoneySummaryBlock summary={summary} />
          <OrganizerPayoutFields profile={profile} />
          <p className="text-xs text-base-content/70 leading-relaxed">{ORGANIZER_COPY.feesExplainer}</p>
          <p className="text-xs text-base-content/70">{copy.batchHelper}</p>
          <Link href={copy.timingFaqHref} className="text-xs font-semibold text-primary hover:underline">
            {copy.timingHelper}
          </Link>
          {submittedJustNow && invoice && (
            <div className="card card-border bg-base-100 shadow-md">
              <div className="card-body p-3 [&_p]:grow-0">
                <p className="text-sm font-semibold text-primary">{copy.submittedSuccess}</p>
                <p className="text-xs text-base-content/70 mt-1 font-mono">{invoice.invoice_number}</p>
              </div>
            </div>
          )}
          {readOnly && invoice && !submittedJustNow && (
            <p className="text-sm text-primary">{copy.alreadySubmittedHint}</p>
          )}
          {error && (
            <p className="alert alert-soft alert-error" role="alert">
              {error}
            </p>
          )}
        </aside>

        <section className="lg:col-span-3 min-h-0 flex-1 overflow-y-auto p-4 sm:p-6 bg-base-100">
          {invoice ? (
            <InvoiceDocument invoice={invoice} showPrintButton={false} />
          ) : (
            <div className="h-full min-h-[12rem] flex items-center justify-center text-center text-sm text-base-content/70 px-6">
              Generate an invoice to preview line items here.
            </div>
          )}
        </section>
      </div>

      <div className="sticky bottom-0 z-10 flex flex-wrap items-center gap-2 border-t border-base-300 bg-base-100/95 backdrop-blur px-4 py-3 print:hidden">
        <button
          type="button"
          onClick={onBack}
          className="btn btn-ghost btn-sm"
        >
          {copy.backCta}
        </button>
        {invoice && (
          <button
            type="button"
            onClick={() => window.print()}
            className="btn btn-outline btn-sm"
          >
            {copy.downloadCta}
          </button>
        )}
        <div className="flex-1" />
        {showGenerate && ui.canGenerate && (
          <button
            type="button"
            disabled={generating}
            onClick={onGenerate}
            className="btn btn-outline btn-primary btn-sm"
          >
            {generating && <span className="loading loading-spinner loading-xs" aria-hidden />}
            {generating ? copy.generatingCta : copy.generateSettlementCta}
          </button>
        )}
        {canSubmit && (
          <button
            type="button"
            disabled={submitting}
            onClick={() => {
              if (!window.confirm(copy.confirmSubmit)) return;
              onSubmit();
            }}
            className="btn btn-primary btn-sm"
          >
            {submitting && <span className="loading loading-spinner loading-xs" aria-hidden />}
            {submitting ? copy.submittingCta : copy.submitCta}
          </button>
        )}
      </div>
    </div>
  );
}
