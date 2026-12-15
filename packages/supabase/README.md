# @malalang/supabase

Reusable Supabase integration for the Malalang platform and applications generated with Malalang. This package contains client factories and security conventions; it does not make independently generated products share a Supabase project.

## Supabase project ownership

There are two distinct ownership scopes:

1. **Malalang platform project:** the Supabase project configured for this repository's own platform applications and platform-owned data. The migrations and generated types currently in this repository describe this platform project.
2. **Generated product projects:** every product created with Malalang must configure its own Supabase project, credentials, migrations, database types, Auth settings, Storage buckets and RLS policies. Product projects must not inherit or connect to the Malalang platform project's database by default.

The framework package is reusable code. Environment values are supplied by the application process that imports it. Never hardcode a Supabase URL or key into this package, and never copy platform credentials into a generated product.

## Environment contract

Each independently deployed application that uses Supabase configures its own values:

```env
NEXT_PUBLIC_SUPABASE_URL=
NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY=
SUPABASE_SECRET_KEY=
```

- The URL and publishable key are public configuration and may be used by browser-safe clients.
- `SUPABASE_SECRET_KEY` is server-only. It must never use a `NEXT_PUBLIC_` prefix, enter browser bundles, or be returned to clients.
- The regular browser and cookie-backed server clients use the publishable key and the current user's session.
- The elevated admin client is exposed separately from `@malalang/supabase/admin`; use it only for trusted server operations that genuinely require elevated privileges. It bypasses normal RLS protections and must never be used for ordinary user-scoped reads or writes.
- A product may omit the secret key when it does not need elevated server operations. The admin-client factory fails closed if the key is absent.

## Public package entry points

- `@malalang/supabase/client` — browser client, only for interactions that genuinely require browser-authenticated reads.
- `@malalang/supabase/server` — cookie-backed server client for Server Components, Server Actions, and route handlers.
- `@malalang/supabase/session` — Next.js proxy helper. It refreshes the `sb-*` session cookies and returns both the Supabase client and response.
- `@malalang/supabase/auth` — server-only `requireAuthenticatedUser()` and `requireAdminUser()` guards.
- `@malalang/supabase/admin` — server-only elevated client factory; never use in browser code.
- `@malalang/supabase/supabaseType` — the single generated database type definition for the database schema owned by the consuming application/repository.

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

## Platform shared profiles

The platform migration `supabase/migrations/20261215000001_shared_profiles.sql` establishes the platform's `public.profiles` identity table. It is not automatically installed into a generated product database.

- Auth users receive a profile automatically; existing users are backfilled.
- Users can read their own profile and update only their own `display_name`.
- Administrators can read all profiles through RLS.
- Clients cannot create/delete profiles or alter identity keys, timestamps, or administrator roles.
- Role assignments remain exclusively in trusted Auth `app_metadata`.

The matching input contract is exported from `@malalang/contracts/profile`.

## Local platform database, tests and generated types

Run from the repository root to manage the Malalang platform project's local database:

```bash
pnpm db:start
pnpm db:reset
pnpm db:test
pnpm gen:types
```

Versioned platform schema changes belong in `packages/supabase/supabase/migrations/`. Generated platform types belong only in `src/supabaseType.ts`. Each generated product must have its own migration directory and type-generation target; do not reuse this platform migration history or generated schema types for a product.
