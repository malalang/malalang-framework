# ADR 0003: Build the Malalang application platform on Next.js

- **Status:** Accepted
- **Date:** 2026-12-15
- **Decision owners:** Malalang project

## Context

The initial project direction was to create a TypeScript-first React framework with a custom routing, rendering, server and build engine. That work required recreating substantial capabilities already supplied by Next.js, including SSR, hydration, React Server Components, Flight manifests, client navigation, streaming and build orchestration.

The private `malalang/architecture` repository already defines the intended standards for full-stack product monorepos: separate client/admin Next.js applications, centralized contracts and database packages, server-first rendering, Zod validation, explicit package exports, strict TypeScript, pnpm catalogs, Turborepo and Biome.

## Decision

The primary objective is changed. Malalang will be a reusable full-stack application platform built on top of Next.js, not a Next.js competitor.

Next.js App Router is the application framework. Malalang owns the monorepo architecture, shared contracts, database access, authentication/session integration, authorization policy, configuration, tooling and reusable application services.

The repository will contain independently deployable `apps/client` and `apps/admin` Next.js applications, plus narrowly scoped packages under `packages/*`.

The `malalang/architecture` blueprints are normative. In particular:
- Full-stack blueprint: repository structure, Next.js conventions, contracts, configuration and quality gates.
- Backend blueprint: database access, Queries/Mutations, auth guards, storage and revalidation.
- Frontend blueprint: design tokens, admin UI grammar and component specifications.

## Consequences

### Positive
- Reuse a mature, supported React framework instead of maintaining a competing renderer and compiler.
- Focus engineering effort on database, auth, authorization, contracts and repeatable app architecture.
- Keep client and admin apps independently deployable while sharing reviewed infrastructure.
- Reduce framework maintenance and compatibility risk.

### Trade-offs
- Malalang depends on Next.js APIs and release compatibility.
- Shared packages must respect Next.js server/client and package export boundaries.
- The monorepo must not become a dumping ground: packages require clear ownership and consumers.

## Migration policy

- Preserve existing custom framework work as research/history; it is no longer on the production critical path.
- Do not merge the custom SSR/RSC implementation into the new platform direction.
- Build the new workspace incrementally on a dedicated branch.
- Do not delete existing packages or close historical work until the new architecture is documented and the migration plan is reviewed.
- Validate each stage with a frozen-lockfile install, Biome, TypeScript, tests and app production builds.

## Rejected alternatives

1. Continue implementing a custom Next.js-style framework: rejected because it duplicates mature infrastructure and delays the product platform.
2. Build one Next.js app containing both public and admin experiences: rejected because the architecture calls for independently deployable apps with separate route trees and deployment boundaries.
3. Duplicate database/auth logic in each app: rejected because it creates inconsistent security and data access patterns.
