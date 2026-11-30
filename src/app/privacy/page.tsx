import LegalPageHeader from "@/components/LegalPageHeader";
import { buildPageMetadata } from "@/lib/seo/metadata";
import { BRAND } from "@/constants/branding";

export const metadata = buildPageMetadata({
  title: "Privacy Policy",
  description: `How ${BRAND.name} collects, uses, and protects your personal data. Payments are processed securely by Paystack.`,
  path: "/privacy",
});

export default function PrivacyPage() {
  return (
    <div className="bg-base-200">
      <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 py-12">
        <LegalPageHeader eyebrow="Legal" title="Privacy policy" />
        <div className="card card-border bg-base-100 shadow-sm">
          <div className="card-body divide-y divide-base-200 text-base text-base-content/80">
            <p>
              Tikiti collects the minimum personal data required to deliver ticket purchases, account access, and event
              validation.
            </p>
            <p>
              Payment processing is handled by Paystack. We do not store card details directly on this platform.
            </p>
            <p>
              If you would like your account data reviewed or removed, please contact support using the Contact page.
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}
