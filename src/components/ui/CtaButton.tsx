import Link from "next/link";
import type { ButtonHTMLAttributes, ReactNode } from "react";

type CtaVariant = "primary" | "secondary" | "outline" | "dark";

const base =
  "btn btn-pill focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary";

const variants: Record<CtaVariant, string> = {
  primary: "btn-primary",
  secondary: "btn-outline btn-primary bg-base-100",
  outline: "btn-outline border-base-100 text-base-100 hover:bg-base-100/15",
  dark: "btn-neutral",
};

type CtaLinkProps = {
  href: string;
  variant?: CtaVariant;
  className?: string;
  children: ReactNode;
};

export function CtaLink({ href, variant = "primary", className = "", children }: CtaLinkProps) {
  return (
    <Link href={href} className={`${base} ${variants[variant]} ${className}`}>
      {children}
    </Link>
  );
}

type CtaButtonProps = ButtonHTMLAttributes<HTMLButtonElement> & {
  variant?: CtaVariant;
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
    <button type={type} className={`${base} ${variants[variant]} ${className}`} {...props}>
      {children}
    </button>
  );
}
