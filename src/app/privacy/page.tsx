import { buildPageMetadata } from "@/lib/seo/metadata";
import { BRAND } from "@/constants/branding";

export const metadata = buildPageMetadata({
  title: "Privacy Policy",
  description: `How ${BRAND.name} collects, uses, and protects your personal data. Payments are processed securely by Paystack.`,
  path: "/privacy",
});

export default function PrivacyPage() {
  return (
    <main className="min-h-screen bg-base-200">
      <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 py-12">
        <h1 className="text-4xl font-bold text-base-content mb-4">Privacy Policy</h1>
        <div className="card card-border bg-base-100 shadow-md">
          <div className="card-body gap-4 text-base text-base-content/80">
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
    </main>
  );
}
