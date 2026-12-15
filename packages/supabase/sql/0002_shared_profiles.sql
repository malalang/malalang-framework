-- Shared identity profile. Authorization roles remain exclusively in
-- Supabase Auth app_metadata and are never stored in this client-editable table.
create table public.profiles (
  id uuid primary key references auth.users (id) on delete cascade,
  display_name text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint profiles_display_name_length check (
    display_name is null
    or (
      char_length(display_name) between 1 and 80
      and display_name = btrim(display_name)
    )
  )
);

comment on table public.profiles is
  'Shared user-facing profile data. Privileged roles are managed in Supabase Auth app_metadata, not here.';
comment on column public.profiles.display_name is
  'Optional public-facing name; user-editable and limited to 80 trimmed characters.';

alter table public.profiles enable row level security;

create policy "Users can read their own profile and admins can read all profiles"
on public.profiles
for select
to authenticated
using (
  (select auth.uid()) = id
  or (select public.is_admin())
);

create policy "Users can update their own profile"
on public.profiles
for update
to authenticated
using ((select auth.uid()) = id)
with check ((select auth.uid()) = id);

-- No client-side profile creation or deletion. Users may update only the
-- display_name column; IDs and timestamps are controlled by the database.
revoke all on table public.profiles from public, anon, authenticated;
grant select on table public.profiles to authenticated;
grant update (display_name) on table public.profiles to authenticated;

create or replace function public.set_profile_updated_at()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

revoke all on function public.set_profile_updated_at() from public, anon, authenticated;

create trigger profiles_set_updated_at
before update on public.profiles
for each row
execute function public.set_profile_updated_at();

create or replace function public.handle_new_auth_user()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  candidate_display_name text;
begin
  candidate_display_name := nullif(
    btrim(new.raw_user_meta_data ->> 'display_name'),
    ''
  );

  insert into public.profiles (id, display_name)
  values (
    new.id,
    case
      when candidate_display_name is null then null
      else left(candidate_display_name, 80)
    end
  )
  on conflict (id) do nothing;

  return new;
end;
$$;

comment on function public.handle_new_auth_user() is
  'Creates a basic profile for each new Auth user. Only non-privileged display-name metadata is copied.';

revoke all on function public.handle_new_auth_user() from public, anon, authenticated;

create trigger on_auth_user_created
after insert on auth.users
for each row
execute function public.handle_new_auth_user();

-- Backfill users that existed before this migration was applied.
insert into public.profiles (id, display_name)
select
  users.id,
  case
    when nullif(btrim(users.raw_user_meta_data ->> 'display_name'), '') is null
      then null
    else left(btrim(users.raw_user_meta_data ->> 'display_name'), 80)
  end
from auth.users as users
on conflict (id) do nothing;
