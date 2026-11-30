import Link from "next/link";
import { InfoPageLayout } from "@/components/InfoPageLayout";
import { buildPageMetadata } from "@/lib/seo/metadata";
import { BRAND } from "@/constants/branding";

export const metadata = buildPageMetadata({
  title: "Help Center",
  description: `Get help buying tickets, creating events, and validating QR entry with ${BRAND.name} and Tikiti Scanner at scan.tikiti.fun.`,
  path: "/help",
});

export default function HelpPage() {
  return (
    <InfoPageLayout
      eyebrow="Help"
      title="Help centre"
      lede="Need a hand with buying tickets, managing events, or validating entry? Start with the resources below."
    >
      <div className="space-y-4 text-base">
            <h2 className="text-xl font-semibold text-base-content">Popular topics</h2>
            <ul className="list-disc pl-5 text-base-content/80 space-y-2">
              <li>How to buy tickets and access your QR code</li>
              <li>How organizers create and edit events</li>
              <li>How ticket validation works for staff and admins</li>
            </ul>
            <p className="text-base-content/80">
              Still stuck? Visit{" "}
              <Link href="/contact" className="link link-hover link-primary font-semibold">
                Contact Us
              </Link>
              .
            </p>
      </div>
    </InfoPageLayout>
  );
}
