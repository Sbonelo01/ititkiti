import { readFileSync, readdirSync } from "node:fs";
import path from "node:path";
import { describe, expect, it } from "vitest";
import { EVENT_CATEGORIES } from "@/constants/eventCategories";

const migrationsDir = path.resolve(process.cwd(), "supabase/migrations");
const fileName = readdirSync(migrationsDir).find((name) =>
  name.endsWith("_event_category_and_contact_phone.sql")
);
const MIGRATION = fileName ? readFileSync(path.join(migrationsDir, fileName), "utf8") : "";
const SQL = MIGRATION.split("\n")
  .filter((line) => !line.trim().startsWith("--"))
  .join("\n");

describe("event category and contact phone migration", () => {
  it("is a dated alter against the existing events table", () => {
    expect(fileName).toBe("20261130120000_event_category_and_contact_phone.sql");
    expect(MIGRATION).toContain("Not applied");
    expect(SQL).toContain("add column if not exists organizer_contact_phone text");
    expect(SQL).toContain("add column if not exists show_contact_phone boolean not null default false");
    expect(SQL).toContain("add column if not exists category text");
    expect(SQL.toLowerCase()).not.toContain("create table");
    expect(SQL.toLowerCase()).not.toContain("create policy");
    expect(SQL.toLowerCase()).not.toContain("enable row level security");
  });

  it("adds the check constraints and category index only when missing", () => {
    expect(SQL).toContain("events_organizer_contact_phone_e164");
    expect(SQL).toContain("events_public_contact_requires_phone");
    expect(SQL).toContain("events_category_known");
    expect(SQL).toContain("pg_constraint");
    expect(SQL).toContain("create index if not exists idx_events_category");
    for (const category of EVENT_CATEGORIES) {
      expect(SQL).toContain(`'${category}'`);
    }
  });

  it("does not revoke column access in the executable SQL", () => {
    expect(SQL.toLowerCase()).not.toContain("revoke");
    expect(MIGRATION).toContain(
      "revoke select (organizer_contact_phone) on table public.events from anon"
    );
  });
});
