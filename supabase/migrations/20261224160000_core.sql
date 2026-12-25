-- Core of the salon: catalogue, people, bookings, money, messages.
-- Money is integer kobo. Times are timestamptz. Everything is denied unless a policy or function allows it.

create extension if not exists btree_gist with schema extensions;
create extension if not exists pgcrypto with schema extensions;
create extension if not exists pg_cron;

create schema if not exists private;
revoke all on schema private from public, anon, authenticated;

-- Nothing new becomes reachable by accident.
alter default privileges in schema public revoke all on tables from anon, authenticated;
alter default privileges in schema public revoke all on sequences from anon, authenticated;
alter default privileges in schema public revoke execute on functions from public, anon, authenticated;
alter default privileges in schema private revoke execute on functions from public;

-- ---------------------------------------------------------------- settings
create table public.salon_settings (
  id boolean primary key default true check (id),
  timezone text not null default 'Africa/Lagos',
  hold_minutes int not null default 10 check (hold_minutes between 5 and 30),
  slot_step_minutes int not null default 30 check (slot_step_minutes in (15, 30, 60)),
  lead_minutes int not null default 60 check (lead_minutes >= 0),
  horizon_days int not null default 60 check (horizon_days between 7 and 180),
  free_change_hours int not null default 24 check (free_change_hours >= 0),
  policy_text text not null,
  is_demo boolean not null default false,
  updated_at timestamptz not null default now()
);

create table public.opening_hours (
  weekday int primary key check (weekday between 0 and 6), -- 0 is Sunday
  opens time not null,
  closes time not null,
  is_demo boolean not null default false,
  check (closes > opens)
);

create table public.closures (
  day date primary key,
  reason text,
  is_demo boolean not null default false
);

-- ---------------------------------------------------------------- catalogue
create table public.service_categories (
  slug text primary key,
  name text not null,
  tagline text not null,
  story text not null,
  image text not null,
  sort int not null
);

create table public.services (
  id uuid primary key default gen_random_uuid(),
  slug text not null unique,
  category text not null references public.service_categories (slug),
  name text not null,
  detail text not null,
  suits text not null,
  upkeep text not null,
  image text not null,
  audience text[] not null default '{women,men}' check (audience <@ '{women,men}' and cardinality(audience) > 0),
  price_kobo bigint not null check (price_kobo > 0),
  price_from boolean not null default false,
  deposit_kobo bigint not null check (deposit_kobo > 0),
  duration_min int not null check (duration_min between 15 and 600),
  buffer_min int not null default 10 check (buffer_min between 0 and 60),
  wash_min int not null default 0 check (wash_min >= 0),
  -- While colour or cream develops the stylist is free, but the chair is not.
  processing_start_min int not null default 0 check (processing_start_min >= 0),
  processing_min int not null default 0 check (processing_min >= 0),
  sort int not null default 0,
  is_active boolean not null default true,
  is_demo boolean not null default false,
  updated_at timestamptz not null default now(),
  check (deposit_kobo <= price_kobo),
  check (wash_min <= duration_min),
  check (processing_start_min + processing_min <= duration_min)
);
create index on public.services (category, sort);

create table public.add_ons (
  id uuid primary key default gen_random_uuid(),
  slug text not null unique,
  category text not null references public.service_categories (slug),
  name text not null,
  price_kobo bigint not null check (price_kobo >= 0),
  minutes int not null default 0 check (minutes between 0 and 240),
  is_active boolean not null default true,
  is_demo boolean not null default false
);

create table public.looks (
  slug text primary key,
  service_slug text not null references public.services (slug) on update cascade,
  name text not null,
  note text not null,
  audience text not null check (audience in ('women', 'men')),
  length text not null check (length in ('short', 'medium', 'long')),
  occasions text[] not null default '{}',
  image text not null,
  source text not null default 'ai' check (source in ('ai', 'client')),
  sort int not null default 0,
  is_active boolean not null default true
);

-- ---------------------------------------------------------------- people and places
create table public.team_members (
  user_id uuid primary key references auth.users (id) on delete cascade,
  name text not null,
  role text not null check (role in ('owner', 'stylist', 'front_desk')),
  is_active boolean not null default true,
  created_at timestamptz not null default now()
);

create table public.resources (
  id uuid primary key default gen_random_uuid(),
  kind text not null check (kind in ('stylist', 'chair', 'wash')),
  name text not null,
  skills text[] not null default '{}', -- category slugs, for stylists
  is_active boolean not null default true,
  is_demo boolean not null default false
);

create table public.stylist_hours (
  resource_id uuid not null references public.resources (id) on delete cascade,
  weekday int not null check (weekday between 0 and 6),
  starts time not null,
  ends time not null,
  primary key (resource_id, weekday),
  check (ends > starts)
);

create table public.clients (
  id uuid primary key default gen_random_uuid(),
  user_id uuid unique references auth.users (id) on delete set null,
  phone text not null unique check (phone ~ '^\+[1-9][0-9]{9,14}$'),
  name text not null check (char_length(name) between 1 and 80),
  email text check (email ~* '^[^@\s]+@[^@\s]+\.[^@\s]+$' and char_length(email) <= 200),
  notes text check (char_length(notes) <= 2000),
  created_at timestamptz not null default now()
);

-- Append only: what was agreed, in which words, and when.
create table public.consents (
  id bigint generated always as identity primary key,
  client_id uuid not null references public.clients (id) on delete cascade,
  kind text not null check (kind in ('reminders', 'care_tips', 'offers')),
  granted boolean not null,
  wording text not null,
  source text not null,
  created_at timestamptz not null default now()
);

-- ---------------------------------------------------------------- bookings
create table public.bookings (
  id uuid primary key default gen_random_uuid(),
  reference text not null unique,
  client_id uuid not null references public.clients (id),
  service_id uuid not null references public.services (id),
  look_slug text references public.looks (slug) on update cascade on delete set null,
  starts_at timestamptz not null,
  ends_at timestamptz not null,
  status text not null default 'held'
    check (status in ('held', 'confirmed', 'arrived', 'completed', 'no_show', 'cancelled', 'expired')),
  -- Copied at booking time, so later price changes never touch an agreed booking.
  service_name text not null,
  -- Kept per booking: someone who only knows a phone number must not be able to change that client's details.
  contact_name text not null check (char_length(contact_name) between 1 and 80),
  contact_email text check (contact_email ~* '^[^@\s]+@[^@\s]+\.[^@\s]+$' and char_length(contact_email) <= 200),
  price_kobo bigint not null check (price_kobo >= 0),
  deposit_kobo bigint not null check (deposit_kobo >= 0),
  paid_kobo bigint not null default 0 check (paid_kobo >= 0),
  add_ons jsonb not null default '[]',
  client_note text check (char_length(client_note) <= 500),
  source text not null default 'web' check (source in ('web', 'walk_in', 'admin', 'passion')),
  hold_expires_at timestamptz,
  manage_token_hash bytea not null,
  idempotency_key text unique check (char_length(idempotency_key) between 8 and 100),
  is_demo boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  check (ends_at > starts_at),
  check (status <> 'held' or hold_expires_at is not null)
);
create index on public.bookings (starts_at);
create index on public.bookings (client_id);
create index on public.bookings (hold_expires_at) where status = 'held';

-- The rule that makes double booking impossible, whatever the application does.
create table public.resource_claims (
  id bigint generated always as identity primary key,
  resource_id uuid not null references public.resources (id),
  booking_id uuid references public.bookings (id) on delete cascade,
  period tstzrange not null check (not isempty(period)),
  reason text, -- set for blocked time, which has no booking
  created_at timestamptz not null default now(),
  check ((booking_id is null) <> (reason is null)),
  constraint no_double_booking exclude using gist (resource_id with =, period with &&)
);
create index on public.resource_claims (booking_id);

-- ---------------------------------------------------------------- money
create table public.payments (
  id uuid primary key default gen_random_uuid(),
  booking_id uuid not null references public.bookings (id),
  provider text not null check (provider in ('paystack', 'fake')),
  reference text not null unique,
  amount_kobo bigint not null check (amount_kobo > 0),
  currency text not null default 'NGN' check (currency = 'NGN'),
  status text not null default 'pending' check (status in ('pending', 'paid', 'failed')),
  paid_at timestamptz,
  created_at timestamptz not null default now()
);
create index on public.payments (booking_id);

create table public.payment_events (
  id bigint generated always as identity primary key,
  provider text not null,
  event_key text not null,
  type text not null,
  reference text,
  outcome text,
  payload jsonb not null,
  created_at timestamptz not null default now(),
  unique (provider, event_key)
);

create table public.refund_tasks (
  id uuid primary key default gen_random_uuid(),
  booking_id uuid not null references public.bookings (id),
  payment_id uuid not null unique references public.payments (id),
  amount_kobo bigint not null check (amount_kobo > 0),
  reason text not null,
  status text not null default 'open' check (status in ('open', 'done')),
  created_at timestamptz not null default now()
);

-- ---------------------------------------------------------------- messages, limits, audit
create table public.outbox (
  id uuid primary key default gen_random_uuid(),
  dedupe_key text not null unique,
  kind text not null,
  channel text not null check (channel in ('email', 'whatsapp_tap')),
  client_id uuid references public.clients (id) on delete cascade,
  booking_id uuid references public.bookings (id) on delete cascade,
  basis text not null, -- why we may send it, for example 'transactional'
  payload jsonb not null default '{}',
  send_after timestamptz not null default now(),
  status text not null default 'queued' check (status in ('queued', 'sending', 'sent', 'failed', 'cancelled')),
  attempts int not null default 0,
  sent_via text,
  sent_at timestamptz,
  created_at timestamptz not null default now()
);
create index on public.outbox (send_after) where status = 'queued';

create table public.audit_log (
  id bigint generated always as identity primary key,
  actor uuid,
  action text not null,
  target text,
  detail jsonb not null default '{}',
  created_at timestamptz not null default now()
);

create table private.rate_limits (
  key text not null,
  window_start timestamptz not null,
  hits int not null default 0,
  primary key (key, window_start)
);

-- ---------------------------------------------------------------- row level security: deny by default
do $$
declare t text;
begin
  for t in select tablename from pg_tables where schemaname = 'public' loop
    execute format('alter table public.%I enable row level security', t);
    execute format('revoke all on public.%I from anon, authenticated', t);
  end loop;
end $$;
alter table private.rate_limits enable row level security;

-- Anyone may read the live catalogue. Nobody may write it from a browser.
grant select on public.service_categories, public.services, public.add_ons, public.looks,
  public.opening_hours, public.closures, public.salon_settings to anon, authenticated;
create policy "read categories" on public.service_categories for select to anon, authenticated using (true);
create policy "read live services" on public.services for select to anon, authenticated using (is_active);
create policy "read live add-ons" on public.add_ons for select to anon, authenticated using (is_active);
create policy "read live looks" on public.looks for select to anon, authenticated using (is_active);
create policy "read hours" on public.opening_hours for select to anon, authenticated using (true);
create policy "read closures" on public.closures for select to anon, authenticated using (true);
create policy "read settings" on public.salon_settings for select to anon, authenticated using (true);

-- A signed-in client may read only their own record and bookings.
grant select (id, user_id, phone, name, email, created_at) on public.clients to authenticated;
create policy "own client record" on public.clients for select to authenticated
  using (user_id = (select auth.uid()));
grant select (id, reference, client_id, service_id, look_slug, starts_at, ends_at, status, service_name,
  price_kobo, deposit_kobo, paid_kobo, add_ons, client_note, hold_expires_at, created_at) on public.bookings to authenticated;
create policy "own bookings" on public.bookings for select to authenticated
  using (client_id in (select c.id from public.clients c where c.user_id = (select auth.uid())));
