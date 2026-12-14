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

## Principles
1. TypeScript-first public APIs.
2. Clear server/browser boundaries.
3. Deterministic file-based routing.
4. Small packages with explicit contracts.
5. Replaceable bundler and deployment adapters.
6. Security-first handling of secrets and server-only modules.

## Current scope
The first milestone establishes config contracts, route matching, Vite route discovery and CLI scaffolding. SSR, API routes, streaming, caching and server actions are not yet implemented.

MIT licensed. See [LICENSE](./LICENSE).
