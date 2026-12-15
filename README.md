# Malalang

**Malalang is a TypeScript-first full-stack application platform built on Next.js.**

It provides a consistent monorepo foundation for building and operating business applications. Next.js is the application framework; Malalang owns the shared architecture, contracts, data-access conventions, security boundaries, and developer tooling.

## Workspace

- `apps/client` — customer-facing application.
- `apps/admin` — independently deployable administration application. Its dashboard is the root route (`/`), not nested under an `/admin` URL.
- `packages/contracts` — shared Zod schemas, inferred types, action results, and environment validation.
- `packages/supabase` — centralized Supabase clients, session handling, auth guards, database queries, mutations, migrations, and generated database types.
- `packages/config/typescript` — shared strict TypeScript configurations.

The original custom-runtime packages are retained in the repository as historical/experimental work, but are intentionally excluded from the active pnpm workspace while the platform migration proceeds.

## Technology

- Next.js App Router and React Server Components.
- TypeScript, pnpm workspaces, and Turborepo.
- Supabase SSR for cookie-backed authentication and database access.
- Zod for runtime validation and shared contracts.
- Biome for formatting and linting.

## Development

Requirements: Node.js 22+ and pnpm 10.

```bash
pnpm install
pnpm dev
```

The client runs at `http://localhost:3000`; the admin app runs at `http://localhost:3001`.

Run one application independently:

```bash
pnpm dev:client
pnpm dev:admin
```

Run checks:

```bash
pnpm lint
pnpm typecheck
pnpm build
pnpm test
```

## Supabase setup

Copy the relevant `.env.example` file to `.env.local` in each app and provide the Supabase project URL and publishable key.

The administrator sign-in page uses Supabase email/password authentication. Administrator access requires a trusted server-managed `app_metadata.role` claim set to `admin`; client-editable `user_metadata` is never used for authorization.

The database package owns versioned SQL migrations in `packages/supabase/supabase/migrations/` and generated types in `packages/supabase/src/supabaseType.ts`. Database tests live in `packages/supabase/supabase/tests/database/`.

```bash
pnpm db:start
pnpm db:reset
pnpm db:test
pnpm gen:types
```

Do not add privileged tables until the role-assignment process and corresponding RLS policies have been reviewed and committed.

## Deployment

Deploy `apps/client` and `apps/admin` as separate Vercel projects, each with its respective root directory and environment variables.

## Architecture standards

The implementation follows the private `malalang/architecture` standards repository. See [Platform Architecture](docs/PLATFORM-ARCHITECTURE.md), [ADR 0003](docs/decisions/0003-nextjs-platform-direction.md), and [Supabase package guide](packages/supabase/README.md).

## Migration status

The Next.js workspace, client/admin shells, shared contracts, Supabase SSR clients, proxy session refresh, administrator sign-in foundation, admin-role predicate, and initial shared-profile RLS policies are in place on the migration branch. Versioned migrations and database security tests have been added but still require execution against local Supabase. Product-domain schema, generated database types, committed lockfile, and verified CI/build remain outstanding. Existing custom runtime code is not the active application framework.
