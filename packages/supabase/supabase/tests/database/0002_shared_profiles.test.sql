begin;

select plan(9);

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
  ),
  'profile read policy is installed'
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

select * from finish();

rollback;
