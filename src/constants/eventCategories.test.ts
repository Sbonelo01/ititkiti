import { describe, expect, it } from "vitest";
import {
  EVENT_CATEGORIES,
  EVENT_CATEGORY_LABELS,
  eventCategoryLabel,
  isEventCategory,
} from "@/constants/eventCategories";
import { eventCategorySchema } from "@/lib/events/eventListingFields";

describe("event categories", () => {
  it("accepts only the fixed list", () => {
    for (const category of EVENT_CATEGORIES) {
      expect(isEventCategory(category)).toBe(true);
      expect(eventCategorySchema.safeParse(category).success).toBe(true);
      expect(eventCategoryLabel(category)).toBe(EVENT_CATEGORY_LABELS[category]);
    }
  });

  it("rejects unknown, empty, and non-string categories", () => {
    expect(isEventCategory("concerts")).toBe(false);
    expect(isEventCategory("Music")).toBe(false);
    expect(isEventCategory("")).toBe(false);
    expect(isEventCategory(null)).toBe(false);
    expect(eventCategorySchema.safeParse("concerts").success).toBe(false);
    expect(eventCategorySchema.safeParse("").success).toBe(false);
    expect(eventCategoryLabel("concerts")).toBeNull();
  });
});
