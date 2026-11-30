import Link from "next/link";
import {
  BUYER_FEE_COPY,
  ORGANIZER_PAYOUT_COPY,
  buildPricingExamples,
  formatZar,
  type PricingExample,
} from "@/constants/pricing";

type ExampleMode = "fee" | "total";

function exampleDetail(example: PricingExample, mode: ExampleMode): string {
  const receive = `You receive ${formatZar(example.organizerReceivesZar)}.`;
  if (mode === "fee") {
    return `Buyer pays ${formatZar(example.feeZar)} fee. ${receive}`;
  }
  return `Buyer pays ${formatZar(example.buyerPaysZar)} total. ${receive}`;
}

type PricingSectionProps = {
  id?: string;
  eyebrow: string;
  heading: string;
  lede?: string;
  exampleMode?: ExampleMode;
};

export default function PricingSection({
  id = "pricing",
  eyebrow,
  heading,
  lede = "Listing events is free. Card processing is included in the buyer fee — no extra payment surcharge at checkout.",
  exampleMode = "fee",
}: PricingSectionProps) {
  const examples = buildPricingExamples();

  return (
    <section id={id} className="border-y border-base-300 bg-base-100 py-16 sm:py-20">
      <div className="mx-auto max-w-6xl px-4 sm:px-6">
        <p className="badge badge-primary badge-soft font-bold uppercase tracking-wide">
          {eyebrow}
        </p>
        <h2 className="mt-4 max-w-3xl text-3xl font-extrabold tracking-tight text-base-content sm:text-4xl">
          {heading}
        </h2>
        <p className="mt-4 max-w-2xl text-lg text-base-content/70">{lede}</p>
        <p className="mt-3 max-w-2xl text-base text-base-content/70">{ORGANIZER_PAYOUT_COPY}</p>
        <div className="stats stats-vertical md:stats-horizontal mt-8 w-full border border-base-300 bg-base-200 shadow-md">
          {examples.map((example) => (
            <div key={example.tierId} className="stat">
              <div className="stat-title uppercase tracking-wide">{example.label}</div>
              <div className="stat-value text-base-content">{example.tierAmountLabel}</div>
              <div className="stat-desc">
                <span className="block whitespace-normal">Platform fee per ticket, paid by the buyer.</span>
              </div>
            </div>
          ))}
        </div>
        <div className="mt-5 grid gap-3 md:grid-cols-3">
          {examples.map((example) => (
            <div key={`${example.tierId}-example`} className="card bg-primary/10">
              <div className="card-body p-4 text-sm text-base-content">
                <strong className="block text-base text-base-content">
                  Example: {formatZar(example.faceZar)} ticket
                </strong>
                <p>{exampleDetail(example, exampleMode)}</p>
              </div>
            </div>
          ))}
        </div>
        <p className="mt-5 max-w-3xl text-sm leading-relaxed text-base-content/60">
          {BUYER_FEE_COPY} These examples are calculated from the same fee function used at checkout.
          After the event starts, generate a settlement invoice from your dashboard. Payouts are
          batched per invoice. Paystack transfer fees apply to Tikiti, not deducted from your ticket
          price. See the <Link href="/faq" className="link link-hover link-primary font-semibold">FAQ</Link>{" "}
          and <Link href="/terms" className="link link-hover link-primary font-semibold">Terms</Link>.
        </p>
      </div>
    </section>
  );
}
