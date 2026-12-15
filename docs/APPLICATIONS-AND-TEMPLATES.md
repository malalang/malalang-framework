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

Templates belong to the framework's template catalog/distribution, not in the generated project's runtime app tree. Selecting a template creates a real app directory, such as `apps/landingPage`.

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

The target application-management interface is:

```bash
pnpm malalang app add landingPage
pnpm malalang app add storefront --template nextjs-storefront
pnpm malalang app list
pnpm malalang app remove landingPage
pnpm malalang template list
pnpm malalang template info nextjs-storefront
```

### `app add`

1. Validate the app name and ensure `apps/<name>` does not exist.
2. Resolve the selected template and check its Malalang/Next.js compatibility.
3. Preview the files and configuration changes.
4. Copy the template into `apps/<name>`, substituting only declared template variables.
5. Add or verify workspace discovery and root task configuration.
6. Register the app in `malalang.config.ts` if explicit registration is needed by the project configuration.
7. Print the app's development, build and deployment commands.

The operation must be safe to rerun: an existing app is never silently replaced. If an operation fails partway through, the CLI must report exactly which files were created and which configuration changes were applied.

### `app list`

Discover app workspaces from the filesystem and workspace configuration. Show each app's name, path, template (when known) and available package scripts. Do not rely solely on a potentially stale registry.

### `app remove`

Require explicit confirmation for destructive removal. Never remove shared packages, Supabase migrations, environment files or another app as a side effect. Update app metadata only after the target app is removed successfully.

### Template metadata

Each template must declare at least:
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

## Implementation order

1. Finalize and validate `malalang.config.ts` application/template metadata schema.
2. Create a Next.js application template catalog with client/admin baseline and optional landing-page template.
3. Implement app/template CLI commands in the Next.js platform CLI (not the historical Vite runtime CLI).
4. Add unit tests for name validation, template resolution, conflict detection, safe copying and workspace updates.
5. Generate a sample project, add `landingPage`, and verify all three apps can be independently built and deployed.
