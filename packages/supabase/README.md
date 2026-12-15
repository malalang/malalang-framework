# @malalang/supabase

Centralized Supabase access for the Malalang workspace.

## Public package entry points

- `@malalang/supabase/client` — browser client, only for interactions that genuinely require browser-authenticated reads.
- `@malalang/supabase/server` — cookie-backed server client for Server Components, Server Actions, and route handlers.
- `@malalang/supabase/session` — Next.js 16 proxy helper. It refreshes the `sb-*` session cookies and returns both the Supabase client and response.
- `@malalang/supabase/auth` — server-only authorization guards.
- `@malalang/supabase/supabaseType` — the single generated database type definition.

## Data access rules

- Reusable reads belong in `src/Queries/*`. They remain read-only and rely on PostgreSQL Row Level Security; do not call `requireAdminUser()` from a query.
- Reusable writes belong in `src/Mutations/*`. Every administrator write must call `requireAdminUser()` before writing. Public submissions are permitted only with an explicit explanation.
- Server Actions validate with Zod contracts and return `ActionResult<T>`.
- Route revalidation stays in the calling application, not in this package.
- Storage uploads are writes and must be handled server-side after authorization and byte validation.

## Administrator role

The administrator guard checks the server-managed Supabase `app_metadata.role === "admin"` claim. It never trusts user-editable `user_metadata`. The SQL migration `sql/0001_admin_role.sql` defines the matching `public.is_admin()` predicate for RLS policies.

Provision the first administrator through a trusted Supabase administrative process; never allow a browser client to set its own `app_metadata`.

## Shared profiles

Migration `sql/0002_shared_profiles.sql` establishes the shared `public.profiles` identity table.

- Auth users receive a profile automatically; existing users are backfilled.
- Users can read their own profile and update only their own `display_name`.
- Administrators can read all profiles through RLS.
- Clients cannot create/delete profiles or alter identity keys, timestamps, or administrator roles.
- Role assignments remain exclusively in trusted Auth `app_metadata`.

The matching input contract is exported from `@malalang/contracts/profile`.

## Local database

Run from the repository root:

```bash
pnpm db:start
pnpm db:reset
pnpm gen:types
```

Committed schema belongs in `packages/supabase/sql/`. Generated types belong only in `src/supabaseType.ts`. Type generation must be run after the local database is started and the migrations have been applied.
