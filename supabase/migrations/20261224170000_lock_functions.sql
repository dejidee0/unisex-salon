-- Postgres lets everyone run a new function unless told otherwise, and a per-schema default cannot take that back.
-- So: close everything, then open a short list by name. tests/booking.mjs fails if this list ever grows by accident.
alter default privileges revoke execute on functions from public;
revoke execute on all functions in schema public from public, anon, authenticated;
revoke execute on all functions in schema private from public, anon, authenticated;

grant execute on function public.get_availability to anon, authenticated;
grant execute on function public.admin_me, public.admin_day, public.admin_set_status, public.admin_walk_in, public.admin_people,
  public.admin_block, public.admin_unblock, public.admin_services, public.admin_edit_service, public.admin_close_task to authenticated;

create function public.exposed_functions() returns table (role_name text, function_name text)
language sql stable security definer set search_path = '' as $$
  select r.rolname::text, p.proname::text
  from pg_proc p join pg_namespace n on n.oid = p.pronamespace
  cross join (select rolname, oid from pg_roles where rolname in ('anon', 'authenticated')) r
  where n.nspname in ('public', 'private') and has_function_privilege(r.oid, p.oid, 'execute')
$$;
revoke execute on function public.exposed_functions from public, anon, authenticated;
grant execute on function public.exposed_functions to service_role;
