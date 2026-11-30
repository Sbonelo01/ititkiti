import Link from "next/link";
import {
  DevicePhoneMobileIcon,
  QrCodeIcon,
  CheckCircleIcon,
} from "@heroicons/react/24/outline";
import ScannerAppLink from "@/components/ScannerAppLink";
import { ORGANIZER_APP } from "@/constants/branding";

type OrganizerAppPromoProps = {
  variant?: "section" | "banner";
};

export default function OrganizerAppPromo({ variant = "section" }: OrganizerAppPromoProps) {
  if (variant === "banner") {
    return (
      <div className="card card-border bg-base-200 shadow-sm">
        <div className="card-body">
          <div className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
            <div className="flex items-start gap-4">
              <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl bg-primary text-primary-content">
                <DevicePhoneMobileIcon className="h-6 w-6" />
              </div>
              <div>
                <p className="text-sm font-semibold uppercase tracking-wide text-primary">
                  Included for organizers
                </p>
                <h2 className="text-xl font-bold text-base-content">{ORGANIZER_APP.name}</h2>
                <p className="mt-1 max-w-xl text-sm text-base-content/70">{ORGANIZER_APP.description}</p>
              </div>
            </div>
            <ScannerAppLink className="shrink-0" />
          </div>
        </div>
      </div>
    );
  }

  return (
    <section
      id="organizer-app"
      className="relative overflow-hidden bg-gradient-to-br from-secondary via-primary to-neutral py-20 text-neutral-content"
    >
      <div className="absolute inset-0 opacity-10">
        <div className="absolute -left-10 top-10 h-40 w-40 rounded-full bg-base-100 blur-2xl" />
        <div className="absolute bottom-0 right-0 h-56 w-56 rounded-full bg-accent blur-3xl" />
      </div>

      <div className="relative z-10 mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <div className="grid items-center gap-12 lg:grid-cols-2">
          <div>
            <p className="badge badge-outline mb-3 gap-2 border-neutral-content/40 bg-base-100/15 px-4 text-sm font-semibold text-neutral-content">
              <QrCodeIcon className="h-4 w-4" />
              For event organizers
            </p>
            <h2 className="text-4xl font-bold leading-tight text-neutral-content md:text-5xl">
              Your door team, in your pocket
            </h2>
            <p className="mt-4 text-lg text-neutral-content/90">{ORGANIZER_APP.description}</p>

            <ul className="mt-8 space-y-3">
              {ORGANIZER_APP.features.map((feature) => (
                <li key={feature} className="flex items-center gap-3 text-neutral-content">
                  <CheckCircleIcon className="h-5 w-5 shrink-0 text-accent" />
                  <span>{feature}</span>
                </li>
              ))}
            </ul>

            <div className="mt-8 flex flex-col gap-4 sm:flex-row sm:items-center">
              <Link
                href="/dashboard/create-event"
                className="btn bg-base-100 text-secondary border-base-100 hover:bg-base-200"
              >
                Create an event — get scanner access
              </Link>
              <ScannerAppLink variant="outline" label="Open scanner" />
            </div>
          </div>

          <div className="rounded-box border border-base-100/20 bg-base-100/10 p-8 backdrop-blur-md">
            <div className="mx-auto max-w-sm text-center">
              <div className="mx-auto mb-6 flex h-20 w-20 items-center justify-center rounded-box bg-primary shadow-xl">
                <DevicePhoneMobileIcon className="h-10 w-10 text-primary-content" />
              </div>
              <h3 className="text-2xl font-bold text-neutral-content">{ORGANIZER_APP.name}</h3>
              <p className="mt-2 text-sm text-neutral-content/90">
                Free at scan.tikiti.fun — open in your phone browser and sign in with your Tikiti
                account to start scanning.
              </p>
              <ScannerAppLink variant="light" className="mt-8 w-full sm:w-auto" />
              <p className="mt-4 text-xs text-neutral-content/80">
                Paperless check-in — faster lines, zero ticket stubs.
              </p>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
