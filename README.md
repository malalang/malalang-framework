# Malalang

**Malalang is a TypeScript-first full-stack application platform built on Next.js.**

It provides a consistent foundation for building and operating independent business applications. Next.js is the application framework; Malalang owns shared architecture, contracts, data-access conventions, security boundaries, and developer tooling.

## Workspace

- `apps/client` — Malalang platform customer-facing application.
- `apps/admin` — Malalang platform administration application. Its dashboard is the root route (`/`), not nested under an `/admin` URL.
- `packages/contracts` — shared Zod schemas, inferred types, action results, and environment validation.
- `packages/supabase` — reusable Supabase client factories, session handling, auth guards, database access conventions, migrations, and generated database types for the Malalang platform database.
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

## Supabase ownership model

**The Malalang platform and every product created with Malalang have separate Supabase projects by default.**

- The Supabase project configured for this repository belongs to Malalang's own platform applications and platform-owned data.
- `packages/supabase` is reusable integration code. It reads configuration from the consuming application's environment; it does not contain hardcoded platform credentials.
- Every generated product must configure its own `NEXT_PUBLIC_SUPABASE_URL`, `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY` and server-only `SUPABASE_SECRET_KEY`. The secret key is only required by features that need elevated server-side operations.
- A generated product owns its own schema, migration history, generated database types, RLS policies, Auth settings and Storage buckets. Platform migrations and types are not copied into products automatically.
- The standard browser and cookie-backed server clients use the publishable key and current user session. The elevated client is available only through the server-only `@malalang/supabase/admin` entry point and bypasses RLS; use it sparingly and never from browser code.

Copy the relevant `.env.example` file to `.env.local` for each platform app and configure the Malalang platform Supabase project. The client app also needs `NEXT_PUBLIC_APP_URL` set to its canonical origin; Supabase email confirmation redirects to `/auth/callback`. Add that callback URL to the platform Supabase Auth redirect allowlist.

The administrator sign-in page uses Supabase email/password authentication. Administrator access requires a trusted server-managed `app_metadata.role` claim set to `admin`; client-editable `user_metadata` is never used for authorization.

The migrations and generated types currently under `packages/supabase` describe the Malalang platform database only:

```bash
pnpm db:start
pnpm db:reset
pnpm db:test
pnpm gen:types
```

These database checks require Docker and a working local Supabase environment. Each generated product will have its own database tooling and migration/type-generation target.

## Deployment

Deploy `apps/client` and `apps/admin` as separate Vercel projects, each with its respective root directory and platform Supabase environment variables. Generated products are deployed independently with their own Supabase project credentials.

## Architecture standards

The implementation follows the `malalang/architecture` standards repository. See [Platform Architecture](docs/PLATFORM-ARCHITECTURE.md), [ADR 0003](docs/decisions/0003-nextjs-platform-direction.md), [ADR 0004](docs/decisions/0004-supabase-project-ownership.md), and [Supabase package guide](packages/supabase/README.md).

## Migration status

The migration branch includes client registration/sign-in, an email-confirmation callback, a protected account page, an admin login flow, a protected admin workspace route group, initial admin UI primitives, and semantic design tokens. Platform Supabase migrations and behavioral RLS tests are committed but still require execution against local Supabase. Typed Queries/Mutations, generated database types, a committed lockfile, the remaining account/admin modules, a product generator, and verified production builds remain outstanding. Existing custom runtime code is not the active application framework.
