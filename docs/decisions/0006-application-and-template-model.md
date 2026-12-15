# ADR 0006: Application and template model

- **Status:** Accepted
- **Date:** 2026-12-15
- **Decision owners:** Malalang maintainers

## Context

Generated Malalang projects need to support more than one deployable application. The standard starting point is a public client application and an administration application, but products may also need landing pages, storefronts, dashboards, APIs, documentation sites or other independently deployable applications.

A fixed `apps/template` directory would confuse a reusable starter blueprint with a real application and would make adding applications less natural.

## Decision

### 1. Applications live directly in `apps/`

A generated project uses this structure:

```text
my-application/
├── apps/
│   ├── client/
│   ├── admin/
│   └── landingPage/       # optional; added when needed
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

The initial generator creates `apps/client` and `apps/admin`. Other applications are opt-in and are added directly below `apps/`. There is no `apps/template` runtime directory.

### 2. Templates are blueprints, not deployed applications

Templates are maintained by the Malalang framework distribution, separately from a generated project's application directories. A template contains the files and metadata needed to create one application type. The CLI copies a selected template into a new `apps/<name>` directory and substitutes validated project/application metadata.

Templates must not contain product-specific credentials, production secrets, a shared hosted database, or assumptions that applications share runtime code.

### 3. Every app is independently deployable

Each directory under `apps/` is an application workspace with its own package manifest, framework configuration, routes, environment contract and deployment configuration. Apps may share code through explicit workspace packages. They must not import implementation details directly from sibling apps.

The default client and admin apps are independently deployable. Optional apps such as `landingPage` follow the same rule.

### 4. One Supabase project per generated product by default

The generated product owns one Supabase project for its business database, Supabase Auth and Storage. All applications in that product can connect to that same project using their own environment configuration and server-side access patterns. Do not provision a separate Supabase project for each app or for authentication alone unless a product owner explicitly chooses a different architecture.

The shared `packages/supabase` package is reusable integration code; it is not a shared hosted database. SQL migrations, generated database types, RLS policies and storage configuration belong to the generated product.

### 5. CLI contract

The application-management command group is:

```bash
pnpm malalang app add <name> [--template <template>]
pnpm malalang app list
pnpm malalang app remove <name>
pnpm malalang template list
pnpm malalang template info <template>
```

The CLI must:

- Validate application names as safe directory/workspace identifiers.
- Reject path traversal, reserved names and existing destinations.
- Resolve templates from the installed Malalang template catalog or an explicitly configured trusted source.
- Preview or clearly report files it will create.
- Never overwrite existing developer files.
- Update workspace and orchestration configuration only when necessary, preserving existing user changes.
- Keep the generated app independently buildable and deployable.
- Record the selected template and app metadata in `malalang.config.ts` using a validated, documented schema.
- Support adding an application without regenerating or replacing existing applications.

The CLI must not infer database schema from an application name or create a second Supabase project implicitly.

## Consequences

- The workspace glob must discover `apps/*` without a fixed list of app names.
- Root scripts and Turborepo tasks must work for any app workspace.
- Vercel deployment configuration is selected per app.
- Template versioning and compatibility become part of the CLI contract.
- The legacy Vite CLI must not be treated as the implementation of this Next.js application-management interface. Its migration or retirement must be handled separately.

## References

- [Malalang architecture standards](https://github.com/malalang/architecture)
- [Platform architecture](../PLATFORM-ARCHITECTURE.md)
- [ADR 0003: Next.js platform direction](0003-nextjs-platform-direction.md)
- [ADR 0004: Supabase project ownership](0004-supabase-project-ownership.md)
- [ADR 0005: SQL-first database and auth](0005-sql-first-database-and-auth.md)
