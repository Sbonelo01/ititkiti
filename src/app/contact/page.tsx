import { buildPageMetadata } from "@/lib/seo/metadata";
import { BRAND } from "@/constants/branding";

export const metadata = buildPageMetadata({
  title: "Contact Us",
  description: `Contact ${BRAND.name} for ticketing support, event setup help, and platform questions. Durban, South Africa.`,
  path: "/contact",
});

export default function ContactPage() {
  return (
    <main className="min-h-screen bg-base-200">
      <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 py-12">
        <h1 className="text-4xl font-bold text-base-content mb-4">Contact Us</h1>
        <p className="text-base-content/80 mb-8">
          We are here to help with platform support, event setup, and ticketing questions.
        </p>
        <div className="card card-border bg-base-100 shadow-md">
          <div className="card-body gap-3 text-base text-base-content/80">
            <p><span className="font-semibold text-base-content">Email:</span> info@tikiti.fun</p>
            <p><span className="font-semibold text-base-content">Phone:</span> +27 61 069 2364</p>
            <p><span className="font-semibold text-base-content">Location:</span> Durban, South Africa</p>
          </div>
        </div>
      </div>
    </main>
  );
}
