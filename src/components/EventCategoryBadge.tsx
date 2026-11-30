import { eventCategoryLabel } from "@/constants/eventCategories";

export default function EventCategoryBadge({
  category,
  tone = "soft",
}: {
  category?: string | null;
  tone?: "soft" | "onPrimary";
}) {
  const label = eventCategoryLabel(category);
  if (!label) return null;
  const className =
    tone === "onPrimary"
      ? "badge badge-ghost bg-white/15 text-white border-0"
      : "badge badge-primary badge-soft";
  return <span className={className}>{label}</span>;
}
