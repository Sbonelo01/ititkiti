/**
 * Columns anon and authenticated may read after
 * supabase/migrations/20261130183000_events_public_column_select.sql.
 * organizer_contact_phone is omitted on purpose. Owners read it through
 * GET /api/events/[eventId], which uses the service role.
 *
 * A new public.events column is invisible to the browser until it is added
 * here and to that migration's GRANT list.
 */
export const PUBLIC_EVENT_SELECT_COLUMNS = [
  "id",
  "title",
  "description",
  "date",
  "location",
  "price",
  "total_tickets",
  "tickets_sold",
  "organizer_id",
  "poster_url",
  "created_at",
  "category",
  "show_contact_phone",
] as const;

/**
 * Columns the browser catalog selects.
 * category is included when the column exists; callers fall back without it
 * so the catalog still loads before that column is present.
 */
/** Catalog queries do not ask for show_contact_phone or tickets_sold. Both stay granted. */
const CATALOG_SKIP = new Set<string>(["show_contact_phone", "tickets_sold"]);

export const CATALOG_EVENT_COLUMNS = PUBLIC_EVENT_SELECT_COLUMNS.filter(
  (column) => !CATALOG_SKIP.has(column)
).join(", ");

export const CATALOG_EVENT_COLUMNS_WITHOUT_CATEGORY =
  "id, title, description, date, location, price, total_tickets, organizer_id, poster_url, created_at";

type PostgrestErrorLike = { code?: string; message?: string } | null;

export function isMissingEventColumnError(error: PostgrestErrorLike | undefined): boolean {
  if (!error) return false;
  const code = error.code ?? "";
  if (code === "42703" || code === "PGRST204") return true;
  const message = (error.message ?? "").toLowerCase();
  return (
    message.includes("does not exist") ||
    message.includes("schema cache") ||
    message.includes("could not find the")
  );
}

function readQueryResult<T>(value: unknown): { data: T | null; error: PostgrestErrorLike } {
  if (!value || typeof value !== "object") {
    return { data: null, error: { message: "Empty event query result" } };
  }
  const record = value as { data?: T | null; error?: PostgrestErrorLike };
  return {
    data: record.data ?? null,
    error: record.error ?? null,
  };
}

/** `run` may return a Supabase builder. The column list is the only thing that changes. */
export async function selectCatalogRows<T>(
  run: (columns: string) => unknown
): Promise<{ data: T | null; error: PostgrestErrorLike }> {
  const extended = readQueryResult<T>(await Promise.resolve(run(CATALOG_EVENT_COLUMNS)));
  if (!isMissingEventColumnError(extended.error)) return extended;
  return readQueryResult<T>(await Promise.resolve(run(CATALOG_EVENT_COLUMNS_WITHOUT_CATEGORY)));
}
