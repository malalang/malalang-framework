# @malalang/supabase

Centralized Supabase access for the Malalang workspace.

## Public package entry points

- `@malalang/supabase/client` — browser client, only for interactions that genuinely require browser-authenticated reads.
- `@malalang/supabase/server` — cookie-backed server client for Server Components, Server Actions, and route handlers.
- `@malalang/supabase/session` — Next.js 16 proxy helper. It refreshes the `sb-*` session cookies and returns both the Supabase client and response.
- `@malalang/supabase/auth` — server-only `requireAuthenticatedUser()` and `requireAdminUser()` guards.
- `@malalang/supabase/supabaseType` — the single generated database type definition.

## Data access rules

- Reusable reads belong in `src/Queries/*`. They remain read-only and rely on PostgreSQL Row Level Security; do not call `requireAdminUser()` from a query.
- Reusable writes belong in `src/Mutations/*`.
- Every privileged/admin mutation must call `requireAdminUser()` before writing.
- User-owned self-service writes must call `requireAuthenticatedUser()`, derive the affected identity from the verified Auth user, and rely on RLS as a second boundary. Never accept a client-supplied user ID for a self-service write.
- Server Actions validate with Zod contracts and return `ActionResult<T>`.
- Route revalidation stays in the calling application, not in this package.
- Storage uploads are writes and must be handled server-side after authorization and byte validation.

## Administrator role

The server guard checks the server-managed Supabase `app_metadata.role === "admin"` claim. It never trusts user-editable `user_metadata`. Migration `supabase/migrations/20261215000000_admin_role.sql` defines the matching `public.is_admin()` predicate for RLS policies.

Provision the first administrator through a trusted Supabase administrative process; never allow a browser client to set its own `app_metadata`.

## Shared profiles

Migration `supabase/migrations/20261215000001_shared_profiles.sql` establishes the shared `public.profiles` identity table.

- Auth users receive a profile automatically; existing users are backfilled.
- Users can read their own profile and update only their own `display_name`.
- Administrators can read all profiles through RLS.
- Clients cannot create/delete profiles or alter identity keys, timestamps, or administrator roles.
- Role assignments remain exclusively in trusted Auth `app_metadata`.

The matching input contract is exported from `@malalang/contracts/profile`.

## Local database, tests and generated types

Run from the repository root:

```bash
pnpm db:start
pnpm db:reset
pnpm db:test
pnpm gen:types
```

Versioned schema changes belong in `packages/supabase/supabase/migrations/`. Supabase CLI applies these migration files during `db reset` and `db push`. Database tests live in `supabase/tests/database/` and are executed by `supabase test db`; they check profile schema, grants, RLS activation, read policy and the Auth-user creation trigger.

Generated types belong only in `src/supabaseType.ts`. The generator writes to a temporary file and replaces the existing type file only after the CLI succeeds with non-empty output. Run it after the local database has started and all migrations have been applied.
