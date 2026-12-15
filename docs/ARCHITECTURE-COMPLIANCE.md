# Architecture compliance

**Branch:** `feat/nextjs-platform-monorepo`  
**Baseline:** PR #2, reviewed 15 December 2026  
**Rule:** Status describes committed implementation, not intention. A scaffold is not complete until executable validation exists.

| Requirement | Target | Status | Evidence / exit condition |
|---|---|---:|---|
| Next.js App Router client/admin apps | `apps/client`, `apps/admin` | Partial | Shells exist; each app must pass an independent production build. |
| Server Components by default | App Router pages/layouts | Partial | Review client boundaries and remove unnecessary client components. |
| Root admin dashboard route | `apps/admin/src/app/page.tsx` | Implemented | Dashboard is at `/`; verify runtime authorization. |
| Shared Zod contracts and ActionResult | `packages/contracts/src` | Partial | Login/profile schemas and ActionResult exist; cover all external inputs and contracts. |
| Central environment validation | `packages/contracts/src/env.ts` | Partial | Server schema exists; validate app-specific required variables and browser-safe exposure. |
| Central Supabase clients/session | `packages/supabase/src` | Implemented (scaffold) | Browser/server clients and Next.js proxy helper exist; integration test cookie refresh. |
| Trusted admin authorization | `packages/supabase/src/auth.ts`, SQL | Partial | `app_metadata.role` guard and SQL predicate exist; provision admin and test RLS. |
| Authenticated user guard | `packages/supabase/src/auth.ts` | Implemented (guard only) | Guard returns the verified Auth user; apply it to self-service writes. |
| Read-only Queries | `packages/supabase/src/Queries/*` | Missing | Add typed read-only query modules after real DB type generation. |
| Guarded Mutations | `packages/supabase/src/Mutations/*` | Partial | No mutation module yet; profile update must be user-scoped and admin writes must call `requireAdminUser()`. |
| Generated database types | `packages/supabase/src/supabaseType.ts` | Missing | Apply migrations locally and generate types from the actual schema; never hand-author generated types. |
| Safe type generation | `packages/supabase/scripts/gen-types.mjs` | Implemented (not run) | Atomic output replacement is committed; run against a local Supabase instance. |
| SQL migrations and RLS | `packages/supabase/supabase/migrations/*` | Implemented (not run) | Versioned admin/profile migrations and pgTAP security tests exist; run `db reset` and `db test`. |
| Storage upload boundary | Supabase package + app actions | Missing | Server-only authorization, content/size validation, ownership and bucket policy. |
| Cache definitions | Supabase package / app query layer | Missing | Add cache tags/lifetimes only where there is a real cached query; test invalidation. |
| Revalidation contract and endpoint | contracts + app route handlers | Missing | Validate secret, allowlisted tags/paths, and verify caller authorization. |
| Admin design system | `apps/admin/components/ui`, styles | Partial | Shell CSS exists; semantic tokens, navigation primitives, forms and state patterns remain. |
| Metadata and brand assets | App layouts/pages | Partial | Root metadata exists; page-level metadata, icons and favicons remain. |
| Explicit package exports | Internal package manifests | Partial | Current packages use explicit exports; keep exports narrow as modules are added. |
| pnpm lockfile and frozen CI | Root workspace / CI | Missing | Commit lockfile, then change CI to `pnpm install --frozen-lockfile`. |
| Biome + strict TypeScript | Root config / package configs | Partial | Configs exist; run checks and resolve all findings. |
| Tests and production builds | CI | Missing validation | Successful lint, typecheck, tests, and builds for both apps are required. |
| Independent Vercel deployments | Vercel project settings | Missing validation | Verify client and admin root directories, environment variables, and preview/production runtime. |

## Authorization rule for mutations

The architecture distinguishes **privileged writes** from **user-owned writes**:

- Admin/business administration mutations must call `requireAdminUser()` before writing.
- A user editing their own profile must call `requireAuthenticatedUser()`, derive the row ID from the verified Auth user, and rely on RLS as a second boundary.
- Never accept an arbitrary user ID from form data for a self-service write.
- Queries remain read-only and rely on RLS; do not put authorization side effects in Queries.

This explicit distinction is required because the shared profile policy permits a signed-in user to update only their own display name.

## Milestone exit criteria

1. **Foundation compliance:** lockfile, frozen CI, safe type generation, strict checks, and this matrix kept current.
2. **Backend functionality:** actual Queries/Mutations, generated schema types, RLS tests, storage and revalidation.
3. **Application architecture:** complete client/admin route structure, metadata, design tokens and reusable local admin primitives.
4. **Platform functionality:** auditability, cache strategy, optional AI integrations where justified.
5. **Production readiness:** independent Vercel builds, environment audit, runtime/browser verification and all required CI checks green.

Do not mark a row complete based only on documentation or a scaffold. Link executable test/build evidence in the PR before changing status to complete.
