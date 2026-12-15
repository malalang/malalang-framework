# Malalang Full-Stack Application Platform

**Status:** Direction approved; workspace, app shells, contracts, Supabase SSR clients, and initial admin authentication are implemented on the migration branch. Lockfile generation and executable validation remain outstanding.
**Primary objective:** Build a reusable, standards-driven full-stack application platform on top of Next.js. Malalang is not a Next.js competitor and will not maintain its own React renderer, router, compiler, or Flight implementation.

## 1. Product definition

Malalang combines proven framework capabilities with a consistent application architecture:

- Next.js App Router provides routing, React Server Components, SSR, streaming, Server Actions, route handlers, metadata, caching and navigation.
- The Malalang monorepo provides shared application infrastructure: database access, authentication/session handling, authorization, validation contracts, configuration, tooling and reusable backend services.
- Individual apps own their routes, presentation, product-specific workflows and deployment configuration.
- The engineering blueprint in `malalang/architecture` is the normative design reference. Where this document summarizes a rule, the source blueprint remains authoritative.

## 2. Repository model

This repository is one pnpm/Turborepo monorepo. It contains independently deployable applications and deliberately scoped internal packages.

```text
malalang/
├── apps/
│   ├── client/
│   └── admin/
├── packages/
│   ├── contracts/
│   ├── supabase/
│   │   ├── src/
│   │   └── supabase/
│   │       ├── migrations/
│   │       └── tests/
│   └── config/
├── docs/
├── package.json
├── pnpm-workspace.yaml
├── pnpm-lock.yaml
└── biome.json
```

Not every optional package must exist immediately. Create packages only when there is a real consumer and a clear ownership boundary.

### Applications

- `apps/client` and `apps/admin` are separate Next.js applications, not route groups in one app.
- Each app can be developed, built and deployed independently from the same repository.
- Each app has its own `next.config.ts`, App Router tree, styles, assets and app-specific components.
- The admin root page is the dashboard. Admin routes are flat at the app root; do not add an `/admin` wrapper segment.
- Use Server Components by default. Use Client Components only for actual browser interaction.
- Admin UI primitives are locally owned under `apps/admin/components/ui`; do not create a shared UI package by default.

### Packages

- `packages/contracts` owns Zod schemas, inferred payload types, action result contracts and environment validation. Apps must not duplicate these schemas.
- `packages/supabase` is the only application database access layer for a Supabase-backed deployment. It owns browser-safe and server-only clients, session/auth helpers, generated database types, read-only `Queries/*`, and write-only `Mutations/*`.
- `packages/config/*` owns shared tooling configuration, not app branding or app-specific runtime behavior.
- Optional shared and AI packages should be created only when there is a real consumer and clear ownership boundary.

## 3. Dependency and workspace policy

- pnpm workspaces define `apps/*` and the active `packages/*`.
- Turborepo orchestrates build, dev, typecheck and tests.
- Shared dependency versions are managed through the pnpm `catalog:` in `pnpm-workspace.yaml`.
- Next.js apps declare Next.js and React dependencies explicitly and use a compatible, pinned dependency set.
- Every internal package has a clear package name and explicit `package.json` export allowlist.
- Do not create barrel `index.ts` files solely to re-export modules. Do not use wildcard package exports.
- TypeScript is strict and shared through `packages/config/typescript`.
- Biome is the single formatter/linter. Do not introduce ESLint or Prettier.

## 4. Backend, data and security boundaries

- Database reads live in `packages/supabase/src/Queries/*`; database writes live in `packages/supabase/src/Mutations/*`.
- App-specific Server Actions and Route Handlers are thin orchestration/transport boundaries. They validate inputs using contracts and call the centralized database package.
- Every privileged write must perform its authorization guard before the database write. Admin mutations use `requireAdminUser()`.
- User-owned self-service writes use `requireAuthenticatedUser()`, derive identity from the verified Auth user, and rely on RLS as a second boundary.
- Read authorization is enforced by database Row Level Security (RLS), not by assuming that a hidden UI control is secure.
- Storage uploads are writes and are handled server-side after authorization and byte/content validation.
- Generated database types have one source of truth in the provider package. Never hand-write or duplicate generated table types.
- Server environment validation lives in `packages/contracts/src/env.ts`; browser-safe public configuration lives in `packages/contracts/src/public-env.ts`. Keep secrets out of browser exports and fail loudly when required configuration is missing.
- Application code, props, API payloads and contracts use camelCase. Keep snake_case at SQL/generated/external boundaries.
- Server Actions return the shared discriminated `ActionResult<T>` contract. Validate all untrusted form, query, route and API inputs with Zod.

## 5. Supabase migration and test conventions

- Versioned SQL migrations live in `packages/supabase/supabase/migrations/`. Supabase CLI applies these files during `db reset` and `db push`.
- Database tests live in `packages/supabase/supabase/tests/database/` and run with `supabase test db`.
- Declarative schema files and versioned migrations are different workflows. Do not place migration SQL only in `db.migrations.schema_paths`; that setting does not replace the migration directory used by `db reset`.
- Generated database types are produced from the applied local schema and committed only after successful generation.

## 6. Deployment and validation without GitHub Actions

- Deploy `apps/client` and `apps/admin` as separate Vercel projects with their respective root directories.
- Vercel Git integration may create preview deployments for branches and production deployments from the configured production branch.
- Each project gets only the environment variables it needs; secrets are server-only.
- Shared packages are built from the same repository and lockfile.
- Database schema and generated types are managed centrally in `packages/supabase`.
- GitHub Actions is not a required part of this repository's development or release process. Do not make pull requests depend on GitHub Actions checks.
- Before pushing a change, run the applicable local checks: `pnpm install`, `pnpm lint`, `pnpm typecheck`, `pnpm test`, and `pnpm build`. Run `pnpm db:reset` and `pnpm db:test` for database changes.
- Record validation results accurately. A Vercel build does not replace unit tests, database tests, or security review.

## 7. Historical custom runtime

The existing custom renderer, route engine and RSC compatibility spike are no longer on the critical path. Preserve them as historical research until useful lessons are extracted; do not expand them into a competing production runtime.

## 8. Implementation sequence

1. Monorepo governance: workspace boundaries, catalogs, Turbo, Biome and strict TypeScript.
2. App shells: independent client/admin Next.js production builds.
3. Contracts: Zod validation, `ActionResult`, centralized environment schemas.
4. Database: Supabase clients, auth guards, versioned migrations, generated types, Queries, Mutations and RLS tests.
5. Operational services: storage, revalidation, cache definitions and audit logging only as explicit, tested modules.
6. Production hardening: independent Vercel projects, environment audits and runtime verification.

Do not combine all stages into one large migration. Each stage must leave the repository installable and type-safe.

## 9. Definition of done

- pnpm recognizes both apps and all active workspace packages from the root.
- Turbo respects dependency order.
- Dependency versions are catalog-managed.
- Biome and strict TypeScript configuration are centralized.
- Both Next.js applications build independently.
- Internal package exports are explicit and resolve to real files.
- No app imports another app's source.
- No database access bypasses the centralized provider package.
- No privileged mutation can execute without server-side authorization.
- Local lint, typecheck, tests and production builds have been run successfully for the release candidate.
- Database migrations and RLS tests have been run successfully for database changes.

## 10. Non-goals

- Reimplementing React rendering, App Router, RSC/Flight, navigation or the Next.js compiler.
- Building a custom bundler or deployment runtime.
- Creating a generic UI package before there is a proven cross-app requirement.
- Premature microservices or a separate repository per application.
