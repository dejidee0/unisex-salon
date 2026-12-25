-- What the salon team can do from the admin. Every function checks the role itself and leaves an audit line.

create function private.need_role(p_roles text[]) returns public.team_members
language plpgsql stable security definer set search_path = '' as $$
declare m public.team_members;
begin
  select * into m from public.team_members where user_id = auth.uid() and is_active and role = any (p_roles);
  if not found then raise exception 'not_allowed' using errcode = '42501'; end if;
  -- Once two-factor is set up, a password alone is never enough.
  if coalesce(auth.jwt() ->> 'aal', 'aal1') <> 'aal2'
    and exists (select 1 from auth.mfa_factors f where f.user_id = m.user_id and f.status = 'verified') then
    raise exception 'second_factor_needed' using errcode = '42501';
  end if;
  return m;
end $$;

create function private.audit(p_action text, p_target text, p_detail jsonb default '{}') returns void
language sql set search_path = '' as $$
  insert into public.audit_log (actor, action, target, detail) values (auth.uid(), p_action, p_target, p_detail)
$$;

create function public.admin_me() returns jsonb
language plpgsql stable security definer set search_path = '' as $$
declare m public.team_members := private.need_role('{owner,stylist,front_desk}');
begin
  return jsonb_build_object('name', m.name, 'role', m.role);
end $$;

create function public.admin_day(p_day date default null) returns jsonb
language plpgsql stable security definer set search_path = '' as $$
declare
  m public.team_members := private.need_role('{owner,stylist,front_desk}');
  z text := private.tz();
  d date := coalesce(p_day, (now() at time zone z)::date);
  span tstzrange := tstzrange(d::timestamp at time zone z, (d + 1)::timestamp at time zone z);
begin
  return jsonb_build_object(
    'day', d,
    'bookings', coalesce((
      select jsonb_agg(jsonb_build_object(
        'id', b.id, 'reference', b.reference, 'status', b.status, 'startsAt', b.starts_at, 'endsAt', b.ends_at,
        'service', b.service_name, 'addOns', b.add_ons, 'client', b.contact_name, 'phone', c.phone,
        'visits', (select count(*) from public.bookings v where v.client_id = c.id and v.status = 'completed'),
        'note', b.client_note, 'look', l.name, 'lookImage', l.image,
        'priceKobo', b.price_kobo, 'paidKobo', b.paid_kobo, 'dueKobo', greatest(b.price_kobo - b.paid_kobo, 0),
        'source', b.source, 'isDemo', b.is_demo,
        'with', (select string_agg(distinct r.name, ', ') from public.resource_claims k join public.resources r on r.id = k.resource_id
                 where k.booking_id = b.id and r.kind = 'stylist')
      ) order by b.starts_at)
      from public.bookings b
      join public.clients c on c.id = b.client_id
      left join public.looks l on l.slug = b.look_slug
      where b.starts_at <@ span and b.status in ('held', 'confirmed', 'arrived', 'completed', 'no_show')
    ), '[]'),
    'blocks', coalesce((
      select jsonb_agg(jsonb_build_object('id', k.id, 'who', r.name, 'reason', k.reason, 'from', lower(k.period), 'to', upper(k.period)) order by lower(k.period))
      from public.resource_claims k join public.resources r on r.id = k.resource_id
      where k.booking_id is null and k.period && span
    ), '[]'),
    -- Money is for the owner only.
    'depositsKobo', case when m.role = 'owner' then (
      select coalesce(sum(p.amount_kobo), 0) from public.payments p where p.status = 'paid' and p.paid_at <@ span) end,
    'refunds', case when m.role = 'owner' then coalesce((
      select jsonb_agg(jsonb_build_object('id', t.id, 'amountKobo', t.amount_kobo, 'reason', t.reason, 'reference', b.reference, 'client', b.contact_name) order by t.created_at)
      from public.refund_tasks t join public.bookings b on b.id = t.booking_id where t.status = 'open'), '[]') end,
    'toMessage', coalesce((
      select jsonb_agg(jsonb_build_object('id', o.id, 'kind', o.kind, 'client', b.contact_name, 'phone', c.phone, 'payload', o.payload) order by o.send_after)
      from public.outbox o join public.clients c on c.id = o.client_id join public.bookings b on b.id = o.booking_id
      where o.status = 'queued' and o.channel = 'whatsapp_tap' and o.send_after <= now()), '[]')
  );
end $$;

create function public.admin_set_status(p_booking uuid, p_status text) returns void
language plpgsql security definer set search_path = '' as $$
declare b public.bookings;
begin
  perform private.need_role('{owner,stylist,front_desk}');
  select * into b from public.bookings where id = p_booking for update;
  if not found then raise exception 'not_found'; end if;
  if not (
    (b.status = 'confirmed' and p_status in ('arrived', 'no_show', 'cancelled'))
    or (b.status = 'arrived' and p_status in ('completed', 'confirmed'))
    or (b.status = 'no_show' and p_status = 'arrived')
  ) then raise exception 'bad_step'; end if;
  update public.bookings set status = p_status, updated_at = now() where id = b.id;
  if p_status in ('cancelled', 'no_show') then perform private.cancel_messages(b.id); end if;
  if p_status = 'cancelled' then
    delete from public.resource_claims where booking_id = b.id;
    perform private.owe_refund(b, 'Cancelled by the salon');
  end if;
  perform private.audit('booking.' || p_status, b.reference, jsonb_build_object('from', b.status));
end $$;

create function public.admin_walk_in(p_service text, p_name text, p_phone text) returns jsonb
language plpgsql security definer set search_path = '' as $$
declare
  svc public.services;
  b public.bookings;
  v_phone text := private.normal_phone(p_phone);
  person text := nullif(btrim(p_name), '');
  v_start timestamptz := date_trunc('minute', now());
  v_client uuid;
begin
  perform private.need_role('{owner,stylist,front_desk}');
  if v_phone is null then return jsonb_build_object('error', 'bad_phone'); end if;
  if person is null or char_length(person) > 80 then return jsonb_build_object('error', 'bad_name'); end if;
  select * into svc from public.services where slug = p_service and is_active;
  if not found then return jsonb_build_object('error', 'bad_choice'); end if;
  if not private.is_offered(v_start, svc.duration_min, true) then return jsonb_build_object('error', 'closed'); end if;
  perform pg_advisory_xact_lock(hashtextextended('hold:' || (v_start at time zone private.tz())::date, 0));
  perform private.release_expired_holds();
  insert into public.clients (phone, name) values (v_phone, person) on conflict (phone) do nothing;
  select c.id into v_client from public.clients c where c.phone = v_phone;
  insert into public.bookings (reference, client_id, service_id, starts_at, ends_at, status, service_name, contact_name,
      price_kobo, deposit_kobo, source, manage_token_hash, is_demo)
    values (private.new_reference(), v_client, svc.id, v_start, v_start + make_interval(mins => svc.duration_min), 'arrived',
      svc.name, person, svc.price_kobo, 0, 'walk_in', extensions.gen_random_bytes(32), svc.is_demo)
    returning * into b;
  if not private.claim(b.id, svc.id, svc.category, 0, v_start) then
    delete from public.bookings where id = b.id;
    return jsonb_build_object('error', 'nobody_free');
  end if;
  perform private.audit('booking.walk_in', b.reference);
  return jsonb_build_object('reference', b.reference);
end $$;

create function public.admin_people() returns jsonb
language plpgsql stable security definer set search_path = '' as $$
begin
  perform private.need_role('{owner,stylist,front_desk}');
  return (select coalesce(jsonb_agg(jsonb_build_object('id', id, 'name', name) order by name), '[]')
    from public.resources where kind = 'stylist' and is_active);
end $$;

create function public.admin_block(p_stylist uuid, p_from timestamptz, p_to timestamptz, p_reason text) returns jsonb
language plpgsql security definer set search_path = '' as $$
begin
  perform private.need_role('{owner,front_desk}');
  if p_to <= p_from or p_to - p_from > interval '31 days' or p_to < now()
    or not exists (select 1 from public.resources where id = p_stylist and kind = 'stylist') then
    return jsonb_build_object('error', 'bad_time');
  end if;
  perform private.release_expired_holds();
  begin
    insert into public.resource_claims (resource_id, period, reason)
      values (p_stylist, tstzrange(p_from, p_to), coalesce(nullif(left(btrim(p_reason), 100), ''), 'Blocked'));
  exception when exclusion_violation then
    return jsonb_build_object('error', 'has_booking');
  end;
  perform private.audit('time.blocked', p_stylist::text, jsonb_build_object('from', p_from, 'to', p_to));
  return '{"ok": true}';
end $$;

create function public.admin_unblock(p_id bigint) returns void
language plpgsql security definer set search_path = '' as $$
begin
  perform private.need_role('{owner,front_desk}');
  delete from public.resource_claims where id = p_id and booking_id is null;
  perform private.audit('time.unblocked', p_id::text);
end $$;

create function public.admin_services() returns jsonb
language plpgsql stable security definer set search_path = '' as $$
begin
  perform private.need_role('{owner}');
  return (select jsonb_agg(jsonb_build_object('slug', s.slug, 'name', s.name, 'category', c.name, 'priceKobo', s.price_kobo,
      'depositKobo', s.deposit_kobo, 'minutes', s.duration_min, 'isActive', s.is_active, 'isDemo', s.is_demo) order by c.sort, s.sort)
    from public.services s join public.service_categories c on c.slug = s.category);
end $$;

create function public.admin_edit_service(p_slug text, p_price_kobo bigint, p_deposit_kobo bigint, p_minutes int, p_active boolean) returns jsonb
language plpgsql security definer set search_path = '' as $$
declare old public.services;
begin
  perform private.need_role('{owner}');
  select * into old from public.services where slug = p_slug for update;
  if not found then return jsonb_build_object('error', 'not_found'); end if;
  begin
    -- A price the owner typed is a real price, so the demo mark comes off.
    update public.services set price_kobo = p_price_kobo, deposit_kobo = p_deposit_kobo, duration_min = p_minutes,
      is_active = p_active, is_demo = false, updated_at = now() where slug = p_slug;
  exception when check_violation then
    return jsonb_build_object('error', 'bad_figures');
  end;
  perform private.audit('service.edited', p_slug, jsonb_build_object('priceWas', old.price_kobo, 'priceNow', p_price_kobo,
    'depositWas', old.deposit_kobo, 'depositNow', p_deposit_kobo, 'minutesWas', old.duration_min, 'minutesNow', p_minutes));
  return '{"ok": true}';
end $$;

create function public.admin_close_task(p_kind text, p_id uuid) returns void
language plpgsql security definer set search_path = '' as $$
begin
  if p_kind = 'refund' then
    perform private.need_role('{owner}');
    update public.refund_tasks set status = 'done' where id = p_id and status = 'open';
  elsif p_kind = 'message' then
    perform private.need_role('{owner,front_desk}');
    update public.outbox set status = 'sent', sent_via = 'whatsapp_tap', sent_at = now()
      where id = p_id and status = 'queued' and channel = 'whatsapp_tap';
  else raise exception 'bad_choice'; end if;
  perform private.audit(p_kind || '.done', p_id::text);
end $$;

grant execute on function public.admin_me, public.admin_day, public.admin_set_status, public.admin_walk_in, public.admin_people,
  public.admin_block, public.admin_unblock, public.admin_services, public.admin_edit_service, public.admin_close_task to authenticated;

-- The production release check: any demo record that the public could meet.
create function public.demo_records() returns table (what text, how_many bigint)
language sql stable security definer set search_path = '' as $$
  select * from (
    select 'services', count(*) from public.services where is_demo and is_active
    union all select 'add_ons', count(*) from public.add_ons where is_demo and is_active
    union all select 'opening_hours', count(*) from public.opening_hours where is_demo
    union all select 'salon_settings', count(*) from public.salon_settings where is_demo
    union all select 'resources', count(*) from public.resources where is_demo and is_active
    union all select 'bookings', count(*) from public.bookings where is_demo
  ) t (what, how_many) where how_many > 0
$$;
grant execute on function public.demo_records to service_role;
