# Malalang Full-Stack Application Platform

**Status:** Direction approved; workspace, app shells, contracts, Supabase SSR clients, and initial admin authentication are implemented on the migration branch. Lockfile generation and executable validation remain outstanding.
**Primary objective:** Build a reusable, standards-driven full-stack application platform on top of Next.js. Malalang is not a Next.js competitor and will not maintain its own React renderer, router, compiler, or Flight implementation.

## 1. Product definition

Malalang combines proven framework capabilities with a consistent application architecture:

- Next.js App Router provides routing, React Server Components, SSR, streaming, Server Actions, route handlers, metadata, caching and navigation.
- The Malalang monorepo provides shared application infrastructure: database access, authentication/session handling, authorization, validation contracts, configuration, tooling and reusable backend services.
- Individual apps own their routes, presentation, product-specific workflows and deployment configuration.
- The engineering blueprint in `malalang/architecture` is the normative design reference. Where this document summarizes a rule, the source blueprint remains authoritative.

## 2. Supabase project ownership (ADR 0004)

Malalang is both a framework/platform and a consumer of that platform. Its own platform applications use a Malalang-owned Supabase project. Products generated with Malalang are independent consumers and each owns a separate Supabase project by default.

- `packages/supabase` is reusable integration code, not a shared hosted database and not a source of hardcoded credentials.
- The platform migrations and generated types in this repository describe only the Malalang platform database.
- Every generated product configures its own Supabase URL, publishable key and server-only secret key in its own environment. The secret key is required only when a feature needs elevated server-side operations.
- Each product owns its own migrations, generated database types, RLS policies, Auth configuration, Storage buckets and backups.
- Product scaffolding must not copy platform migrations/types or silently connect to the platform Supabase project.
- Standard user-scoped clients use the publishable key and verified user session. Elevated clients are server-only, separate entry points and must never be used for ordinary user-scoped operations.

See [ADR 0004](decisions/0004-supabase-project-ownership.md) and [the Supabase package guide](../packages/supabase/README.md).

## 3. Repository model

This repository is one pnpm/Turborepo monorepo. It contains independently deployable platform applications and deliberately scoped internal packages.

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
└── biome.json
```

Not every optional package must exist immediately. Create packages only when there is a real consumer and a clear ownership boundary.

### Applications

- `apps/client` and `apps/admin` are separate Next.js applications, not route groups in one app.
- These are Malalang platform applications; they may use the same platform Supabase project while retaining separate deployment environments.
- Each app can be developed, built and deployed independently from the same repository.
- Each app has its own `next.config.ts`, App Router tree, styles, assets and app-specific components.
- The admin root page is the dashboard. Admin routes are flat at the app root; do not add an `/admin` wrapper segment.
- Use Server Components by default. Use Client Components only for actual browser interaction.
- Admin UI primitives are locally owned under `apps/admin/components/ui`; do not create a shared UI package by default.

### Packages

- `packages/contracts` owns Zod schemas, inferred payload types, action result contracts and environment validation. Apps must not duplicate these schemas.
- `packages/supabase` owns reusable browser-safe and server-only client factories, session/auth helpers, generated types for the platform database, read-only `Queries/*`, and write-only `Mutations/*`. Generated products use the integration conventions but own their database schemas and migration/type-generation outputs.
- `packages/config/*` owns shared tooling configuration, not app branding or app-specific runtime behavior.
- Optional shared and AI packages should be created only when there is a real consumer and clear ownership boundary.

## 4. Dependency and workspace policy

- pnpm workspaces define `apps/*` and the active `packages/*`.
- Turborepo orchestrates build, dev, typecheck and tests.
- Shared dependency versions are managed through the pnpm `catalog:` in `pnpm-workspace.yaml`.
- Next.js apps declare Next.js and React dependencies explicitly and use a compatible, pinned dependency set.
- Every internal package has a clear package name and explicit `package.json` export allowlist.
- Do not create barrel `index.ts` files solely to re-export modules. Do not use wildcard package exports.
- TypeScript is strict and shared through `packages/config/typescript`.
- Biome is the single formatter/linter. Do not introduce ESLint or Prettier.

## 5. Backend, data and security boundaries

- Database reads live in `packages/supabase/src/Queries/*`; database writes live in `packages/supabase/src/Mutations/*`.
- App-specific Server Actions and Route Handlers are thin orchestration/transport boundaries. They validate inputs using contracts and call the centralized database package.
- Every privileged write must perform its authorization guard before the database write. Admin mutations use `requireAdminUser()`.
- User-owned self-service writes use `requireAuthenticatedUser()`, derive identity from the verified Auth user, and rely on RLS as a second boundary.
- Read authorization is enforced by database Row Level Security (RLS), not by assuming that a hidden UI control is secure.
- Storage uploads are writes and are handled server-side after authorization and byte/content validation.
- Generated database types have one source of truth per database-owning application/repository. Never hand-write or duplicate generated table types.
- Server environment validation lives in `packages/contracts/src/env.ts`; browser-safe public configuration lives in `packages/contracts/src/public-env.ts`. Keep secrets out of browser exports and fail loudly when required configuration is missing.
- Application code, props, API payloads and contracts use camelCase. Keep snake_case at SQL/generated/external boundaries.
- Server Actions return the shared discriminated `ActionResult<T>` contract. Validate all untrusted form, query, route and API inputs with Zod.

## 6. Supabase migration and test conventions

- Versioned platform SQL migrations live in `packages/supabase/supabase/migrations/`. They are for the Malalang platform database only.
- Generated product applications must receive their own migration directory and database type-generation target. The generator must not copy platform migrations or platform types into a product.
- Database tests live beside the owning database migrations and run with `supabase test db`.
- Declarative schema files and versioned migrations are different workflows. Do not place migration SQL only in `db.migrations.schema_paths`.
- Generated database types are produced from the applied schema owned by that application and committed only after successful generation.

## 7. Deployment and validation without GitHub Actions

- Deploy `apps/client` and `apps/admin` as separate Vercel projects with their respective root directories.
- The two Malalang platform apps can use the platform Supabase project; each receives only the variables it needs.
- Every generated product is deployed independently and receives only its own Supabase project credentials.
- Vercel Git integration may create preview deployments for branches and production deployments from the configured production branch.
- GitHub Actions is not a required part of this repository's development or release process.
- Before pushing a change, run the applicable local checks: `pnpm install`, `pnpm lint`, `pnpm typecheck`, `pnpm test`, and `pnpm build`. Run `pnpm db:reset` and `pnpm db:test` for platform database changes.
- Record validation results accurately. A Vercel build does not replace unit tests, database tests, or security review.

## 8. Historical custom runtime

The existing custom renderer, route engine and RSC compatibility spike are no longer on the critical path. Preserve them as historical research until useful lessons are extracted; do not expand them into a competing production runtime.

## 9. Implementation sequence

1. Monorepo governance: workspace boundaries, catalogs, Turbo, Biome and strict TypeScript.
2. App shells: independent client/admin Next.js production builds.
3. Contracts: Zod validation, `ActionResult`, centralized environment schemas.
4. Platform database: Supabase clients, auth guards, platform migrations, generated types, Queries, Mutations and RLS tests.
5. Product creation: CLI/template that creates an independent app with its own Supabase environment contract, migration directory, generated types and deployment setup.
6. Operational services: storage, revalidation, cache definitions and audit logging only as explicit, tested modules.
7. Production hardening: independent Vercel projects, environment audits and runtime verification.

Do not combine all stages into one large migration. Each stage must leave the repository installable and type-safe.

## 10. Definition of done

- pnpm recognizes both apps and all active workspace packages from the root.
- Turbo respects dependency order.
- Dependency versions are catalog-managed.
- Biome and strict TypeScript configuration are centralized.
- Both Next.js applications build independently.
- Internal package exports are explicit and resolve to real files.
- No app imports another app's source.
- No database access bypasses the centralized provider package.
- No privileged mutation can execute without server-side authorization.
- A generated product has its own Supabase URL/keys, migration history, generated types, Auth settings and Storage configuration, independent of the platform database.
- Local lint, typecheck, tests and production builds have been run successfully for the release candidate.
- Database migrations and RLS tests have been run successfully for database changes.

## 11. Non-goals

- Reimplementing React rendering, App Router, RSC/Flight, navigation or the Next.js compiler.
- Building a custom bundler or deployment runtime.
- Creating a generic UI package before there is a proven cross-app requirement.
- Premature microservices or a separate repository per application.
