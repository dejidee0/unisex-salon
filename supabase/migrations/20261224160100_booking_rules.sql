-- The booking engine. Prices, durations, deposits and free times are decided here and nowhere else.

create function private.normal_phone(p text) returns text
language sql immutable set search_path = '' as $$
  select case
    when d ~ '^0[789][01][0-9]{8}$' then '+234' || substr(d, 2)
    when d ~ '^234[789][01][0-9]{8}$' then '+' || d
    when p ~ '^\s*\+' and d ~ '^[1-9][0-9]{9,14}$' then '+' || d
  end
  from (select regexp_replace(coalesce(p, ''), '[^0-9]', '', 'g') as d) x
$$;

create function private.tz() returns text
language sql stable set search_path = '' as $$ select timezone from public.salon_settings $$;

-- What one appointment needs: which kind of resource, and for exactly which time.
create function private.plan(p_service uuid, p_extra_min int, p_start timestamptz)
returns table (kind text, period tstzrange)
language sql stable set search_path = '' as $$
  with s as (
    select *, p_start as t0, p_start + make_interval(mins => duration_min + p_extra_min) as t1
    from public.services where id = p_service
  )
  select 'chair', tstzrange(t0, t1) from s
  union all
  select 'wash', tstzrange(t0, t0 + make_interval(mins => wash_min)) from s where wash_min > 0
  union all
  select 'stylist', tstzrange(t0, t1 + make_interval(mins => buffer_min)) from s where processing_min = 0
  union all
  select 'stylist', tstzrange(t0, t0 + make_interval(mins => processing_start_min)) from s
    where processing_min > 0 and processing_start_min > 0
  union all
  select 'stylist', tstzrange(t0 + make_interval(mins => processing_start_min + processing_min), t1 + make_interval(mins => buffer_min)) from s
    where processing_min > 0
$$;

-- Resources of one kind that could take every period the plan needs from them.
create function private.free_resources(p_kind text, p_category text, p_periods tstzrange[], p_only uuid default null)
returns setof uuid
language sql stable set search_path = '' as $$
  select r.id
  from public.resources r
  where r.kind = p_kind and r.is_active
    and (p_only is null or r.id = p_only)
    and (p_kind <> 'stylist' or p_category = any (r.skills))
    and (p_kind <> 'stylist' or not exists (
      select 1 from unnest(p_periods) x
      where not exists (
        select 1 from public.stylist_hours h
        where h.resource_id = r.id
          and h.weekday = extract(dow from lower(x) at time zone private.tz())
          and h.starts <= (lower(x) at time zone private.tz())::time
          and h.ends >= (lower(x) at time zone private.tz())::time
      )
    ))
    and not exists (
      select 1 from public.resource_claims c
      left join public.bookings b on b.id = c.booking_id
      where c.resource_id = r.id
        and c.period operator(pg_catalog.&&) any (p_periods)
        -- A hold that ran out no longer blocks anyone, even before the clean-up job sees it.
        and not (b.status = 'held' and b.hold_expires_at < now())
    )
$$;

create function private.periods(p_kind text, p_service uuid, p_extra int, p_start timestamptz)
returns tstzrange[]
language sql stable set search_path = '' as $$
  select coalesce(array_agg(period), '{}') from private.plan(p_service, p_extra, p_start) where kind = p_kind
$$;

create function private.can_seat(p_service uuid, p_category text, p_extra int, p_start timestamptz, p_stylist uuid default null)
returns boolean
language sql stable set search_path = '' as $$
  select exists (select 1 from private.free_resources('stylist', p_category, private.periods('stylist', p_service, p_extra, p_start), p_stylist))
    and exists (select 1 from private.free_resources('chair', p_category, private.periods('chair', p_service, p_extra, p_start)))
    and (
      cardinality(private.periods('wash', p_service, p_extra, p_start)) = 0
      or exists (select 1 from private.free_resources('wash', p_category, private.periods('wash', p_service, p_extra, p_start)))
    )
$$;

-- Is this a time the salon offers at all? Opening hours, grid, notice and horizon.
create function private.is_offered(p_start timestamptz, p_minutes int, p_walk_in boolean default false)
returns boolean
language sql stable set search_path = '' as $$
  select exists (
    select 1
    from public.salon_settings s
    cross join lateral (select p_start at time zone s.timezone as local) l
    join public.opening_hours o on o.weekday = extract(dow from l.local)
    where l.local::time >= o.opens
      and l.local + make_interval(mins => p_minutes) <= l.local::date + o.closes
      and not exists (select 1 from public.closures c where c.day = l.local::date)
      and (p_walk_in or (
        extract(epoch from l.local::time - o.opens)::int % (s.slot_step_minutes * 60) = 0
        and p_start >= now() + make_interval(mins => s.lead_minutes)
        and p_start < now() + make_interval(days => s.horizon_days)
      ))
  )
$$;

-- Free start times. Reveals times only: never who is booked, or how many people work here.
create function public.get_availability(p_service text, p_from date default null, p_days int default 7, p_add_ons text[] default '{}')
returns table (day date, starts_at timestamptz)
language plpgsql stable security definer set search_path = '' as $$
declare
  svc public.services;
  cfg public.salon_settings;
  extra int;
  first_day date;
begin
  select * into svc from public.services where slug = p_service and is_active;
  if not found then return; end if;
  select * into cfg from public.salon_settings;
  select coalesce(sum(a.minutes), 0) into extra from public.add_ons a
    where a.slug = any (p_add_ons[1:10]) and a.category = svc.category and a.is_active;
  first_day := greatest(coalesce(p_from, (now() at time zone cfg.timezone)::date), (now() at time zone cfg.timezone)::date);
  return query
    select d::date, t.at
    from generate_series(first_day, first_day + least(greatest(p_days, 1), 14) - 1, interval '1 day') d
    join public.opening_hours o on o.weekday = extract(dow from d)
    cross join lateral (
      select g at time zone cfg.timezone as at
      from generate_series(
        d::date + o.opens,
        d::date + o.closes - make_interval(mins => svc.duration_min + extra),
        make_interval(mins => cfg.slot_step_minutes)
      ) g
    ) t
    where private.is_offered(t.at, svc.duration_min + extra)
      and private.can_seat(svc.id, svc.category, extra, t.at)
    order by 2;
end $$;
grant execute on function public.get_availability to anon, authenticated;

create function private.release_expired_holds() returns int
language plpgsql set search_path = '' as $$
declare n int;
begin
  with gone as (
    update public.bookings set status = 'expired', updated_at = now()
    where id in (select id from public.bookings where status = 'held' and hold_expires_at < now() for update skip locked)
    returning id
  ), freed as (
    delete from public.resource_claims where booking_id in (select id from gone)
  )
  select count(*) into n from gone;
  return n;
end $$;

-- Gives a booking its stylist, chair and basin. Returns false when the time has gone.
create function private.claim(p_booking uuid, p_service uuid, p_category text, p_extra int, p_start timestamptz, p_stylist uuid default null)
returns boolean
language plpgsql set search_path = '' as $$
declare
  who uuid; chair uuid; basin uuid;
  wash tstzrange[] := private.periods('wash', p_service, p_extra, p_start);
begin
  for attempt in 1..8 loop
    -- The quietest stylist that day goes first, so work is shared fairly.
    select f.id into who
    from private.free_resources('stylist', p_category, private.periods('stylist', p_service, p_extra, p_start), p_stylist) f (id)
    order by (
      select count(*) from public.resource_claims c
      where c.resource_id = f.id and c.period && tstzrange(date_trunc('day', p_start), date_trunc('day', p_start) + interval '1 day')
    ), random() limit 1;
    select f.id into chair from private.free_resources('chair', p_category, private.periods('chair', p_service, p_extra, p_start)) f (id) order by random() limit 1;
    basin := null;
    if cardinality(wash) > 0 then
      select f.id into basin from private.free_resources('wash', p_category, wash) f (id) order by random() limit 1;
    end if;
    if who is null or chair is null or (cardinality(wash) > 0 and basin is null) then return false; end if;
    begin
      insert into public.resource_claims (resource_id, booking_id, period)
      select case p.kind when 'stylist' then who when 'chair' then chair else basin end, p_booking, p.period
      from private.plan(p_service, p_extra, p_start) p;
      return true;
    exception when exclusion_violation or deadlock_detected then
      null; -- Someone else got there first. Look again.
    end;
  end loop;
  return false;
end $$;

create function private.new_reference() returns text
language sql volatile set search_path = '' as $$
  select 'LJ-' || string_agg(substr('ABCDEFGHJKMNPQRSTUVWXYZ23456789', 1 + get_byte(b, i) % 31, 1), '')
  from (select extensions.gen_random_bytes(7) as b) x, generate_series(0, 6) i
$$;

create function private.summary(b public.bookings) returns jsonb
language sql stable set search_path = '' as $$
  select jsonb_build_object(
    'reference', b.reference, 'status', b.status, 'service', b.service_name, 'addOns', b.add_ons,
    'look', b.look_slug, 'startsAt', b.starts_at, 'endsAt', b.ends_at, 'priceKobo', b.price_kobo,
    'depositKobo', b.deposit_kobo, 'paidKobo', b.paid_kobo, 'holdExpiresAt', b.hold_expires_at,
    'freeChangeUntil', b.starts_at - make_interval(hours => (select free_change_hours from public.salon_settings))
  )
$$;

-- Holds a slot for ten minutes. The caller sends choices only; every figure is worked out here.
create function public.create_hold(p jsonb) returns jsonb
language plpgsql security definer set search_path = '' as $$
declare
  svc public.services;
  cfg public.salon_settings;
  b public.bookings;
  v_client uuid;
  v_phone text := private.normal_phone(p ->> 'phone');
  person text := nullif(btrim(regexp_replace(coalesce(p ->> 'name', ''), '\s+', ' ', 'g')), '');
  mail text := lower(nullif(btrim(coalesce(p ->> 'email', '')), ''));
  v_start timestamptz;
  extra int; extra_kobo bigint; chosen jsonb;
  token text := encode(extensions.gen_random_bytes(32), 'hex');
begin
  if v_phone is null then return jsonb_build_object('error', 'bad_phone'); end if;
  if person is null or char_length(person) > 80 then return jsonb_build_object('error', 'bad_name'); end if;
  if mail is not null and (mail !~ '^[^@\s]+@[^@\s]+\.[^@\s]+$' or char_length(mail) > 200) then
    return jsonb_build_object('error', 'bad_email');
  end if;
  begin
    v_start := (p ->> 'startsAt')::timestamptz;
  exception when others then return jsonb_build_object('error', 'bad_time');
  end;

  select * into svc from public.services where slug = p ->> 'service' and is_active;
  if not found or v_start is null then return jsonb_build_object('error', 'bad_choice'); end if;
  select * into cfg from public.salon_settings;

  -- One at a time per day keeps the queue fair. The exclusion constraint is still what guarantees it.
  perform pg_advisory_xact_lock(hashtextextended('hold:' || (v_start at time zone cfg.timezone)::date, 0));

  if p ->> 'idempotencyKey' is not null then
    select x.* into b from public.bookings x join public.clients c on c.id = x.client_id
      where x.idempotency_key = p ->> 'idempotencyKey' and c.phone = v_phone;
    if found then
      -- The same tap sent twice: same booking, with a fresh private link.
      update public.bookings set manage_token_hash = extensions.digest(token, 'sha256') where id = b.id;
      return private.summary(b) || jsonb_build_object('token', token, 'repeated', true);
    end if;
  end if;

  select coalesce(sum(a.minutes), 0), coalesce(sum(a.price_kobo), 0),
      coalesce(jsonb_agg(jsonb_build_object('name', a.name, 'priceKobo', a.price_kobo, 'minutes', a.minutes) order by a.name), '[]')
    into extra, extra_kobo, chosen
    from public.add_ons a
    where a.category = svc.category and a.is_active
      and a.slug in (select jsonb_array_elements_text(case when jsonb_typeof(p -> 'addOns') = 'array' then p -> 'addOns' else '[]' end) limit 10);

  if not private.is_offered(v_start, svc.duration_min + extra) then return jsonb_build_object('error', 'not_offered'); end if;

  perform private.release_expired_holds();
  insert into public.clients (phone, name) values (v_phone, person) on conflict (phone) do nothing;
  select c.id into v_client from public.clients c where c.phone = v_phone;
  if (select count(*) from public.bookings x where x.client_id = v_client and x.status = 'held') >= 2 then
    return jsonb_build_object('error', 'too_many_holds');
  end if;

  insert into public.bookings (reference, client_id, service_id, look_slug, starts_at, ends_at, service_name, contact_name, contact_email, price_kobo,
      deposit_kobo, add_ons, client_note, source, hold_expires_at, manage_token_hash, idempotency_key, is_demo)
    values (private.new_reference(), v_client, svc.id, (select l.slug from public.looks l where l.slug = p ->> 'look' and l.is_active),
      v_start, v_start + make_interval(mins => svc.duration_min + extra), svc.name, person, mail, svc.price_kobo + extra_kobo,
      svc.deposit_kobo, chosen, nullif(left(btrim(coalesce(p ->> 'note', '')), 500), ''), 'web',
      now() + make_interval(mins => cfg.hold_minutes), extensions.digest(token, 'sha256'), p ->> 'idempotencyKey', svc.is_demo)
    returning * into b;

  if not private.claim(b.id, svc.id, svc.category, extra, v_start) then
    delete from public.bookings where id = b.id;
    return jsonb_build_object('error', 'slot_taken');
  end if;

  if p ? 'reminders' then
    insert into public.consents (client_id, kind, granted, wording, source)
      values (v_client, 'reminders', (p ->> 'reminders')::boolean, left(coalesce(p ->> 'remindersWording', ''), 300), 'booking');
  end if;
  return private.summary(b) || jsonb_build_object('token', token);
end $$;

create function private.by_token(p_token text) returns public.bookings
language sql stable set search_path = '' as $$
  select b.* from public.bookings b
  where p_token ~ '^[0-9a-f]{64}$'
    and b.manage_token_hash = extensions.digest(p_token, 'sha256')
    and b.ends_at > now() - interval '1 day' -- the private link dies with the visit
$$;

create function public.booking_by_token(p_token text) returns jsonb
language plpgsql stable security definer set search_path = '' as $$
declare b public.bookings := private.by_token(p_token);
begin
  if b.id is null then return jsonb_build_object('error', 'not_found'); end if;
  return private.summary(b) || jsonb_build_object('serviceSlug', (select slug from public.services where id = b.service_id));
end $$;

create function public.start_payment(p_token text, p_provider text) returns jsonb
language plpgsql security definer set search_path = '' as $$
declare
  b public.bookings := private.by_token(p_token);
  pay public.payments;
begin
  if b.id is null then return jsonb_build_object('error', 'not_found'); end if;
  if b.status <> 'held' or b.hold_expires_at < now() then return jsonb_build_object('error', 'hold_ended'); end if;
  insert into public.payments (booking_id, provider, reference, amount_kobo)
    values (b.id, p_provider, 'ljh-' || encode(extensions.gen_random_bytes(12), 'hex'), b.deposit_kobo)
    returning * into pay;
  return jsonb_build_object('reference', pay.reference, 'amountKobo', pay.amount_kobo, 'email', b.contact_email, 'booking', b.reference);
end $$;

create function private.queue_booking_messages(b public.bookings) returns void
language plpgsql set search_path = '' as $$
declare
  how text := case when b.contact_email is null then 'whatsapp_tap' else 'email' end;
  facts jsonb := jsonb_build_object('reference', b.reference, 'service', b.service_name, 'startsAt', b.starts_at,
    'paidKobo', b.paid_kobo, 'dueKobo', b.price_kobo - b.paid_kobo);
begin
  insert into public.outbox (dedupe_key, kind, channel, client_id, booking_id, basis, payload, send_after)
  select k.kind || ':' || b.id || ':' || extract(epoch from b.starts_at)::bigint, k.kind, how, b.client_id, b.id, 'transactional', facts, k.at
  from (values
    ('booking_confirmed', now()),
    ('reminder_24h', b.starts_at - interval '24 hours'),
    ('reminder_2h', b.starts_at - interval '2 hours')
  ) k (kind, at)
  where k.kind = 'booking_confirmed' or k.at > now()
  on conflict (dedupe_key) do nothing;
end $$;

-- The only way a deposit is ever recorded. Safe to call twice with the same event.
create function public.record_payment(p_provider text, p_event_key text, p_type text, p_reference text,
  p_amount_kobo bigint, p_currency text, p_payload jsonb) returns text
language plpgsql security definer set search_path = '' as $$
declare
  pay public.payments;
  b public.bookings;
  svc public.services;
  result text;
begin
  insert into public.payment_events (provider, event_key, type, reference, payload)
    values (p_provider, p_event_key, p_type, p_reference, p_payload)
    on conflict (provider, event_key) do nothing;
  if not found then return 'duplicate'; end if;

  select * into pay from public.payments where reference = p_reference and provider = p_provider for update;
  if not found then result := 'unknown_reference';
  elsif pay.status = 'paid' then result := 'already_paid';
  elsif p_type <> 'charge.success' then
    update public.payments set status = 'failed' where id = pay.id;
    result := 'failed';
  elsif p_currency is distinct from pay.currency or p_amount_kobo is distinct from pay.amount_kobo then
    -- Never confirm on the wrong money. A person looks at it.
    insert into public.refund_tasks (booking_id, payment_id, amount_kobo, reason)
      values (pay.booking_id, pay.id, greatest(coalesce(p_amount_kobo, 1), 1), 'The amount paid does not match the deposit')
      on conflict (payment_id) do nothing;
    result := 'amount_mismatch';
  else
    update public.payments set status = 'paid', paid_at = now() where id = pay.id;
    select * into b from public.bookings where id = pay.booking_id for update;
    select * into svc from public.services where id = b.service_id;
    if b.status = 'held' then
      -- The hold may have run out a moment ago, but nobody has taken the slot: honour the payment.
      result := 'confirmed';
    elsif b.status = 'expired' and b.starts_at > now()
      and private.claim(b.id, svc.id, svc.category,
        (extract(epoch from b.ends_at - b.starts_at) / 60)::int - svc.duration_min, b.starts_at) then
      result := 'confirmed_late';
    else
      insert into public.refund_tasks (booking_id, payment_id, amount_kobo, reason)
        values (b.id, pay.id, pay.amount_kobo, case b.status
          when 'expired' then 'Paid after the hold ended, and the slot had gone'
          when 'cancelled' then 'Paid after the booking was cancelled'
          else 'Paid twice for one booking' end);
      result := 'refund_due';
    end if;
    if result in ('confirmed', 'confirmed_late') then
      update public.bookings set status = 'confirmed', paid_kobo = paid_kobo + pay.amount_kobo, hold_expires_at = null, updated_at = now()
        where id = b.id returning * into b;
      perform private.queue_booking_messages(b);
    end if;
  end if;
  update public.payment_events set outcome = result where provider = p_provider and event_key = p_event_key;
  return result;
end $$;

create function private.cancel_messages(p_booking uuid) returns void
language sql set search_path = '' as $$
  update public.outbox set status = 'cancelled' where booking_id = p_booking and status = 'queued'
$$;

create function private.owe_refund(b public.bookings, p_reason text) returns void
language sql set search_path = '' as $$
  insert into public.refund_tasks (booking_id, payment_id, amount_kobo, reason)
  select b.id, p.id, p.amount_kobo, p_reason from public.payments p where p.booking_id = b.id and p.status = 'paid'
  on conflict (payment_id) do nothing
$$;

create function public.cancel_by_token(p_token text) returns jsonb
language plpgsql security definer set search_path = '' as $$
declare
  b public.bookings := private.by_token(p_token);
  in_time boolean;
begin
  if b.id is null then return jsonb_build_object('error', 'not_found'); end if;
  select * into b from public.bookings where id = b.id for update;
  if b.status not in ('held', 'confirmed') or b.starts_at < now() then return jsonb_build_object('error', 'too_late'); end if;
  in_time := now() <= b.starts_at - make_interval(hours => (select free_change_hours from public.salon_settings));
  update public.bookings set status = 'cancelled', updated_at = now() where id = b.id returning * into b;
  delete from public.resource_claims where booking_id = b.id;
  perform private.cancel_messages(b.id);
  if in_time then perform private.owe_refund(b, 'Cancelled in time by the client'); end if;
  return private.summary(b) || jsonb_build_object('refundDue', in_time and b.paid_kobo > 0);
end $$;

create function public.move_by_token(p_token text, p_start timestamptz) returns jsonb
language plpgsql security definer set search_path = '' as $$
declare
  b public.bookings := private.by_token(p_token);
  svc public.services;
  extra int;
begin
  if b.id is null then return jsonb_build_object('error', 'not_found'); end if;
  perform pg_advisory_xact_lock(hashtextextended('hold:' || (p_start at time zone private.tz())::date, 0));
  select * into b from public.bookings where id = b.id for update;
  if b.status <> 'confirmed' or now() > b.starts_at - make_interval(hours => (select free_change_hours from public.salon_settings)) then
    return jsonb_build_object('error', 'too_late');
  end if;
  select * into svc from public.services where id = b.service_id;
  extra := (extract(epoch from b.ends_at - b.starts_at) / 60)::int - svc.duration_min;
  if not private.is_offered(p_start, svc.duration_min + extra) then return jsonb_build_object('error', 'not_offered'); end if;
  begin
    delete from public.resource_claims where booking_id = b.id;
    perform private.release_expired_holds();
    if not private.claim(b.id, svc.id, svc.category, extra, p_start) then raise exception 'slot_taken'; end if;
  exception when raise_exception then
    return jsonb_build_object('error', 'slot_taken'); -- The old time is kept: the delete above is undone too.
  end;
  update public.bookings set starts_at = p_start, ends_at = p_start + (b.ends_at - b.starts_at), updated_at = now()
    where id = b.id returning * into b;
  perform private.cancel_messages(b.id);
  perform private.queue_booking_messages(b);
  return private.summary(b);
end $$;

-- True while under the limit. Called by Edge Functions before any work.
create function public.allow_request(p_key text, p_max int, p_window_seconds int) returns boolean
language plpgsql security definer set search_path = '' as $$
declare n int;
begin
  insert into private.rate_limits (key, window_start, hits)
    values (p_key, to_timestamp(floor(extract(epoch from now()) / p_window_seconds) * p_window_seconds), 1)
    on conflict (key, window_start) do update set hits = private.rate_limits.hits + 1
    returning hits into n;
  return n <= p_max;
end $$;

-- Hands out due messages once each, even if two workers ask together.
create function public.take_outbox(p_limit int default 20) returns setof public.outbox
language sql security definer set search_path = '' as $$
  update public.outbox set status = 'sending', attempts = attempts + 1
  where id in (
    select id from public.outbox where status = 'queued' and channel = 'email' and send_after <= now()
    order by send_after limit least(p_limit, 50) for update skip locked
  ) returning *
$$;
create function public.finish_outbox(p_id uuid, p_ok boolean, p_via text) returns void
language sql security definer set search_path = '' as $$
  update public.outbox set
    status = case when p_ok then 'sent' when attempts >= 5 then 'failed' else 'queued' end,
    sent_via = p_via, sent_at = case when p_ok then now() end,
    send_after = case when p_ok then send_after else now() + interval '5 minutes' * attempts end
  where id = p_id and status = 'sending'
$$;

grant execute on function public.create_hold, public.booking_by_token, public.start_payment, public.record_payment,
  public.cancel_by_token, public.move_by_token, public.allow_request, public.take_outbox, public.finish_outbox to service_role;

select cron.schedule('release-expired-holds', '* * * * *', 'select private.release_expired_holds()');
-- A worker that died mid-send must not strand a message.
select cron.schedule('requeue-stuck-messages', '*/10 * * * *',
  $$update public.outbox set status = 'queued' where status = 'sending' and send_after < now() - interval '15 minutes'$$);
select cron.schedule('tidy-rate-limits', '17 3 * * *', $$delete from private.rate_limits where window_start < now() - interval '2 days'$$);
