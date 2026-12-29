# Malalang

**Malalang is a TypeScript-first full-stack application platform built on Next.js.**

It provides a consistent foundation for building and operating independent business applications. Next.js is the application framework; Malalang owns shared architecture, contracts, data-access conventions, security boundaries, and developer tooling.

## Workspace

- `apps/client` — Malalang platform customer-facing application.
- `apps/admin` — Malalang platform administration application. Its dashboard is the root route (`/`), not nested under an `/admin` URL.
- `packages/contracts` — shared Zod schemas, inferred types, action results, and environment validation.
- `packages/supabase` — reusable Supabase client/session/auth integration plus migrations and generated types for the Malalang platform database.
- `packages/config/typescript` — shared strict TypeScript configurations.
- `packages/platform-cli` — the official Next.js application and template management CLI.
- `packages/create-malalang` — standalone generator for new Next.js client/admin monorepo projects.

The previous custom runtime and Vite-based CLI have been retired. They are not part of the Malalang Next.js application platform.

## Generated application model

Generated products place real applications directly inside `apps/`. The standard starting point is `apps/client` and `apps/admin`; optional applications are added when required:

```text
my-application/
├── apps/
│   ├── client/
│   ├── admin/
│   └── landingPage/       # optional
├── packages/
│   ├── supabase/
│   ├── contracts/
│   ├── shared/
│   ├── config/
│   └── ui/                # optional
├── supabase/
│   ├── migrations/
│   └── tests/
├── .env.example
├── malalang.config.ts
├── package.json
├── pnpm-workspace.yaml
└── turbo.json
```

There is no `apps/template` directory. A template is a reusable starter blueprint in the framework's template catalog; the CLI uses it to create a real application such as `apps/landingPage`. Applications are independently deployable and share code through explicit workspace packages, never by importing sibling app internals.

Available CLI commands (initial implementation):

```bash
pnpm malalang app add landingPage
pnpm malalang app add storefront --template nextjs-storefront
pnpm malalang app list
pnpm malalang app remove landingPage
pnpm malalang template list
pnpm malalang template info nextjs-landing-page
```

See [Applications and Templates](docs/APPLICATIONS-AND-TEMPLATES.md) and [ADR 0006](docs/decisions/0006-application-and-template-model.md) for the rules, safety requirements and template contract. The initial CLI includes a bundled `nextjs-landing-page` template. Run `pnpm malalang template list` to inspect the installed catalog.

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

This repository does not depend on GitHub Actions. Run applicable checks before pushing:

```bash
pnpm lint
pnpm typecheck
pnpm test
pnpm build
pnpm test:create-malalang
```

GitLab CI is the planned validation and SQL deployment path. Vercel builds/deploys the Next.js apps but does not replace unit tests, database tests or security review. Do not describe checks as passing unless they have actually run.

## One Supabase project per generated product

**A generated product uses one Supabase project for its business database, authentication and storage by default.**

- Malalang's own platform apps use the Malalang platform Supabase project.
- Each generated product uses its own independent Supabase project by default.
- The product's client, admin and optional apps connect to that same project where required; do not provision a separate project for authentication or each app.
- `packages/supabase` is reusable integration code. It reads the consuming app's environment and contains no hardcoded hosted credentials.
- The product owns its schema, SQL migration history, generated database types, RLS policies, Auth provider configuration and Storage buckets.
- The standard browser and cookie-backed server clients use the publishable key and verified user session. `SUPABASE_SECRET_KEY` is optional and server-only; normal business queries and mutations must use the user's scoped client and RLS.

Each app configures only the environment variables it needs:

```env
NEXT_PUBLIC_SUPABASE_URL=
NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY=
SUPABASE_SECRET_KEY=
```

The secret key is only required for trusted server operations that genuinely need elevated privileges. Never expose it to the browser.

## Built-in customizable authentication

Malalang provides default authentication capabilities powered by the same Supabase project as the application's business database. The target built-in flows include sign-in, sign-up, sign-out, email confirmation, password reset/update, session refresh and protected-route helpers.

Applications can customize auth pages, components, branding, form validation, messages, redirects and provider configuration while retaining the secure session and server-side authorization primitives. Authentication verifies identity; server guards and RLS enforce authorization. Never trust client-editable `user_metadata` for privileged roles.

## SQL-first database workflow

SQL migrations are the source of truth. Developers can add and customize tables, columns, constraints, relationships, indexes, views, functions, triggers, grants and RLS policies using SQL files.

The planned terminal workflow:

```bash
pnpm malalang db create customers
pnpm malalang db reset
pnpm malalang db types
pnpm malalang db generate customers
pnpm malalang db test
```

The CLI will create an editable timestamped SQL migration and editable Query/Mutation starter files. Apply migrations locally and generate database types before schema-dependent code generation. The CLI must never overwrite developer-authored files. New tables enable RLS and receive no permissive policies by default.

## GitLab to Supabase

Merge-request pipelines will validate code and SQL against an isolated local Supabase stack, apply migrations to a clean database, run pgTAP tests and verify generated types. They must not receive production credentials.

A separate protected production-branch job will use protected GitLab CI variables and Supabase CLI to apply committed migrations to that product's Supabase project. Production migrations must never run for arbitrary branches or untrusted merge requests.

## Current platform database

The SQL under `packages/supabase/supabase/migrations/` and `src/supabaseType.ts` belongs to the Malalang platform project only. Generated products own their own migration history and generated types.

From the repository root:

```bash
pnpm db:start
pnpm db:reset
pnpm db:test
pnpm gen:types
```

These commands require Docker and a working local Supabase CLI environment.

## Deployment

Deploy `apps/client` and `apps/admin` as separate Vercel projects. Optional generated apps such as `landingPage` are also independently deployable. All apps belonging to one generated product use that product's Supabase project. GitLab owns the planned protected migration deployment to Supabase.

## Architecture standards

The implementation follows the `malalang/architecture` standards repository. See [Platform Architecture](docs/PLATFORM-ARCHITECTURE.md), [Applications and Templates](docs/APPLICATIONS-AND-TEMPLATES.md), [ADR 0003](docs/decisions/0003-nextjs-platform-direction.md), [ADR 0004](docs/decisions/0004-supabase-project-ownership.md), [ADR 0005](docs/decisions/0005-sql-first-database-and-auth.md), [ADR 0006](docs/decisions/0006-application-and-template-model.md), and [Supabase package guide](packages/supabase/README.md).

## Migration status

The branch includes client registration/sign-in, an email-confirmation callback, protected account and admin routes, Supabase clients and initial platform SQL migrations/RLS tests. The current database type file remains a placeholder until local migrations are applied and type generation is run. The standalone project generator now scaffolds the initial Next.js monorepo structure. SQL-to-Query/Mutation generation, the full customizable authentication package, GitLab Supabase deployment template, clean tarball validation, and verified generated-product production builds remain outstanding. Existing custom runtime code is not the active application framework.
