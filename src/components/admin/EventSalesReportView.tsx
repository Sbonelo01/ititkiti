"use client";

import type { FormEvent } from "react";
import Link from "next/link";
import { ArrowLeftIcon } from "@heroicons/react/24/outline";
import { roundZar } from "@/constants/pricing";
import { formatEventWhen } from "@/utils/upcomingEvents";
import type {
  EventSalesFigures,
  PublicEventSalesDashboard,
  PublicEventSalesRow,
  SalesMoneyStatus,
  SalesWhen,
  ScheduleStatus,
} from "@/server/admin/eventSalesReport";

type Props = {
  report: PublicEventSalesDashboard | null;
  search: string;
  when: SalesWhen;
  loading: boolean;
  error: string | null;
  backHref: string;
  backLabel: string;
  ownAccountHref?: string;
  onSearchChange: (value: string) => void;
  onWhenChange: (value: SalesWhen) => void;
  onSubmit: () => void;
  onRefresh: () => void;
  onPage: (page: number) => void;
};

function formatZarCents(amount: number): string {
  return `R${roundZar(amount).toFixed(2)}`;
}

function scheduleLabel(status: ScheduleStatus): string {
  switch (status) {
    case "upcoming":
      return "Upcoming";
    case "past":
      return "Past";
    case "date_unavailable":
      return "Date unavailable";
    default: {
      const unexpected: never = status;
      return unexpected;
    }
  }
}

function scheduleBadgeClass(status: ScheduleStatus): string {
  switch (status) {
    case "upcoming":
      return "badge badge-success badge-soft";
    case "past":
      return "badge badge-ghost";
    case "date_unavailable":
      return "badge badge-warning badge-soft";
    default: {
      const unexpected: never = status;
      return unexpected;
    }
  }
}

function moneyText(status: SalesMoneyStatus, amount: number | null): string {
  switch (status) {
    case "no_sales":
      return formatZarCents(0);
    case "complete":
      return formatZarCents(amount ?? 0);
    case "incomplete":
      return "Unknown";
    default: {
      const unexpected: never = status;
      return unexpected;
    }
  }
}

function moneyCaption(status: SalesMoneyStatus): string {
  switch (status) {
    case "no_sales":
      return "No paid sales in this view.";
    case "complete":
      return "From stored payment snapshots. Organisers keep 100% of this face value. The buyer platform fee is not deducted.";
    case "incomplete":
      return "Incomplete. Missing purchase snapshots are not shown as zero and are not estimated from today's ticket prices.";
    default: {
      const unexpected: never = status;
      return unexpected;
    }
  }
}

function MoneyTrio({ figures }: { figures: EventSalesFigures }) {
  const rows = [
    ["Face value", figures.faceValueZar],
    ["Buyer platform fee", figures.platformFeeZar],
    ["Collected from buyers", figures.collectedZar],
  ] as const;
  return (
    <div className="stats stats-vertical sm:stats-horizontal w-full">
      {rows.map(([label, amount]) => (
        <div className="stat" key={label}>
          <div className="stat-title">{label}</div>
          <div className="stat-value text-lg tabular-nums">{moneyText(figures.moneyStatus, amount)}</div>
          {label === "Face value" && (
            <div className="stat-desc whitespace-normal">{moneyCaption(figures.moneyStatus)}</div>
          )}
        </div>
      ))}
    </div>
  );
}

function VerifiedSubset({ figures }: { figures: EventSalesFigures }) {
  if (figures.moneyStatus !== "incomplete" || figures.verifiedOrders === 0) return null;
  return (
    <p className="mt-2 text-xs text-warning">
      Verified snapshot subset, not the full total: face {formatZarCents(figures.verifiedFaceValueZar)},
      buyer fee {formatZarCents(figures.verifiedPlatformFeeZar)}, collected{" "}
      {formatZarCents(figures.verifiedCollectedZar)}. Covers {figures.verifiedTickets} of{" "}
      {figures.paidTickets} paid tickets ({figures.verifiedOrders} orders).
    </p>
  );
}

function TicketTypeList({ types }: { types: PublicEventSalesRow["ticketTypes"] }) {
  return (
    <div className="mt-3 rounded-box bg-base-200 p-3">
      <h3 className="text-xs font-semibold uppercase tracking-wide text-base-content/70">Listed ticket types</h3>
      <p className="mt-1 text-xs text-base-content/70">
        Current catalog inventory. A list price here is not money collected.
      </p>
      {types.length === 0 ? (
        <p className="mt-2 text-sm text-base-content">No ticket types are stored for this event.</p>
      ) : (
        <ul className="mt-2 space-y-2">
          {types.map((ticketType) => (
            <li key={ticketType.id} className="text-sm text-base-content">
              <span className="font-semibold">{ticketType.name}</span>
              <span className="mt-0.5 block text-xs text-base-content/70">
                {ticketType.listPriceZar === null
                  ? "List price not stored"
                  : ticketType.listPriceZar === 0
                    ? "Listed free"
                    : `List price ${formatZarCents(ticketType.listPriceZar)}`}
                {" · "}
                Qty {ticketType.quantity ?? "not stored"}
                {" · "}
                Available {ticketType.availableQuantity ?? "not stored"}
              </span>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}

function EventCard({ event }: { event: PublicEventSalesRow }) {
  const when = event.startsAt ? formatEventWhen(event.startsAt) : "No date stored";
  return (
    <article className="card card-border bg-base-100 shadow-md">
      <div className="card-body [&_p]:grow-0">
      <div className="flex flex-wrap items-start justify-between gap-2">
        <h2 className="text-base font-bold text-base-content">{event.title}</h2>
        <div className="flex flex-wrap gap-1">
          <span className="badge badge-ghost">
            Listed
          </span>
          <span className={scheduleBadgeClass(event.scheduleStatus)}>
            {scheduleLabel(event.scheduleStatus)}
          </span>
        </div>
      </div>
      <p className="mt-1 text-sm text-base-content/70">{when}</p>
      <p className="mt-1 text-sm text-base-content">
        <span className="text-base-content/70">Organiser: </span>
        {event.organizerLabel}
      </p>
      <TicketTypeList types={event.ticketTypes} />
      <div className="stats stats-vertical sm:stats-horizontal mt-3 w-full">
        <div className="stat">
          <div className="stat-title">Paid tickets</div>
          <div className="stat-value text-lg tabular-nums">{event.paidTickets}</div>
        </div>
        <div className="stat">
          <div className="stat-title">Orders</div>
          <div className="stat-value text-lg tabular-nums">{event.referencedOrders}</div>
        </div>
      </div>
      <p className="mt-1 text-xs text-base-content/70">
        Orders are distinct payment references. Several tickets can share one order.
      </p>
      {event.unreferencedPaidTickets > 0 && (
        <p className="mt-2 text-xs text-warning">
          {event.unreferencedPaidTickets} paid ticket
          {event.unreferencedPaidTickets === 1 ? "" : "s"} have no payment reference. No ZAR amount
          is assigned to them.
        </p>
      )}
      {event.unlinkedReceipts > 0 && (
        <p className="mt-2 text-xs text-warning">
          {event.unlinkedReceipts} payment receipt
          {event.unlinkedReceipts === 1 ? "" : "s"} are not linked to a paid ticket reference. They
          are not counted as orders and are not priced.
        </p>
      )}
      <div className="mt-3 border-t border-base-300 pt-3">
        <MoneyTrio figures={event} />
        <VerifiedSubset figures={event} />
      </div>
      </div>
    </article>
  );
}

export default function EventSalesReportView({
  report,
  search,
  when,
  loading,
  error,
  backHref,
  backLabel,
  ownAccountHref,
  onSearchChange,
  onWhenChange,
  onSubmit,
  onRefresh,
  onPage,
}: Props) {
  const handleSubmit = (event: FormEvent) => {
    event.preventDefault();
    onSubmit();
  };

  const snapshotLabel = report ? formatSnapshot(report.generatedAt) : null;

  return (
    <div className="min-h-screen bg-base-200 pb-24 md:pb-8">
      <div className="bg-neutral px-4 py-8 text-neutral-content">
        <div className="mx-auto max-w-6xl">
          <Link
            href={backHref}
            className="mb-4 inline-flex min-h-11 items-center gap-1 text-sm text-neutral-content/70 hover:text-neutral-content"
          >
            <ArrowLeftIcon className="h-4 w-4" aria-hidden />
            {backLabel}
          </Link>
          <h1 className="text-2xl font-bold">Platform events and sales</h1>
          <p className="mt-1 max-w-3xl text-sm text-neutral-content/70">
            Every listed event, its ticket types, and paid sales across organisers. This is a
            snapshot from the last load, not a live feed.
          </p>
          <div className="mt-4 flex flex-col gap-2 sm:flex-row sm:flex-wrap">
            <Link href="/dashboard/admin" className="btn btn-ghost btn-sm min-h-11 text-neutral-content">
              Scanner and invoices
            </Link>
            <Link href="/dashboard/admin/users" className="btn btn-ghost btn-sm min-h-11 text-neutral-content">
              Users and staff
            </Link>
            {ownAccountHref && (
              <Link href={ownAccountHref} className="btn btn-ghost btn-sm min-h-11 text-neutral-content">
                Your own account
              </Link>
            )}
          </div>
        </div>
      </div>

      <div className="mx-auto max-w-6xl px-4 py-6">
        <form onSubmit={handleSubmit} className="card card-border bg-base-100 shadow-md mb-4">
          <div className="card-body flex flex-col gap-3 sm:flex-row sm:items-end">
            <div className="flex flex-1 flex-col">
              <label className="label" htmlFor="platform-sales-search">
                Search title
              </label>
              <input
                id="platform-sales-search"
                value={search}
                onChange={(event) => onSearchChange(event.target.value)}
                className="input w-full"
                placeholder="Event title"
                maxLength={200}
              />
            </div>
            <div className="flex flex-col">
              <label className="label" htmlFor="platform-sales-when">
                Time
              </label>
              <select
                id="platform-sales-when"
                value={when}
                onChange={(event) => onWhenChange(event.target.value as SalesWhen)}
                className="select w-full sm:w-40"
              >
                <option value="all">All</option>
                <option value="upcoming">Upcoming</option>
                <option value="past">Past</option>
              </select>
            </div>
            <button type="submit" className="btn btn-neutral">
              Apply
            </button>
            <button
              type="button"
              onClick={onRefresh}
              disabled={loading}
              className="btn btn-outline btn-primary"
            >
              {loading && <span className="loading loading-spinner loading-xs" aria-hidden />}
              {loading ? "Refreshing…" : "Refresh snapshot"}
            </button>
          </div>
        </form>

        <p className="mb-4 text-sm text-base-content/70" role="status" aria-live="polite">
          {snapshotLabel
            ? `Last updated ${snapshotLabel}. Refresh to load a new snapshot. Figures do not update on their own.`
            : "No snapshot loaded yet."}
        </p>

        {error && (
          <div className="alert alert-soft alert-error mb-4" role="alert">
            {error}
          </div>
        )}

        {loading && !report && (
          <p className="flex items-center gap-2 text-sm text-base-content/70">
            <span className="loading loading-spinner loading-sm" aria-hidden />
            Loading the sales snapshot…
          </p>
        )}

        {report && (
          <>
            <section className="card card-border bg-base-100 shadow-md mb-6">
              <div className="card-body [&_p]:grow-0">
              <h2 className="text-sm font-semibold text-base-content">
                Totals for this filter ({report.totals.listedEvents} listed event
                {report.totals.listedEvents === 1 ? "" : "s"}, all pages)
              </h2>
              <div className="stats stats-vertical sm:stats-horizontal mt-3 w-full">
                <div className="stat">
                  <div className="stat-title">Listed ticket types</div>
                  <div className="stat-value tabular-nums">{report.totals.listedTicketTypes}</div>
                </div>
                <div className="stat">
                  <div className="stat-title">Paid tickets</div>
                  <div className="stat-value tabular-nums">{report.totals.paidTickets}</div>
                </div>
                <div className="stat">
                  <div className="stat-title">Orders</div>
                  <div className="stat-value tabular-nums">{report.totals.referencedOrders}</div>
                </div>
                <div className="stat">
                  <div className="stat-title">Face value</div>
                  <div className="stat-value tabular-nums text-primary">
                    {moneyText(report.totals.moneyStatus, report.totals.faceValueZar)}
                  </div>
                </div>
                <div className="stat">
                  <div className="stat-title">Collected</div>
                  <div className="stat-value tabular-nums">
                    {moneyText(report.totals.moneyStatus, report.totals.collectedZar)}
                  </div>
                </div>
              </div>
              <div className="mt-3">
                <MoneyTrio figures={report.totals} />
              </div>
              <VerifiedSubset figures={report.totals} />
              <WarningList report={report} />
              </div>
            </section>

            {report.events.length === 0 ? (
              <p className="text-sm text-base-content/70">No listed events match this filter.</p>
            ) : (
              <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
                {report.events.map((event) => (
                  <EventCard key={event.eventId} event={event} />
                ))}
              </div>
            )}

            <div className="mt-6 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
              <p className="text-sm text-base-content/70">
                Page {report.page} of {report.pageCount}
              </p>
              <div className="flex gap-2">
                <button
                  type="button"
                  disabled={report.page <= 1 || loading}
                  onClick={() => onPage(report.page - 1)}
                  className="btn btn-outline btn-sm"
                >
                  Previous
                </button>
                <button
                  type="button"
                  disabled={report.page >= report.pageCount || loading}
                  onClick={() => onPage(report.page + 1)}
                  className="btn btn-outline btn-sm"
                >
                  Next
                </button>
              </div>
            </div>

            <details className="card card-border bg-base-100 shadow-md mt-8">
              <summary className="card-body cursor-pointer font-semibold text-base-content">
                How these figures are counted
              </summary>
              <div className="card-body pt-0 text-sm text-base-content/70">
              <ul className="list-disc space-y-2 pl-5">
                <li>Every row in events is listed. There is no separate published or draft status.</li>
              <li>
                Ticket type name, list price, quantity, and available quantity are the current
                catalog. They are not used as historical sales.
              </li>
                <li>Upcoming and past use the event date compared with the snapshot time.</li>
                <li>A paid ticket is a distinct ticket whose payment status is paid.</li>
                <li>
                  An order is one stored payment reference. Tickets that share a reference are one
                  order, including mixed ticket types.
                </li>
                <li>
                  Face value, buyer platform fee, and collected amount are shown only when the
                  payment receipt stores them. Today&apos;s event or ticket-type prices are not used.
                  Organiser invoices are not used.
                </li>
                <li>
                  Unpaid, failed, cancelled, refunded, and blank statuses are excluded. Tikiti has
                  no refund ledger, so those rows are omitted rather than subtracted.
                </li>
                <li>Organiser names come from the account profile. Email addresses are not shown.</li>
              </ul>
              </div>
            </details>
          </>
        )}
      </div>
    </div>
  );
}

function WarningList({ report }: { report: PublicEventSalesDashboard }) {
  const { warnings, totals } = report;
  const items: string[] = [];
  if (totals.excludedNonPaidTickets > 0) {
    items.push(
      `${totals.excludedNonPaidTickets} tickets in this filter are not paid, so they are excluded from successful sales and are not treated as refunds.`
    );
  }
  if (totals.unreferencedPaidTickets > 0) {
    items.push(
      `${totals.unreferencedPaidTickets} paid tickets have no payment reference, so their sales amount is unknown.`
    );
  }
  if (totals.unlinkedReceipts > 0) {
    items.push(
      `${totals.unlinkedReceipts} payment receipts are not linked to a paid ticket reference.`
    );
  }
  if (warnings.inconsistentReferences > 0) {
    items.push(
      `${warnings.inconsistentReferences} payment references point at more than one event, so they are not assigned to an event order total.`
    );
  }
  if (warnings.omittedPaidTickets > 0) {
    items.push(
      `${warnings.omittedPaidTickets} paid tickets are not on a listed event and are outside these totals.`
    );
  }
  if (warnings.omittedReceipts > 0) {
    items.push(
      `${warnings.omittedReceipts} payment receipts are not on a listed event and are outside these totals.`
    );
  }
  if (warnings.omittedTicketTypes > 0 || warnings.skippedTicketTypeRows > 0) {
    items.push(
      "Some ticket-type rows were skipped or are not on a listed event, so the inventory list may be incomplete."
    );
  }
  if (
    warnings.skippedEventRows > 0 ||
    warnings.skippedTicketRows > 0 ||
    warnings.skippedReceiptRows > 0 ||
    warnings.conflictingTicketIds > 0
  ) {
    items.push(
      "Some rows were skipped or conflicted, so a ZAR total for this filter would be incomplete."
    );
  }
  if (items.length === 0) return null;
  return (
    <ul className="mt-3 list-disc space-y-1 pl-5 text-xs text-warning">
      {items.map((item) => (
        <li key={item}>{item}</li>
      ))}
    </ul>
  );
}

function formatSnapshot(iso: string): string {
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return iso;
  return new Intl.DateTimeFormat("en-ZA", {
    dateStyle: "medium",
    timeStyle: "short",
  }).format(date);
}
