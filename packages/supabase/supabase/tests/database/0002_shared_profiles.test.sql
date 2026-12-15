begin;

select plan(16);

select has_table('public', 'profiles', 'shared profiles table exists');
select has_column('public', 'profiles', 'display_name', 'profiles expose display_name');
select ok(
  (select relrowsecurity from pg_class where oid = 'public.profiles'::regclass),
  'row-level security is enabled'
);
select ok(
  has_table_privilege('authenticated', 'public.profiles', 'SELECT'),
  'authenticated role can select through RLS'
);
select ok(
  has_column_privilege('authenticated', 'public.profiles', 'display_name', 'UPDATE'),
  'authenticated role can update display_name'
);
select ok(
  not has_column_privilege('authenticated', 'public.profiles', 'updated_at', 'UPDATE'),
  'authenticated role cannot update managed timestamps'
);
select ok(
  not has_table_privilege('authenticated', 'public.profiles', 'INSERT'),
  'authenticated role cannot insert profiles directly'
);
select ok(
  not has_table_privilege('authenticated', 'public.profiles', 'DELETE'),
  'authenticated role cannot delete profiles'
);
select ok(
  exists (
    select 1
    from pg_policies
    where schemaname = 'public'
      and tablename = 'profiles'
      and policyname = 'Users can read their own profile and admins can read all profiles'
      and cmd = 'SELECT'
      and qual like '%auth.uid()%'
      and qual like '%is_admin()%'
  ),
  'read policy restricts users to themselves and permits trusted admins'
);
select ok(
  exists (
    select 1
    from pg_policies
    where schemaname = 'public'
      and tablename = 'profiles'
      and policyname = 'Users can update their own profile'
      and cmd = 'UPDATE'
      and qual like '%auth.uid()%'
      and with_check like '%auth.uid()%'
  ),
  'update policy checks ownership before and after the write'
);
select ok(
  exists (
    select 1
    from pg_trigger
    where tgrelid = 'auth.users'::regclass
      and tgname = 'on_auth_user_created'
      and not tgisinternal
  ),
  'new Auth users receive a profile via trigger'
);
select ok(
  exists (
    select 1
    from pg_trigger
    where tgrelid = 'public.profiles'::regclass
      and tgname = 'profiles_set_updated_at'
      and not tgisinternal
  ),
  'profile updates refresh updated_at in the database'
);

-- Create two real Auth rows so the trigger provisions their profiles.
insert into auth.users (
  id,
  aud,
  role,
  email,
  encrypted_password,
  email_confirmed_at,
  raw_app_meta_data,
  raw_user_meta_data,
  created_at,
  updated_at
)
values
  (
    '11111111-1111-4111-8111-111111111111',
    'authenticated',
    'authenticated',
    'profile-owner@example.test',
    '',
    now(),
    '{}'::jsonb,
    '{"display_name":"Profile Owner"}'::jsonb,
    now(),
    now()
  ),
  (
    '22222222-2222-4222-8222-222222222222',
    'authenticated',
    'authenticated',
    'other-member@example.test',
    '',
    now(),
    '{}'::jsonb,
    '{"display_name":"Other Member"}'::jsonb,
    now(),
    now()
  );

set local role authenticated;
select set_config(
  'request.jwt.claims',
  '{"sub":"11111111-1111-4111-8111-111111111111","role":"authenticated","app_metadata":{}}',
  true
);

select is(
  (select count(*)::integer from public.profiles),
  1,
  'a member can read only their own profile'
);

update public.profiles
set display_name = 'Updated Owner'
where id = '11111111-1111-4111-8111-111111111111';

select is(
  (select display_name from public.profiles where id = '11111111-1111-4111-8111-111111111111'),
  'Updated Owner',
  'a member can update their own display name'
);

update public.profiles
set display_name = 'Unauthorized Change'
where id = '22222222-2222-4222-8222-222222222222';

reset role;

select is(
  (select display_name from public.profiles where id = '22222222-2222-4222-8222-222222222222'),
  'Other Member',
  'a member cannot update another profile'
);

set local role authenticated;
select set_config(
  'request.jwt.claims',
  '{"sub":"33333333-3333-4333-8333-333333333333","role":"authenticated","app_metadata":{"role":"admin"}}',
  true
);

select is(
  (select count(*)::integer from public.profiles),
  2,
  'a trusted admin can read all profiles'
);

reset role;

select * from finish();

rollback;
