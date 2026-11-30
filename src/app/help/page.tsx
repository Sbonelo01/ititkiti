import Link from "next/link";
import { buildPageMetadata } from "@/lib/seo/metadata";
import { BRAND } from "@/constants/branding";

export const metadata = buildPageMetadata({
  title: "Help Center",
  description: `Get help buying tickets, creating events, and validating QR entry with ${BRAND.name} and Tikiti Scanner at scan.tikiti.fun.`,
  path: "/help",
});

export default function HelpPage() {
  return (
    <main className="min-h-screen bg-base-200">
      <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 py-12">
        <h1 className="text-4xl font-bold text-base-content mb-4">Help Center</h1>
        <p className="text-base-content/80 mb-8">
          Need a hand with buying tickets, managing events, or validating entry? Start with the resources below.
        </p>
        <div className="card card-border bg-base-100 shadow-md">
          <div className="card-body gap-4 text-base">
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
        </div>
      </div>
    </main>
  );
}
