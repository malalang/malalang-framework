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
| Client authentication | `apps/client/app/login`, `register`, `auth/callback` | Implemented (unverified) | Registration, sign-in and code-exchange callback are present; verify with configured platform Supabase Auth. |
| Protected account and sign-out | `apps/client/app/account` | Implemented (unverified) | Server-side authenticated guard protects the page; test real sessions. |
| Platform Supabase clients/session | `packages/supabase/src` | Implemented (scaffold) | Browser/server clients and proxy helper use the consuming app's platform environment; integration-test cookie refresh. |
| Elevated server-only Supabase client | `packages/supabase/src/admin.ts` | Implemented (unverified) | Separate `@malalang/supabase/admin` entry point reads server-only `SUPABASE_SECRET_KEY`; verify server-only bundling and least-privilege usage. |
| Platform/product database ownership | ADR 0004 | Documented decision | Platform migrations/types belong to Malalang; generated products must own independent projects, migrations, types, Auth and Storage. CLI/template enforcement remains missing. |
| Trusted admin authorization | `packages/supabase/src/auth.ts`, SQL | Partial | Server-managed `app_metadata.role` guard and SQL predicate exist; provision an admin and test runtime RLS. |
| Auth guard returns verified client | `packages/supabase/src/auth.ts` | Implemented (unverified) | Authenticated/admin guard now returns the verified server client with the user. |
| Read-only Queries | `packages/supabase/src/Queries/*` | Missing | Implement typed read-only modules after actual platform database type generation. |
| Guarded Mutations | `packages/supabase/src/Mutations/*` | Missing | Implement profile mutation with authenticated ownership and admin writes with `requireAdminUser()`. |
| Generated platform database types | `packages/supabase/src/supabaseType.ts` | Missing | Current file remains a placeholder; apply platform migrations and generate from the live local schema. |
| Safe type generation | `packages/supabase/scripts/gen-types.mjs` | Implemented (not run) | Generator checks output, formats a temporary file and replaces output only on success. |
| Platform SQL migrations and RLS | `packages/supabase/supabase/migrations/*` | Implemented (not run) | Admin/profile migrations exist; run `pnpm db:reset` and `pnpm db:test`. |
| Profile RLS behavior tests | `packages/supabase/supabase/tests/database/*` | Implemented (not run) | pgTAP covers own-profile reads/writes, cross-user isolation and admin reads. |
| Product application generator | CLI and templates | Missing | Generate product-owned Supabase env examples, migration directory, type-generation config and independent deployment setup; never copy platform DB credentials/migrations. |
| Storage upload boundary | Supabase package + app actions | Missing | Server-only authorization, content/size validation, ownership and bucket policy. |
| Cache definitions | Supabase package / app query layer | Missing | Add tags/lifetimes only when actual cached queries exist; test invalidation. |
| Revalidation contract and endpoint | contracts + app route handlers | Missing | Validate secret, allowlisted tags/paths and caller authorization. |
| Admin design system | `apps/admin/app/globals.css`, local components | Partial | Semantic tokens, light/dark token scopes, responsive shell and focus styles exist; reusable primitives and frontend audit remain. |
| Client design tokens | `apps/client/app/globals.css` | Partial | Semantic tokens, dark scope, responsive auth styles and focus states exist; visual audit remains. |
| Metadata and brand assets | App layouts/pages | Partial | Root and key page metadata exist; icons, favicons, manifest and verified brand assets remain. |
| Explicit package exports | Internal package manifests | Partial | Explicit exports exist; add an export for each new public module and keep boundaries narrow. |
| pnpm lockfile and frozen install | Root workspace / GitLab CI | Missing | Generate and commit `pnpm-lock.yaml`; switch CI to `pnpm install --frozen-lockfile`. |
| Biome + strict TypeScript | Root config / package configs | Partial | Configurations exist; rerun lint/typecheck and fix all findings. |
| Tests and production builds | GitLab CI | Missing validation | Earlier run passed 7 tests and typecheck; new changes require a fresh full run. |
| Supabase migration and type-generation run | GitLab/local Supabase | Missing validation | Requires a Docker-capable Supabase environment; no successful run is claimed. |
| Independent Vercel deployments | Vercel project settings | Missing validation | Verify client/admin root directories, environment variables, preview and production runtime. |

## Authorization rule for mutations

The architecture distinguishes **privileged writes** from **user-owned writes**:

- Admin/business administration mutations must call `requireAdminUser()` before writing.
- A user editing their own profile must call `requireAuthenticatedUser()`, derive the row ID from the verified Auth user, and rely on RLS as a second boundary.
- Never accept an arbitrary user ID from form data for a self-service write.
- Queries remain read-only and rely on RLS; do not put authorization side effects in Queries.
- Storage object uploads are writes and must execute server-side after authorization and byte-level validation.

## Milestone exit criteria

1. **Foundation compliance:** lockfile, frozen install, safe type generation, strict checks and this matrix kept current.
2. **Backend functionality:** actual platform Queries/Mutations, generated schema types, RLS tests, storage and revalidation.
3. **Application architecture:** complete client/admin route structure, metadata, design tokens and reusable local admin primitives.
4. **Product generation:** independently configured product skeleton with its own Supabase environment, migrations, generated types and deployment configuration.
5. **Production readiness:** independent Vercel builds, environment audit, runtime/browser verification and all required CI checks green.

Do not mark a row complete based only on documentation or a scaffold. Link executable test/build evidence in the PR before changing status to complete.
