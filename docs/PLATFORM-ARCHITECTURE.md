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
│   ├── client/                 # Public/customer Next.js application
│   └── admin/                  # Admin Next.js application
├── packages/
│   ├── contracts/              # Zod schemas, inferred types, ActionResult, env
│   ├── supabase/               # Database clients, generated types, Queries, Mutations, auth/session
│   ├── shared/                 # Small framework-agnostic shared utilities (only when justified)
│   ├── ai/                     # Shared AI integrations (only when required)
│   └── config/
│       ├── biome/              # Canonical formatter/linter configuration
│       ├── next/               # Shared Next.js configuration helpers
│       ├── tailwind/           # Shared Tailwind tokens/configuration
│       └── typescript/         # Strict shared TypeScript configurations
├── docs/
├── scripts/
├── package.json
├── pnpm-workspace.yaml
├── pnpm-lock.yaml
├── turbo.json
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
- `packages/shared` and `packages/ai` are optional. Do not move app-specific logic into them merely to increase reuse.

## 3. Dependency and workspace policy

- pnpm workspaces define `apps/*` and `packages/*`.
- Turborepo orchestrates build, typecheck, lint, format and tests.
- Shared dependency versions are managed through the pnpm `catalog:` in `pnpm-workspace.yaml`; do not scatter version drift across package manifests.
- Next.js apps declare Next.js and React dependencies explicitly and use a compatible, pinned dependency set.
- Every internal package has a clear package name and explicit `package.json` export allowlist.
- Do not create barrel `index.ts` files solely to re-export modules. Do not use wildcard package exports.
- TypeScript is strict and shared through `packages/config/typescript`.
- Biome is the single formatter/linter. Do not introduce ESLint or Prettier.

## 4. Backend, data and security boundaries

- Database reads live in `packages/supabase/src/Queries/*`; database writes live in `packages/supabase/src/Mutations/*`.
- App-specific Server Actions and Route Handlers are thin orchestration/transport boundaries. They validate inputs using contracts and call the centralized database package.
- Every privileged write must perform its authorization guard before the database write. Admin mutations use the blueprint's `requireAdminUser()` pattern.
- Read authorization is enforced by database Row Level Security (RLS), not by assuming that a hidden UI control is secure.
- Storage uploads are writes and are handled server-side after authorization and byte/content validation.
- Generated database types have one source of truth in the provider package. Never hand-write or duplicate generated table types.
- Environment schemas live only in `packages/contracts/src/env.ts`. Invalid required configuration fails loudly at startup or first use; never cast raw environment values into a typed object.
- Application code, props, API payloads and contracts use camelCase. Keep snake_case at SQL/generated/external boundaries and convert there.
- Server Actions return the shared discriminated `ActionResult<T>` contract. Validate all untrusted form, query, route and API inputs with Zod.

## 5. Deployment model

- Deploy `apps/client` and `apps/admin` as separate Vercel projects with their respective root directories.
- Each project gets only the environment variables it needs; secrets are server-only.
- Shared packages are built from the same repository and lockfile.
- Database schema and generated types are managed centrally in `packages/supabase`.
- A change is not considered verified merely because code was committed. Require install, lint, typecheck, tests, production builds and deployment/runtime checks appropriate to the change.

## 6. What happens to the existing framework work?

The existing custom renderer, route engine and RSC compatibility spike are no longer on the critical path. Preserve them as historical research until their useful lessons are extracted; do not expand them into a competing production runtime.

The existing pnpm/Turborepo repository foundation is reusable. We will evolve its root workspace, scripts and CI, then introduce the two Next.js applications and shared packages in small validated steps.

## 7. Implementation sequence

1. **Monorepo governance:** update the product objective, workspace boundaries, package naming, pnpm catalogs, Turbo tasks, Biome and strict TypeScript configuration.
2. **Application shells:** initial `apps/client` and `apps/admin` Next.js App Router shells are present; independent production builds still need CI validation.
3. **Contracts package:** Zod login validation, the `ok`-discriminated `ActionResult`, and centralized environment schemas are present.
4. **Database package:** Supabase browser/server clients, Next.js proxy session refresh, auth guard, local CLI configuration, canonical SQL directory, and the initial `is_admin()` predicate are scaffolded. Domain Queries, guarded Mutations, generated database types, and table-specific RLS policies wait for the product schema.
5. **Authorization:** the initial admin sign-in flow and server-side `app_metadata.role === "admin"` guard are scaffolded. Administrator provisioning, RLS integration tests, and guards on each future mutation remain required.
6. **Shared operational services:** add storage, revalidation, audit logging and AI only as explicit, tested modules.
7. **Production hardening:** CI, independent Vercel project configuration, environment audits, integration tests and deployment verification.

Do not combine all stages into one large migration. Each stage must leave the repository installable and type-safe.

## 8. Definition of done for the monorepo foundation

- pnpm recognizes both apps and all workspace packages from the root.
- Turbo can target each app/package and respects dependency order.
- Dependency versions are catalog-managed.
- Biome and strict TypeScript configuration are centralized.
- Both Next.js applications build independently.
- Internal package exports are explicit and resolve to real files.
- No app imports another app's source.
- No database access bypasses the centralized provider package.
- No privileged mutation can execute without server-side authorization.
- CI installs from the committed lockfile and runs lint, typecheck, tests and builds.

## 9. Non-goals

- Reimplementing React rendering, the App Router, RSC/Flight, navigation or the Next.js compiler.
- Building a custom bundler or deployment runtime.
- Creating a generic UI component package before there is a proven cross-app requirement.
- Premature microservices or a separate repository per application.
