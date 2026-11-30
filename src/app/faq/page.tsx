import LegalPageHeader from "@/components/LegalPageHeader";
import ScannerCallout from "@/components/ScannerCallout";
import JsonLd from "@/components/seo/JsonLd";
import PricingPolicy from "@/components/PricingPolicy";
import { ORGANIZER_APP, BRAND, scannerAppHost } from "@/constants/branding";
import { INVOICE_FAQ_ITEMS } from "@/constants/organizerCopy";
import { ORGANIZER_PAYOUT_COPY } from "@/constants/pricing";
import { buildFaqPageJsonLd } from "@/lib/seo/jsonLd";
import { buildPageMetadata } from "@/lib/seo/metadata";

export const metadata = buildPageMetadata({
  title: "FAQ",
  description:
    "Answers about paperless QR tickets, tiered buyer fees, Paystack checkout, and the Tikiti Scanner web app for organizers in South Africa.",
  path: "/faq",
});

const FAQ_ITEMS = [
  {
    question: "Is Tikiti really paperless?",
    answer:
      "Yes. Tickets are digital QR codes in your dashboard — no printing required for attendees or organizers.",
  },
  {
    question: "How do I get my ticket after payment?",
    answer:
      "Your ticket appears in your dashboard with a unique QR code once payment is confirmed.",
  },
  {
    question: "What do ticket buyers pay?",
    answer:
      "Buyers pay the ticket price plus a small Tikiti platform fee at checkout: R5 per ticket under R50, R10 per ticket from R50–R200, and 5% per ticket above R200. Card processing is included — no extra payment surcharge.",
  },
  {
    question: "What do organizers pay?",
    answer: `${ORGANIZER_PAYOUT_COPY} Listing events is free. After your event, generate a settlement invoice to receive your payout.`,
  },
  {
    question: "How do organizers scan tickets at the door?",
    answer: `${ORGANIZER_APP.description} Open ${ORGANIZER_APP.name} at ${scannerAppHost()} in your browser and sign in with your Tikiti account. You can scan your own events. To let helpers scan, add their email under Door team on your event's edit page.`,
  },
  {
    question: "Can I create different ticket tiers?",
    answer: "Yes. Organizers can create multiple ticket types with their own pricing and quantities.",
  },
  {
    question: "What is the service fee?",
    answer:
      "Buyers pay a service fee on top of the ticket price: R5 under R50, R10 from R50 to R200, and 5% above R200. Organizers receive 100% of ticket face value.",
  },
  {
    question: "When do organizers get paid?",
    answer:
      "Generate a settlement invoice from your dashboard after the event date. Tikiti batches payouts per invoice — you receive 100% of ticket face value sold through the platform.",
  },
  ...INVOICE_FAQ_ITEMS,
];

export default function FaqPage() {
  return (
    <div className="bg-base-200">
      <JsonLd data={buildFaqPageJsonLd(FAQ_ITEMS)} />
      <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 py-12">
        <LegalPageHeader
          eyebrow="Help"
          title="Frequently asked questions"
          lede={`Common questions about buying tickets and selling events on ${BRAND.name}.`}
        />
        <PricingPolicy className="mb-8" />
        <div className="divide-y divide-gray-100 rounded-2xl border border-base-300 bg-base-100 px-5 shadow-sm sm:px-8">
          {FAQ_ITEMS.map((item) => {
            const isScanner = item.question === "How do organizers scan tickets at the door?";
            const anchor = item.question.startsWith("How do organizer payouts")
              ? "invoices"
              : isScanner
                ? "scanner"
                : undefined;
            return (
              <div key={item.question} id={anchor} className="py-5">
                <h2 className="text-base font-semibold text-base-content">{item.question}</h2>
                {isScanner ? (
                  <p className="mt-1.5 leading-relaxed text-base-content/80">
                    {ORGANIZER_APP.description} Open {ORGANIZER_APP.name} at {scannerAppHost()} in your
                    browser and sign in with your Tikiti account. You can scan your own events. To let
                    helpers scan, add their email under{" "}
                    <strong className="font-semibold text-base-content">Door team</strong> on your
                    event&apos;s edit page.
                  </p>
                ) : (
                  <p className="mt-1.5 leading-relaxed text-base-content/80">{item.answer}</p>
                )}
                {isScanner ? <ScannerCallout /> : null}
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}
