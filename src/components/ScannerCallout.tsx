import { QrCodeIcon } from "@heroicons/react/24/outline";
import ScannerAppLink from "@/components/ScannerAppLink";
import { scannerAppHost } from "@/constants/branding";

type ScannerCalloutProps = {
  className?: string;
};

/** Mint callout used on FAQ and the organiser dashboard. */
export default function ScannerCallout({ className = "" }: ScannerCalloutProps) {
  return (
    <div
      className={`mt-5 flex flex-col gap-4 rounded-2xl border border-green-200 bg-green-50 p-4 sm:flex-row sm:items-center sm:p-5 ${className}`}
    >
      <div className="flex items-center gap-3 sm:flex-1">
        <span className="grid h-11 w-11 shrink-0 place-items-center rounded-xl bg-base-100 text-secondary ring-1 ring-green-200">
          <QrCodeIcon className="h-6 w-6" aria-hidden />
        </span>
        <div>
          <p className="font-bold text-base-content">Tikiti Scanner</p>
          <p className="text-sm text-base-content/70">{scannerAppHost()} · web only, no download</p>
        </div>
      </div>
      <ScannerAppLink showIcon={false} className="w-full sm:w-auto" />
    </div>
  );
}
