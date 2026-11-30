import { TicketIcon, CalendarDaysIcon } from "@heroicons/react/24/outline";
import { CtaLink } from "@/components/ui/CtaButton";

export default function AudienceSplit({ compact = false }: { compact?: boolean }) {
  if (compact) {
    return (
      <div className="flex flex-col sm:flex-row gap-3 w-full max-w-xl">
        <CtaLink href="/events" variant="secondary" className="flex-1 py-3">
          <TicketIcon className="h-5 w-5" aria-hidden />
          Buy tickets
        </CtaLink>
        <CtaLink href="/sell" variant="primary" className="flex-1 py-3">
          <CalendarDaysIcon className="h-5 w-5" aria-hidden />
          Sell tickets
        </CtaLink>
      </div>
    );
  }

  return (
    <div className="grid gap-4 sm:grid-cols-2 max-w-3xl mx-auto w-full">
      <div className="card card-border bg-base-100 shadow-lg">
        <div className="card-body text-left">
          <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-primary/15 text-primary">
            <TicketIcon className="h-6 w-6" aria-hidden />
          </div>
          <h3 className="text-lg font-bold text-base-content">I want tickets</h3>
          <p className="text-sm text-base-content/70 leading-relaxed">
            Browse events, pay securely, get instant QR tickets on your phone — no printing.
          </p>
          <CtaLink href="/events" variant="primary" className="mt-2 w-full">
            Find events near me
          </CtaLink>
        </div>
      </div>

      <div className="card card-border border-primary bg-base-100 shadow-lg">
        <div className="card-body text-left">
          <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-primary text-primary-content">
            <CalendarDaysIcon className="h-6 w-6" aria-hidden />
          </div>
          <h3 className="text-lg font-bold text-base-content">I&apos;m selling tickets</h3>
          <p className="text-sm text-base-content/70 leading-relaxed">
            List your event in minutes. You keep 100% of ticket price — buyers pay a small platform fee at checkout.
          </p>
          <CtaLink href="/sell" variant="primary" className="mt-2 w-full">
            Start selling — it&apos;s free to list
          </CtaLink>
        </div>
      </div>
    </div>
  );
}
