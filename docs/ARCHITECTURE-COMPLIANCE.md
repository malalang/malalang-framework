# Architecture compliance

**Branch:** `feat/nextjs-platform-monorepo`
**Baseline:** PR #2, updated 15 December 2026
**Rule:** Status describes committed implementation, not intention. A scaffold is not complete until executable validation exists.

| Requirement | Target | Status | Evidence / exit condition |
|---|---|---:|---|
| Next.js App Router client/admin apps | `apps/client`, `apps/admin` | Partial | Both apps exist; rerun independent production builds after latest changes. |
| Server Components by default | App Router pages/layouts | Partial | Auth forms are client components; remaining client boundaries need review. |
| Root admin dashboard route | `apps/admin/app/(workspace)/page.tsx` | Implemented (unverified) | Route group preserves dashboard URL `/`; protected layout and proxy both enforce admin access. |
| Shared Zod contracts and ActionResult | `packages/contracts/src` | Partial | Login, registration, profile and ActionResult contracts exist; expand as new domains are added. |
| Central environment validation | `packages/contracts/src/env.ts`, `public-env.ts` | Implemented (unverified) | Server and browser-safe contracts are separated; server-only secret key is optional and never part of public env. Tests must be rerun. |
| One Supabase project per app | ADR 0004/0005 | Accepted architecture | Each app uses one project for business data, Supabase Auth and Storage; generated products have independent projects. |
| Built-in customizable authentication | Supabase auth package + app routes | Partial | Initial client login/register/callback and admin login exist. Password reset/update, full reusable auth API and customization/provider configuration remain. |
| Platform Supabase clients/session | `packages/supabase/src` | Implemented (scaffold) | Browser/server clients and proxy helper use the consuming app's environment; integration-test cookie refresh. |
| Elevated server-only Supabase client | `packages/supabase/src/admin.ts` | Implemented (unverified) | Separate server-only entry point reads `SUPABASE_SECRET_KEY`; verify server-only bundling and least-privilege usage. |
| SQL-first schema ownership | ADR 0005 | Accepted architecture | SQL migrations are source of truth; customization and append-only migration rules documented. |
| Terminal database scaffolding | Planned `packages/cli` | Missing | Implement `db create` generating SQL, Query, Mutation and test starters without overwriting custom files. |
| Schema introspection and type generation | CLI + Supabase CLI | Partial | Atomic platform typegen script exists but is unrun; product-specific CLI generation is missing. |
| Read-only Queries | Product `src/server/database/Queries/*` | Missing | Implement typed query generation after schema introspection; rely on RLS. |
| Guarded Mutations | Product `src/server/database/Mutations/*` | Missing | Generate typed writes with Zod validation; use user-scoped client/RLS; explicit server guards for privileged operations. |
| Generated platform database types | `packages/supabase/src/supabaseType.ts` | Missing | Current file remains a placeholder; apply platform migrations and generate from the live local schema. |
| Platform SQL migrations and RLS | `packages/supabase/supabase/migrations/*` | Implemented (not run) | Admin/profile migrations exist; run `pnpm db:reset` and `pnpm db:test`. |
| RLS safe defaults | SQL templates/CLI | Missing | New tables must enable RLS and must not receive permissive policies automatically. |
| Profile RLS behavior tests | `packages/supabase/supabase/tests/database/*` | Implemented (not run) | pgTAP covers own-profile reads/writes, cross-user isolation and admin reads. |
| GitLab migration validation | GitLab CI template | Missing | MR jobs need isolated local DB migration/test/type checks without production secrets. |
| Protected GitLab-to-Supabase deploy | GitLab CI template | Missing | Protected production branch only; protected per-app variables; apply committed migrations via Supabase CLI. |
| Product application generator | CLI and templates | Missing | Generate independent app structure and one Supabase environment contract; do not copy platform migrations/types. |
| Storage upload boundary | Supabase package + app actions | Missing | Server-only authorization, content/size validation, ownership and bucket policy. |
| Cache definitions/revalidation | contracts + app query layer | Missing | Add tags/lifetimes and validated revalidation only when actual cached queries exist. |
| Admin/client design systems | app CSS and local components | Partial | Semantic tokens and responsive foundations exist; visual audit and remaining modules are outstanding. |
| pnpm lockfile and frozen install | Root workspace / GitLab CI | Missing | Generate and commit `pnpm-lock.yaml`; switch CI to frozen install. |
| Tests and production builds | GitLab CI | Missing validation | Earlier run passed 7 tests and typecheck; latest architecture changes require fresh full run. |
| Supabase migration and type-generation run | GitLab/local Supabase | Missing validation | Requires Docker-capable Supabase environment; no successful run is claimed. |
| Independent Vercel deployments | Vercel project settings | Missing validation | Verify client/admin root directories, env vars, preview and production runtime. |

## Authorization and data access rules

- Queries are read-only and use the user's scoped client; RLS controls row visibility.
- Mutations are the only generated business write modules and validate untrusted input with Zod.
- User-owned writes derive identity from the verified Supabase Auth user, never from an arbitrary client-supplied user ID.
- Privileged writes require explicit server-side authorization. Elevated keys are never exposed to browsers.
- Authentication proves identity; authorization determines access. Never trust client-editable `user_metadata` for roles.
- SQL migrations are append-only after deployment. New tables enable RLS and have no permissive access policy until a developer explicitly adds policies.

## Milestone exit criteria

1. **Foundation:** lockfile, frozen install, strict checks and docs.
2. **Supabase/auth:** complete reusable auth flows, customization API and runtime tests.
3. **SQL/CLI:** create/reset/types/generate/test commands with conflict-safe generated files and pgTAP tests.
4. **GitLab deployment:** isolated MR validation and protected migration deployment to each application's own Supabase project.
5. **Product generator:** generated app demonstrates the complete workflow with its own single Supabase project.
6. **Production readiness:** Vercel builds, environment audit, runtime/browser verification and all required CI checks green.

Do not mark a row complete based only on documentation or a scaffold. Link executable test/build evidence before changing status to complete.
