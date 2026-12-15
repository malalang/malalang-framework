begin;

select plan(11);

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

select * from finish();

rollback;
