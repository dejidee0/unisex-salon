-- The email worker needs the address the client gave for that booking, and a nudge every minute.
create extension if not exists pg_net with schema extensions;

drop function public.take_outbox(int);
create function public.take_outbox(p_limit int default 20)
returns table (id uuid, dedupe_key text, kind text, booking_id uuid, payload jsonb, to_email text)
language sql security definer set search_path = '' as $$
  with due as (
    select o.id from public.outbox o where o.status = 'queued' and o.channel = 'email' and o.send_after <= now()
    order by o.send_after limit least(p_limit, 50) for update skip locked
  ), taken as (
    update public.outbox o set status = 'sending', attempts = o.attempts + 1, send_after = now()
    from due where o.id = due.id returning o.*
  )
  select t.id, t.dedupe_key, t.kind, t.booking_id, t.payload, b.contact_email
  from taken t join public.bookings b on b.id = t.booking_id where b.contact_email is not null
$$;
revoke execute on function public.take_outbox from public, anon, authenticated;
grant execute on function public.take_outbox to service_role;

-- The address and secret live in Vault, set once per project. With neither, the job does nothing.
create function private.nudge_outbox() returns void
language plpgsql set search_path = '' as $$
declare u text; s text;
begin
  if not exists (select 1 from public.outbox where status = 'queued' and channel = 'email' and send_after <= now()) then return; end if;
  select decrypted_secret into u from vault.decrypted_secrets where name = 'functions_url';
  select decrypted_secret into s from vault.decrypted_secrets where name = 'job_secret';
  if u is null or s is null then return; end if;
  perform net.http_post(url := u || '/send-outbox', body := '{}'::jsonb,
    headers := jsonb_build_object('content-type', 'application/json', 'x-job-secret', s), timeout_milliseconds := 20000);
end $$;
revoke execute on function private.nudge_outbox from public;
select cron.schedule('send-outbox', '* * * * *', 'select private.nudge_outbox()');
