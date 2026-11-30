import Link from "next/link";
import type { ButtonHTMLAttributes, ReactNode } from "react";
import { landingLinkClass, type LandingVariant } from "@/components/landing/LandingLink";

type CtaLinkProps = {
  href: string;
  variant?: LandingVariant;
  className?: string;
  children: ReactNode;
};

export function CtaLink({ href, variant = "primary", className = "", children }: CtaLinkProps) {
  return (
    <Link href={href} className={landingLinkClass(variant, className)}>
      {children}
    </Link>
  );
}

type CtaButtonProps = ButtonHTMLAttributes<HTMLButtonElement> & {
  variant?: LandingVariant;
  children: ReactNode;
};

export function CtaButton({
  variant = "primary",
  className = "",
  children,
  type = "button",
  ...props
}: CtaButtonProps) {
  return (
    <button type={type} className={landingLinkClass(variant, className)} {...props}>
      {children}
    </button>
  );
}
