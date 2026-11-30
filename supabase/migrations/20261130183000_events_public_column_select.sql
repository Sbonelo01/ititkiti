-- Not applied by the application. Review and apply only with explicit approval.
-- Apply after 20261130120000_event_category_and_contact_phone.sql. That
-- migration is already on production; this file is a follow-up and is not
-- applied by this change.
--
-- REVOKE SELECT (organizer_contact_phone) does nothing while anon or
-- authenticated still hold table-level SELECT on public.events. Table SELECT
-- covers every column, including columns added later. This migration removes
-- that table grant and replaces it with SELECT on an explicit column list
-- that omits organizer_contact_phone.
--
-- New columns added to public.events later are not readable by anon or
-- authenticated until they are added to the GRANT list below. service_role
-- keeps full table access and is how the server reads the contact number.
--
-- INSERT, UPDATE, and DELETE for authenticated are unchanged. An organizer
-- session can still write organizer_contact_phone; the web app writes it
-- only through the service-role API, and a browser SELECT of that column
-- is denied.
--
-- Known columns after 20261130120000, excluding organizer_contact_phone:
-- id, title, description, date, location, price, total_tickets, organizer_id,
-- poster_url, created_at, category, show_contact_phone.
-- If production has another column, this GRANT does not include it, and a
-- browser query that names it will fail until the GRANT is extended.

revoke select on table public.events from public, anon, authenticated;

revoke select (organizer_contact_phone) on table public.events from public, anon, authenticated;

grant select (
  id,
  title,
  description,
  date,
  location,
  price,
  total_tickets,
  organizer_id,
  poster_url,
  created_at,
  category,
  show_contact_phone
) on table public.events to anon, authenticated;

grant all on table public.events to service_role;
