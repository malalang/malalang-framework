# Malalang

**Malalang is a TypeScript-first full-stack application platform built on Next.js.**

It provides a consistent monorepo foundation for building and operating business applications. Next.js is the application framework; Malalang owns the shared architecture, contracts, data-access conventions, security boundaries, and developer tooling.

## Workspace

- `apps/client` — customer-facing application.
- `apps/admin` — independently deployable administration application. Its dashboard is the root route (`/`), not nested under an `/admin` URL.
- `packages/contracts` — shared Zod schemas, inferred types, action results, and environment validation.
- `packages/supabase` — centralized Supabase clients, session handling, auth guards, database queries, mutations, SQL, and generated database types.
- `packages/config/typescript` — shared strict TypeScript configurations.
- `packages/*` — shared platform packages introduced only when they have a clear responsibility.

The repository still contains the original custom-runtime packages. They are retained as historical/experimental work during migration and are not the production application framework.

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

Run checks:

```bash
pnpm lint
pnpm typecheck
pnpm build
pnpm test
```

Run one application independently:

```bash
pnpm --filter @malalang/client dev
pnpm --filter @malalang/admin dev
```

## Supabase setup

Copy the relevant `.env.example` file to `.env.local` in each app and provide the Supabase project URL and publishable key.

The administrator sign-in page uses Supabase email/password authentication. Administrator access requires a trusted server-managed `app_metadata.role` claim set to `admin`; client-editable `user_metadata` is never used for authorization.

The database package owns the SQL schema in `packages/supabase/sql/` and generated types in `packages/supabase/src/supabaseType.ts`. Once migrations are defined:

```bash
pnpm db:start
pnpm db:reset
pnpm gen:types
```

Do not add privileged tables until the role-assignment process and corresponding RLS policies have been reviewed and committed.

## Deployment

Deploy `apps/client` and `apps/admin` as separate Vercel projects, each with its respective root directory and environment variables.

## Architecture standards

The implementation follows the private `malalang/architecture` standards repository. See [Platform Architecture](docs/PLATFORM-ARCHITECTURE.md), [ADR 0003](docs/decisions/0003-nextjs-platform-direction.md), and [Supabase package guide](packages/supabase/README.md).

## Migration status

The Next.js workspace, initial client/admin shells, shared contracts, Supabase SSR clients, proxy session refresh, and administrator sign-in foundation are being established incrementally. The production database schema, RLS policies, administrator provisioning, lockfile, and verified CI/build remain outstanding. Existing custom runtime code is not being merged into the new application architecture.
