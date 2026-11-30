import Link from "next/link";
import type { ReactNode } from "react";

export type LandingVariant = "primary" | "secondary" | "onGreen" | "ghostOnGreen";

function variantClass(variant: LandingVariant): string {
  switch (variant) {
    case "primary":
      return "btn-primary";
    case "secondary":
      return "btn-outline btn-primary bg-base-100";
    case "onGreen":
      return "bg-base-100 text-secondary border-base-100 hover:bg-base-200";
    case "ghostOnGreen":
      return "btn-outline border-base-100 text-base-100 hover:bg-base-100/10";
    default: {
      const _exhaustive: never = variant;
      return _exhaustive;
    }
  }
}

type LandingLinkProps = {
  href: string;
  variant?: LandingVariant;
  className?: string;
  children: ReactNode;
};

export function landingLinkClass(variant: LandingVariant = "primary", className = ""): string {
  return `btn btn-pill focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary ${variantClass(variant)} ${className}`;
}

export function LandingLink({
  href,
  variant = "primary",
  className = "",
  children,
}: LandingLinkProps) {
  return (
    <Link href={href} className={landingLinkClass(variant, className)}>
      {children}
    </Link>
  );
}
