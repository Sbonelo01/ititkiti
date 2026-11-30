import { QrCodeIcon } from "@heroicons/react/24/outline";
import { ORGANIZER_APP, SCANNER_APP_URL } from "@/constants/branding";

type ScannerAppLinkProps = {
  className?: string;
  /** primary: green button; light: white on dark sections; outline: bordered on dark footer */
  variant?: "primary" | "light" | "outline";
  label?: string;
  showIcon?: boolean;
  onClick?: () => void;
};

const variantClasses: Record<NonNullable<ScannerAppLinkProps["variant"]>, string> = {
  primary: "btn-primary",
  light: "bg-base-100 text-secondary border-base-100 hover:bg-base-200",
  outline: "btn-outline border-base-100/40 bg-base-100/10 text-base-100 hover:bg-base-100/20",
};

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
      className={`btn btn-pill ${variantClasses[variant]} ${className}`}
    >
      {showIcon ? <QrCodeIcon className="h-5 w-5 shrink-0" aria-hidden /> : null}
      {text}
    </a>
  );
}
