# Malalang Framework

**A TypeScript-first, full-stack React framework with its own framework engine.**

Malalang owns application conventions, file-system routing, development orchestration, server runtime contracts, CLI and deployment adapters. React is the UI foundation; Vite is the initial development/build integration behind a replaceable boundary.

> Status: early development (0.1.0). This is an experimental foundation, not a production-ready Next.js replacement.

## Requirements
- Node.js 20+
- pnpm 10+

## Development
```bash
pnpm install
pnpm build
pnpm typecheck
pnpm test
```

For a generated application, run `pnpm malalang build` and then `pnpm malalang start` (after installing the published or locally linked Malalang packages).

## Principles
1. TypeScript-first public APIs.
2. Clear server/browser boundaries.
3. Deterministic file-based routing.
4. Small packages with explicit contracts.
5. Replaceable bundler and deployment adapters.
6. Security-first handling of secrets and server-only modules.

## Current scope
The current foundation includes static, dynamic and catch-all file-system routes, deterministic route precedence, route parameters, nested `layout.tsx` composition, client-side link navigation, Vite hot-module invalidation, a basic project generator and an explicit-route Node HTTP API runtime (`@malalang/server`) with method dispatch, request parsing and body-size limits. The development server discovers `src/app/api/**/route.ts` files and dispatches them through the Node runtime. `malalang build` now creates separate client and API-server outputs, and `malalang start` serves the built client and API routes from one Node HTTP server. The generator depends on Malalang packages being published to a package registry or linked locally. SSR, streaming, caching and server actions are not yet implemented.

MIT licensed. See [LICENSE](./LICENSE).
