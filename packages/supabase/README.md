# @malalang/supabase

Reusable Supabase integration for the Malalang platform and applications generated with Malalang. This package supplies client factories and security conventions. Each application connects to exactly one Supabase project for its business database, Supabase Auth and Storage.

## Project ownership

1. The Malalang platform applications use the platform's own Supabase project.
2. Each generated product uses its own Supabase project by default.
3. Within one application, business data and authentication use the same Supabase project. Do not provision a separate Supabase project just for Auth.
4. The package is reusable integration code, not a shared hosted database. It reads configuration from the consuming app's environment and never hardcodes hosted credentials.
5. Application SQL migrations, generated types, RLS policies, Auth provider settings and Storage buckets are owned by that application.

See [ADR 0004](../../docs/decisions/0004-supabase-project-ownership.md) and [ADR 0005](../../docs/decisions/0005-sql-first-database-and-auth.md).

## Environment contract

Each app configures its own project's values:

```env
NEXT_PUBLIC_SUPABASE_URL=
NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY=
SUPABASE_SECRET_KEY=
```

- URL and publishable key are public configuration.
- `SUPABASE_SECRET_KEY` is server-only, must never use a `NEXT_PUBLIC_` prefix, and is optional unless trusted elevated operations are needed.
- Normal business queries and mutations use the cookie-backed, user-scoped client and RLS.
- The elevated client bypasses RLS and is reserved for explicit trusted server-side operations. Never use it for ordinary user-scoped business logic.

## Built-in authentication

Malalang authentication is built on the same Supabase project as the application's business database. The framework provides reusable client/session primitives and will provide default sign-in, sign-up, sign-out, email confirmation, password reset/update, route protection and authorization helpers.

The default auth UI and flows are customizable: applications can replace pages/components and customize branding, form validation, copy, redirects and provider configuration while reusing secure session and server-side authorization primitives. Authentication confirms identity; authorization is enforced server-side and by RLS. Never trust client-editable `user_metadata` for privileged roles.

## Public package entry points

- `@malalang/supabase/client` — browser client for interactions that genuinely require browser-authenticated access.
- `@malalang/supabase/server` — cookie-backed server client for Server Components, Server Actions and route handlers.
- `@malalang/supabase/session` — Next.js proxy helper that refreshes session cookies.
- `@malalang/supabase/auth` — server-only authenticated-user and admin guards.
- `@malalang/supabase/admin` — server-only elevated client factory.
- `@malalang/supabase/supabaseType` — generated database types for the schema owned by this repository.

## SQL-first database workflow

SQL migrations are the source of truth. Developers can add and customize tables, columns, constraints, relationships, indexes, views, functions, triggers, grants and RLS policies in versioned SQL files.

The planned Malalang CLI workflow is:

```bash
pnpm malalang db create customers
pnpm malalang db reset
pnpm malalang db types
pnpm malalang db generate customers
pnpm malalang db test
```

The create command will scaffold an editable SQL migration and editable Query/Mutation starter modules. Schema-dependent typing/generation runs after applying the migration locally and generating database types. The CLI must never overwrite developer-authored files. New tables enable RLS and receive no permissive policies by default.

Queries are read-only. Mutations perform writes. Both use generated database types and the authenticated application's scoped client by default. RLS is the database security boundary.

## GitLab to Supabase

The intended GitLab merge-request pipeline validates SQL and code against an isolated local Supabase stack, applies migrations to a clean database, runs pgTAP tests and checks generated types. It must not receive production secrets.

A separate protected production-branch job uses protected GitLab CI variables to deploy committed migrations to that application's Supabase project using Supabase CLI. Production migrations never run for arbitrary branches or untrusted merge requests.

## Current platform database

The SQL under `supabase/migrations/` and `src/supabaseType.ts` belongs to the Malalang platform project only. Generated products own separate migration histories and generated types. The current database type file remains a placeholder until migrations are applied and type generation is run.

From the repository root:

```bash
pnpm db:start
pnpm db:reset
pnpm db:test
pnpm gen:types
```

These commands require Docker and a working local Supabase CLI environment. The future CLI will provide the equivalent workflow inside each generated product.
