# ADR 0007: Retire the legacy Vite runtime and CLI

- **Status:** Accepted
- **Date:** 2026-12-29
- **Decision owners:** Malalang maintainers

## Context

Malalang's product direction is a TypeScript-first full-stack application platform built on Next.js. The supported application workflow is implemented by `@malalang/platform-cli`, with Next.js templates and independently deployable applications under `apps/*`.

The repository still contained an earlier custom-runtime implementation:
- `@malalang/cli`, which depended on Vite.
- `@malalang/vite`, the Vite adapter.
- `@malalang/core`, `@malalang/router`, and `@malalang/server`, which formed the old runtime dependency chain.

These packages were excluded from the active pnpm workspace, were not used by the root `pnpm malalang` command, and had no references from the active workspace code. Keeping them in the repository made the supported CLI and framework direction unclear.

## Decision

1. Retire and remove the legacy packages `packages/cli`, `packages/vite`, `packages/core`, `packages/router`, and `packages/server`.
2. Keep `packages/platform-cli` as the only official application-management CLI.
3. Keep the platform based on Next.js; do not reintroduce a parallel Vite application runtime.
4. Keep `packages/create-malalang` separate as the standalone project generator. Its workspace integration and release workflow are handled independently.
5. Do not change the active apps, Supabase integration, contracts, workspace configuration, or deployment setup as part of this retirement.

## Consequences

- The repository no longer contains a Vite-based Malalang CLI or custom runtime package chain.
- The root `pnpm malalang` command continues to invoke `@malalang/platform-cli`.
- The existing Next.js platform architecture and application-management ADR remain authoritative.
- Future CLI work must extend `packages/platform-cli` rather than recreate the retired Vite CLI.
