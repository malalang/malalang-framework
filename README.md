# Malalang

**Malalang is a TypeScript-first full-stack application platform built on Next.js.**

It provides a consistent monorepo foundation for building and operating business applications. Next.js is the application framework; Malalang owns the shared architecture, contracts, data-access conventions, security boundaries, and developer tooling.

## Workspace

- `apps/client` — customer-facing application.
- `apps/admin` — independently deployable administration application. Its dashboard is the root route (`/`), not nested under an `/admin` URL.
- `packages/contracts` — shared Zod schemas, inferred types, action results, and environment validation.
- `packages/config/typescript` — shared strict TypeScript configurations.
- `packages/*` — shared platform packages introduced only when they have a clear responsibility.

The repository still contains the original custom-runtime packages. They are retained as historical/experimental work during migration and are not the production application framework.

## Technology

- Next.js App Router and React Server Components.
- TypeScript, pnpm workspaces, and Turborepo.
- Zod for runtime validation and shared contracts.
- Biome for formatting and linting.
- Centralized data access and server-side authorization as platform standards.

## Development

Requirements: Node.js 20.9+ and pnpm 10.

```bash
pnpm install
pnpm dev
```

Run checks:

```bash
pnpm lint
pnpm typecheck
pnpm build
pnpm test
```

The client and admin apps can be started independently with `pnpm --filter @malalang/client dev` and `pnpm --filter @malalang/admin dev`.

## Deployment

Deploy `apps/client` and `apps/admin` as separate Vercel projects, each with its respective root directory and environment variables.

## Architecture standards

The implementation follows the private `malalang/architecture` standards repository. See [Platform Architecture](docs/PLATFORM-ARCHITECTURE.md) and [ADR 0003](docs/decisions/0003-nextjs-platform-direction.md).

## Migration status

The Next.js workspace and initial client/admin shells are being established incrementally. Existing custom runtime code is not being merged into the new application architecture. This migration remains in progress until the applications, contracts, data access, authentication, authorization, and deployment checks are implemented and validated.
