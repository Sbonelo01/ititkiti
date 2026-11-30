/**
 * Columns the browser may select from public.events.
 * organizer_contact_phone is intentionally absent. The public page receives
 * that number only from the server when show_contact_phone is true.
 * category is included when the column exists; callers fall back without it
 * so the catalog still loads before the migration is applied.
 */

export const CATALOG_EVENT_COLUMNS =
  "id, title, description, date, location, price, total_tickets, organizer_id, poster_url, created_at, category";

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
