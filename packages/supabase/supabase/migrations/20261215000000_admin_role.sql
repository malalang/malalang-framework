-- The platform's administrator role is assigned only by trusted server-side
-- tooling through Supabase Auth app_metadata. User-editable user_metadata is
-- deliberately not consulted by this function.
create or replace function public.is_admin()
returns boolean
language sql
stable
security invoker
set search_path = ''
as $$
  select coalesce(auth.jwt() -> 'app_metadata' ->> 'role' = 'admin', false);
$$;

comment on function public.is_admin() is
  'Returns true only when the verified JWT contains the server-managed app_metadata.role = admin claim.';

revoke all on function public.is_admin() from public;
grant execute on function public.is_admin() to anon, authenticated;
