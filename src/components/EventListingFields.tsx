"use client";

import { EVENT_CATEGORIES, EVENT_CATEGORY_LABELS } from "@/constants/eventCategories";

type EventListingFieldsProps = {
  category: string;
  contactPhone: string;
  showContactPhone: boolean;
  categoryRequired: boolean;
  phoneRequired: boolean;
  onCategoryChange: (value: string) => void;
  onContactPhoneChange: (value: string) => void;
  onShowContactPhoneChange: (value: boolean) => void;
};

export default function EventListingFields({
  category,
  contactPhone,
  showContactPhone,
  categoryRequired,
  phoneRequired,
  onCategoryChange,
  onContactPhoneChange,
  onShowContactPhoneChange,
}: EventListingFieldsProps) {
  return (
    <div className="space-y-4">
      <div>
        <label htmlFor="event-category" className="label">
          Category {categoryRequired ? <span className="text-error">*</span> : null}
        </label>
        <select
          id="event-category"
          name="category"
          value={category}
          onChange={(event) => onCategoryChange(event.target.value)}
          className="select w-full"
          required={categoryRequired}
        >
          <option value="" disabled={categoryRequired}>
            {categoryRequired ? "Choose a category" : "Not set"}
          </option>
          {EVENT_CATEGORIES.map((slug) => (
            <option key={slug} value={slug}>
              {EVENT_CATEGORY_LABELS[slug]}
            </option>
          ))}
        </select>
      </div>

      <div>
        <label htmlFor="event-contact-phone" className="label">
          Contact number {phoneRequired ? <span className="text-error">*</span> : null}
        </label>
        <input
          type="tel"
          id="event-contact-phone"
          name="organizer_contact_phone"
          inputMode="tel"
          autoComplete="tel"
          value={contactPhone}
          onChange={(event) => onContactPhoneChange(event.target.value)}
          className="input w-full"
          placeholder="082 123 4567"
          required={phoneRequired}
        />
        <p className="fieldset-label">
          South African numbers only, for example 082 123 4567 or +27 82 123 4567.
          Buyers see it only if you choose to show it.
        </p>
      </div>

      <label htmlFor="event-show-contact-phone" className="label cursor-pointer justify-start gap-3">
        <input
          id="event-show-contact-phone"
          name="show_contact_phone"
          type="checkbox"
          className="checkbox checkbox-primary"
          checked={showContactPhone}
          onChange={(event) => onShowContactPhoneChange(event.target.checked)}
        />
        <span>Show this number on the public event page</span>
      </label>
    </div>
  );
}
