# @malalang/supabase

Centralized Supabase access for the Malalang workspace.

## Public package entry points

- `@malalang/supabase/client` — browser client, only for interactions that genuinely require browser-authenticated reads.
- `@malalang/supabase/server` — cookie-backed server client for Server Components, Server Actions, and route handlers.
- `@malalang/supabase/session` — Next.js 16 proxy helper. It refreshes the `sb-*` session cookies and returns both the Supabase client and response.
- `@malalang/supabase/auth` — server-only authorization guards.
- `@malalang/supabase/supabaseType` — the single generated database type definition.

## Data access rules

- Reusable reads belong in `src/Queries/*`. They remain read-only and rely on PostgreSQL RLS; do not call `requireAdminUser()` from a query.
- Reusable writes belong in `src/Mutations/*`. Every administrator write must call `requireAdminUser()` before writing. Public submissions are permitted only with an explicit explanation.
- Server Actions validate with Zod contracts and return `ActionResult<T>`.
- Route revalidation stays in the calling application, not in this package.
- Storage uploads are writes and must be handled server-side after authorization and byte validation.

## Administrator role

The initial guard checks the server-managed Supabase `app_metadata.role === "admin"` claim. It never trusts user-editable `user_metadata`. The production role-assignment process and matching PostgreSQL `is_admin()` RLS function must be established in a reviewed SQL migration before privileged tables are introduced.

## Local database

Run from the repository root:

```bash
pnpm db:start
pnpm db:reset
pnpm gen:types
```

Committed schema belongs in `packages/supabase/sql/`. Generated types belong only in `src/supabaseType.ts`. Type generation has not been run yet because the platform database schema has not been defined.
