# Malalang

**A TypeScript-first full-stack application platform built on Next.js.**

Malalang standardizes how we build, secure, operate and deploy applications in a pnpm/Turborepo monorepo. Next.js App Router provides the application framework; Malalang provides the shared architecture and infrastructure around it.

> Status: architecture transition in progress. The current repository still contains an experimental custom framework foundation. The new platform implementation is being introduced incrementally.

## Product direction

- **Applications:** independently deployable `apps/client` and `apps/admin` Next.js applications.
- **Shared contracts:** Zod schemas, inferred types, action results and environment validation.
- **Database:** centralized provider package with generated types, read-only Queries and write-only Mutations.
- **Security:** server-side sessions, explicit authorization guards, RLS and server-only secrets.
- **Tooling:** pnpm workspaces, catalog-managed dependencies, Turborepo, strict TypeScript and Biome.

The canonical architecture standards live in the private [malalang/architecture](https://github.com/malalang/architecture) repository. See [Platform Architecture](./docs/PLATFORM-ARCHITECTURE.md) and [ADR 0003](./docs/decisions/0003-nextjs-platform-direction.md).

## Monorepo layout

```text
apps/
  client/                 # Public/customer Next.js application
  admin/                  # Admin Next.js application
packages/
  contracts/              # Zod schemas and shared payload contracts
  supabase/               # Database clients, types, Queries, Mutations, auth/session
  config/                 # Biome, Next.js, Tailwind and TypeScript config
  shared/                 # Optional framework-agnostic utilities
  ai/                     # Optional shared AI integrations
docs/
```

Optional packages are introduced only when they have a real use case. Admin UI components remain locally owned by `apps/admin` unless a proven cross-app need justifies a shared package.

## Engineering rules

- Next.js Server Components by default; Client Components only for browser interaction.
- Database reads and writes go through the centralized provider package.
- Privileged writes require server-side authorization before execution.
- Zod validates untrusted inputs; TypeScript types are inferred from schemas.
- Package APIs use explicit export allowlists; no barrel-only `index.ts` files.
- Dependency versions are managed through pnpm catalogs.
- Biome is the only formatter/linter; do not add ESLint or Prettier.
- Do not claim a change is validated until its checks have actually run.

## Development

The workspace is in transition. Use the scripts and package instructions in the current root manifests; the target scripts and app commands will be finalized as the monorepo foundation lands.
