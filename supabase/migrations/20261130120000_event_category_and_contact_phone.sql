-- Not applied by the application. Review and apply only with explicit approval.
-- public.events already exists in production and is not created in this repo.
-- These statements only add nullable listing fields. Existing rows stay valid:
-- category and organizer_contact_phone are null, and show_contact_phone is false.
--
-- Assumption: public.events is the live events table (id, title, description,
-- date, location, price, total_tickets, organizer_id, poster_url, created_at,
-- plus any other columns already in production). This file does not recreate it
-- and does not change existing RLS policies.
--
-- Table-level GRANT SELECT to anon and authenticated (see
-- 20260915_public_rls_policies.sql) covers columns added later, so this
-- column is readable through the Data API until
-- 20261130183000_events_public_column_select.sql replaces that table grant
-- with an explicit column list. A column-level REVOKE does not hide it
-- while the table-level SELECT remains.

alter table public.events
  add column if not exists organizer_contact_phone text;

alter table public.events
  add column if not exists show_contact_phone boolean not null default false;

alter table public.events
  add column if not exists category text;

comment on column public.events.organizer_contact_phone is
  'Organiser contact for this event, E.164 +27. Private unless show_contact_phone is true. Not copied from auth.';

comment on column public.events.show_contact_phone is
  'When true, the event page may show organizer_contact_phone. Default false so existing rows stay hidden.';

comment on column public.events.category is
  'Fixed category slug. Null on rows created before this column existed.';

do $$
begin
  if not exists (
    select 1
    from pg_constraint
    where conname = 'events_organizer_contact_phone_e164'
      and conrelid = 'public.events'::regclass
  ) then
    alter table public.events
      add constraint events_organizer_contact_phone_e164
      check (
        organizer_contact_phone is null
        or organizer_contact_phone ~ '^\+27[1-9][0-9]{8}$'
      );
  end if;
end
$$;

do $$
begin
  if not exists (
    select 1
    from pg_constraint
    where conname = 'events_public_contact_requires_phone'
      and conrelid = 'public.events'::regclass
  ) then
    alter table public.events
      add constraint events_public_contact_requires_phone
      check (
        show_contact_phone = false
        or organizer_contact_phone is not null
      );
  end if;
end
$$;

do $$
begin
  if not exists (
    select 1
    from pg_constraint
    where conname = 'events_category_known'
      and conrelid = 'public.events'::regclass
  ) then
    alter table public.events
      add constraint events_category_known
      check (
        category is null
        or category in (
          'music',
          'nightlife',
          'comedy',
          'arts_culture',
          'food_drink',
          'sports_fitness',
          'business_networking',
          'education_workshops',
          'community',
          'family_kids',
          'religious_spiritual',
          'festivals',
          'other'
        )
      );
  end if;
end
$$;

create index if not exists idx_events_category
  on public.events (category);
