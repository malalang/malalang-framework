# Applications and templates

This document defines how a generated Malalang project grows beyond its initial client and admin applications.

## Generated project layout

```text
my-application/
├── apps/
│   ├── client/
│   ├── admin/
│   └── landingPage/          # optional
├── packages/
│   ├── supabase/
│   ├── contracts/
│   ├── shared/
│   ├── config/
│   ├── typescript-config/
│   └── ui/                   # optional
├── supabase/
│   ├── migrations/
│   └── tests/
├── .env.example
├── malalang.config.ts
├── package.json
├── pnpm-workspace.yaml
└── turbo.json
```

Only applications that the product needs should exist. The initial project includes `client` and `admin`; a landing page, API, storefront or other application is added when needed. Applications are placed directly inside `apps/`. Do not create an `apps/template/` directory.

## Application vs template

| Concept | Meaning | Example |
|---|---|---|
| Application | A real app workspace that can be run and deployed | `apps/client` |
| Template | A reusable starter blueprint used to create an application | `nextjs-landing-page` |
| Package | Shared library/configuration imported by apps | `packages/contracts` |

Templates belong to the framework CLI's bundled catalog at `packages/platform-cli/templates/`, not in the generated project's runtime app tree. Selecting a template creates a real app directory, such as `apps/landingPage`.

## Application boundaries

Each app owns its:
- Next.js App Router routes, layouts, loading/error boundaries and metadata.
- App-specific UI, styling and browser interactions.
- Package manifest and Next.js configuration.
- Environment variable contract and deployment settings.
- App-level Server Actions and Route Handlers.

Shared behavior belongs in explicit packages. An app must not import another app's source files. Apps are independently deployable, and the workspace must discover new app directories without editing a hard-coded app list.

## Supabase boundary

A generated product has one Supabase project by default for business Postgres data, Supabase Auth and Storage. Its client, admin and optional landing-page apps connect to that same product project where access is needed. Each app receives only the environment variables it needs. Server-only credentials remain server-only; RLS and verified server-side authorization protect data.

The product's SQL migrations, generated database types, RLS policies and storage definitions are product-level assets, not copied separately into each app. The reusable `packages/supabase` package contains integration code, not hosted credentials or a shared database.

## CLI commands

The application-management CLI is available in the migration branch through `pnpm malalang`. The CLI package now includes a `malalang` executable entry point and package metadata for distribution; it is not yet published to npm. It currently supports the commands below and includes the `nextjs-landing-page` starter. The CLI source is `packages/platform-cli`; templates ship inside that package so the catalog is available when the CLI is distributed. The `MalalangConfigSchema` and `defineConfig` helper are exported from `@malalang/platform-cli/config`. `malalang.config.ts` can set the project `name`, `packageScope` (for example `@acme`), and `templateDefaults.application`; `app add` uses that template when `--template` is omitted and creates package names under the configured scope. Applications are discovered from `apps/*`; adding or removing an app does not rewrite root configuration.

The application-management interface is:

```bash
pnpm malalang app add landingPage
pnpm malalang app add storefront --template nextjs-storefront
pnpm malalang app list
pnpm malalang app remove landingPage
pnpm malalang app remove landingPage --yes
pnpm malalang template list
pnpm malalang template info nextjs-storefront
```

### `app add`

Implemented for the bundled `nextjs-landing-page` template. The command validates the application name, loads the optional project configuration, selects the explicit or default template, refuses an existing destination, copies only manifest-declared files, substitutes the declared app/package tokens, and removes the new app directory if generation fails. The existing pnpm `apps/*` workspace glob discovers the app; the CLI does not rewrite the workspace manifest or register the app in root configuration.

The CLI currently does not provide a dry-run/preview mode or execute template scripts. It prints the generated app's next development command after successful creation.

### `app list`

Implemented. Discover app workspaces from the filesystem and workspace configuration. Show each app's name, path, template (when known) and available package scripts. Do not rely solely on a potentially stale registry.

### `app remove`

Implemented with an interactive confirmation; pass `--yes` (or `-y`) for non-interactive removal. Require explicit confirmation for destructive removal. Never remove shared packages, Supabase migrations, environment files or another app as a side effect. Update app metadata only after the target app is removed successfully.

### Template metadata

The initial `nextjs-landing-page` template is bundled with the CLI. Each template must declare at least:
- A stable template identifier and version.
- A human-readable name and purpose.
- Supported framework/runtime versions.
- Required and optional variables.
- Required workspace packages and dependencies.
- Files that are generated and any post-generation instructions.

Templates are versioned and compatibility-checked. The CLI must not execute arbitrary template scripts without an explicit, trusted execution model.

## Workspace behavior

The pnpm workspace should include `apps/*` and explicit package globs. Turborepo should derive tasks from package scripts and dependency relationships. Adding an app should not require adding a new root script for every app; users can use filters, for example:

```bash
pnpm --filter @product/landing-page dev
pnpm --filter @product/landing-page build
```

Root convenience scripts may remain for the standard `client` and `admin` apps.

## Implementation status and next steps

1. **Implemented:** a separate `@malalang/platform-cli` package with app add/list/remove and template list/info commands.
2. **Implemented:** a bundled, versioned `nextjs-landing-page` template and Zod-backed project configuration.
3. **Implemented:** unit tests for application naming and template path safety.
4. **Implemented:** CLI integration tests for generation, package-name substitution, filesystem discovery, duplicate protection, confirmed removal and cancellation.
5. **Implemented:** `pnpm test:cli:smoke`, which creates `apps/landingPage`, installs workspace dependencies, typechecks and production-builds the generated app, lists it, then removes it and restores the workspace install.
6. **Verified in GitLab pipeline #18999749610:** lint (90 files), typecheck, 24 unit tests, client/admin builds, 10 CLI tests, and the generated-app smoke test including dependency installation, typecheck, production build, discovery and cleanup.
7. **Implemented:** package executable entry point, package distribution metadata and CLI package README. The package has not yet been published.
8. **Implemented (initial):** `packages/create-malalang` scaffolds a new Next.js monorepo with client/admin apps, shared contracts, Supabase browser/server clients, TypeScript configuration, environment examples and product-owned SQL migration/test directories.
9. **Implemented:** the standalone generator has project-name/package-scope validation, refuses existing destinations, rolls back partial generation, and includes tests for the generated structure, duplicate protection and unsafe names. It remains outside the active pnpm workspace by design; `pnpm test:create-malalang` validates it independently.
10. **Outstanding:** test packaging from a clean tarball install, publish the CLI and generator, add more templates, and implement SQL-first database scaffolding.
