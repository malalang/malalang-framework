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

## Validation without GitHub Actions

This repository does not depend on GitHub Actions. Run the validation commands locally before pushing or opening/updating a pull request:

```bash
pnpm lint
pnpm typecheck
pnpm test
pnpm build
```

Record the command results with the change or pull request. A Vercel deployment/build is an additional application build check; it does not replace unit tests, database tests, or security review. Do not describe checks as passing unless they have actually been run.

## Supabase setup

Copy the relevant `.env.example` file to `.env.local` in each app. Configure the Supabase project URL and publishable key. The client app also needs `NEXT_PUBLIC_APP_URL` set to its canonical origin (for example `http://localhost:3000` locally and the client production URL in production); Supabase email confirmation redirects to `/auth/callback`. Add that callback URL to the Supabase Auth redirect allowlist.

The administrator sign-in page uses Supabase email/password authentication. Administrator access requires a trusted server-managed `app_metadata.role` claim set to `admin`; client-editable `user_metadata` is never used for authorization.

The database package owns versioned SQL migrations in `packages/supabase/supabase/migrations/` and generated types in `packages/supabase/src/supabaseType.ts`. Database tests live in `packages/supabase/supabase/tests/database/`.

```bash
pnpm db:start
pnpm db:reset
pnpm db:test
pnpm gen:types
```

These database checks require Docker and a working local Supabase environment. Do not add privileged tables until the role-assignment process and corresponding RLS policies have been reviewed and committed.

## Deployment

Deploy `apps/client` and `apps/admin` as separate Vercel projects, each with its respective root directory and environment variables. Vercel Git integration can create preview deployments and production deployments without GitHub Actions.

## Architecture standards

The implementation follows the `malalang/architecture` standards repository. See [Platform Architecture](docs/PLATFORM-ARCHITECTURE.md), [ADR 0003](docs/decisions/0003-nextjs-platform-direction.md), and [Supabase package guide](packages/supabase/README.md).

## Migration status

The migration branch now includes client registration/sign-in, an email-confirmation callback, a protected account page, an admin login flow, a protected admin workspace route group, initial admin UI primitives, and semantic design tokens. Supabase migrations and behavioral RLS tests are committed but still require execution against local Supabase. Typed Queries/Mutations, generated database types, a committed lockfile, the remaining account/admin modules, and verified production builds remain outstanding. Existing custom runtime code is not the active application framework.
