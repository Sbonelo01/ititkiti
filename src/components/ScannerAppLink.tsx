import { ArrowTopRightOnSquareIcon, QrCodeIcon } from "@heroicons/react/24/outline";
import { ORGANIZER_APP, SCANNER_APP_URL } from "@/constants/branding";

type ScannerAppLinkProps = {
  className?: string;
  /** primary: green pill; light/outline: on dark bands; secondary: white cards */
  variant?: "primary" | "light" | "outline" | "secondary";
  label?: string;
  showIcon?: boolean;
  onClick?: () => void;
};

function variantClass(variant: NonNullable<ScannerAppLinkProps["variant"]>): string {
  switch (variant) {
    case "primary":
      return "btn-primary";
    case "light":
      return "border-base-100 bg-base-100 text-secondary hover:bg-base-200";
    case "outline":
      return "btn-outline border-base-100/70 bg-transparent text-base-100 hover:bg-base-100/10";
    case "secondary":
      return "border-green-200 bg-base-100 text-secondary ring-2 ring-green-200 hover:bg-green-50";
    default: {
      const _exhaustive: never = variant;
      return _exhaustive;
    }
  }
}

export default function ScannerAppLink({
  className = "",
  variant = "primary",
  label,
  showIcon = true,
  onClick,
}: ScannerAppLinkProps) {
  const text = label ?? `Open ${ORGANIZER_APP.name}`;

  return (
    <a
      href={SCANNER_APP_URL}
      target="_blank"
      rel="noopener noreferrer"
      onClick={onClick}
      className={`btn btn-pill btn-scanner rounded-full shadow-none focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary ${variantClass(variant)} ${className}`}
    >
      {showIcon ? <QrCodeIcon className="h-5 w-5 shrink-0" aria-hidden /> : null}
      {text}
      <ArrowTopRightOnSquareIcon className="h-4 w-4 shrink-0" aria-hidden />
      <span className="sr-only">(opens in a new tab)</span>
    </a>
  );
}
