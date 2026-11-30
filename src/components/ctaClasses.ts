export type CtaVariant = "primary" | "secondary" | "ghost" | "danger" | "on-dark";
export type CtaSize = "sm" | "md" | "lg";

const BASE =
  "inline-flex items-center justify-center gap-2 rounded-full font-bold transition-colors disabled:cursor-not-allowed disabled:opacity-50 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-cta";

function sizeClass(size: CtaSize): string {
  switch (size) {
    case "sm":
      return "h-9 px-4 text-sm";
    case "md":
      return "h-11 px-5 text-[15px]";
    case "lg":
      return "h-12 px-6 text-base";
    default: {
      const _exhaustive: never = size;
      return _exhaustive;
    }
  }
}

function variantClass(variant: CtaVariant): string {
  switch (variant) {
    case "primary":
      return "bg-cta text-white hover:bg-cta-hover";
    case "secondary":
      return "bg-white text-secondary ring-1 ring-inset ring-green-200 hover:bg-mint";
    case "ghost":
      return "text-secondary hover:bg-mint";
    case "danger":
      return "bg-red-600 text-white hover:bg-red-700";
    case "on-dark":
      return "bg-white text-secondary hover:bg-green-50";
    default: {
      const _exhaustive: never = variant;
      return _exhaustive;
    }
  }
}

export function ctaClasses(options?: {
  variant?: CtaVariant;
  size?: CtaSize;
  className?: string;
}): string {
  const variant = options?.variant ?? "primary";
  const size = options?.size ?? "md";
  const extra = options?.className ?? "";
  return `${BASE} ${sizeClass(size)} ${variantClass(variant)} ${extra}`.trim();
}
