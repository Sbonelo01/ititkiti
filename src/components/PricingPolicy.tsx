import { PRICING_TIERS, ORGANIZER_PAYOUT_COPY, BUYER_FEE_COPY } from "@/constants/pricing";

type PricingPolicyProps = {
  variant?: "buyer" | "organizer" | "full";
  className?: string;
};

export default function PricingPolicy({ variant = "full", className = "" }: PricingPolicyProps) {
  const showBuyer = variant === "buyer" || variant === "full";
  const showOrganizer = variant === "organizer" || variant === "full";

  return (
    <div className={`card card-border bg-base-200 shadow-md ${className}`}>
      <div className="card-body p-4 sm:p-5">
        <h3 className="text-sm font-bold text-base-content mb-2">How Tikiti pricing works</h3>
        {showOrganizer && (
          <p className="text-sm text-base-content/80 mb-3 leading-relaxed">{ORGANIZER_PAYOUT_COPY}</p>
        )}
        {showBuyer && (
          <p className="text-sm text-base-content/80 mb-3 leading-relaxed">{BUYER_FEE_COPY}</p>
        )}
        <ul className="space-y-2 text-sm text-base-content">
          {PRICING_TIERS.map((tier) => (
            <li key={tier.id} className="flex gap-2">
              <span className="font-semibold shrink-0 min-w-[6.5rem]">{tier.label}</span>
              <span className="text-base-content/70">{tier.summary}</span>
            </li>
          ))}
        </ul>
        <p className="text-xs text-base-content/60 mt-3 leading-relaxed">
          Listing events is free. Card processing is included in the buyer fee — no extra payment
          surcharge at checkout. Organizer payouts are batched per settlement invoice (Paystack transfer
          fees apply to Tikiti, not deducted from your ticket price).
        </p>
      </div>
    </div>
  );
}
