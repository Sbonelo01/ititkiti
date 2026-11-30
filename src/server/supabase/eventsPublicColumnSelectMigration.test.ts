import { readFileSync, readdirSync } from "node:fs";
import path from "node:path";
import { describe, expect, it } from "vitest";
import { PUBLIC_EVENT_SELECT_COLUMNS } from "@/lib/events/catalogEventColumns";

const migrationsDir = path.resolve(process.cwd(), "supabase/migrations");
const fileName = readdirSync(migrationsDir).find((name) =>
  name.endsWith("_events_public_column_select.sql")
);
const MIGRATION = fileName ? readFileSync(path.join(migrationsDir, fileName), "utf8") : "";
const SQL = MIGRATION.split("\n")
  .filter((line) => !line.trim().startsWith("--"))
  .join("\n")
  .toLowerCase();

function grantList(): string[] {
  const match = SQL.match(/grant select\s*\(([\s\S]*?)\)\s*on table public\.events to anon, authenticated/);
  if (!match) return [];
  return match[1]
    .split(",")
    .map((column) => column.trim())
    .filter(Boolean);
}

describe("events public column select migration", () => {
  it("is a dated follow-up that replaces table select with a column list", () => {
    expect(fileName).toBe("20261130183000_events_public_column_select.sql");
    expect(MIGRATION).toContain("Not applied");
    expect(MIGRATION).toContain("New columns added to public.events later");
    expect(SQL).toContain("revoke select on table public.events from public, anon, authenticated");
    expect(SQL).toContain(
      "revoke select (organizer_contact_phone) on table public.events from public, anon, authenticated"
    );
    expect(SQL).toContain("grant all on table public.events to service_role");
    expect(SQL).not.toContain("grant select on table public.events to anon");
    expect(SQL).not.toContain("grant select on table public.events to authenticated");
  });

  it("grants every public column and withholds the contact number", () => {
    expect(grantList()).toEqual([...PUBLIC_EVENT_SELECT_COLUMNS]);
    expect(grantList()).not.toContain("organizer_contact_phone");
  });
});
