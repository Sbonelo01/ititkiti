import { invoiceStatusHelper, organizerInvoicePillLabel, type OrganizerInvoicePill } from "@/constants/organizerCopy";

const PILL_CLASS: Record<OrganizerInvoicePill, string> = {
  ready: "badge-primary",
  draft: "badge-outline badge-primary",
  submitted: "badge-warning",
  settled: "badge-success badge-soft",
  void: "badge-ghost",
  not_ready: "badge-outline",
};

function helperForPill(pill: OrganizerInvoicePill): string | undefined {
  switch (pill) {
    case "draft":
      return invoiceStatusHelper("draft") ?? undefined;
    case "submitted":
      return invoiceStatusHelper("issued") ?? undefined;
    case "ready":
    case "settled":
    case "void":
    case "not_ready":
      return undefined;
    default: {
      const _exhaustive: never = pill;
      return _exhaustive;
    }
  }
}

export default function InvoiceStatusPill({
  pill,
  className = "",
}: {
  pill: OrganizerInvoicePill;
  className?: string;
}) {
  const helper = helperForPill(pill);
  return (
    <span
      title={helper}
      className={`badge badge-sm uppercase tracking-wide ${PILL_CLASS[pill]} ${className}`}
    >
      {organizerInvoicePillLabel(pill)}
    </span>
  );
}
