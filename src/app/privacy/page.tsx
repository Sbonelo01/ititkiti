import { InfoPageLayout } from "@/components/InfoPageLayout";
import { buildPageMetadata } from "@/lib/seo/metadata";
import { BRAND } from "@/constants/branding";

export const metadata = buildPageMetadata({
  title: "Privacy Policy",
  description: `How ${BRAND.name} collects, uses, and protects your personal data. Payments are processed securely by Paystack.`,
  path: "/privacy",
});

export default function PrivacyPage() {
  return (
    <InfoPageLayout eyebrow="Legal" title="Privacy policy">
      <div className="space-y-4">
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
    </InfoPageLayout>
  );
}
