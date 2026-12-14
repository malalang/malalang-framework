# Malalang architecture

## Product definition
Malalang is a TypeScript-first full-stack React framework. React renders UI; Malalang owns the application model, route discovery, server/client boundaries, rendering orchestration, request lifecycle, CLI, plugins and deployment adapters.

## Layers
```
Developer experience: CLI | config | dev server | diagnostics | plugins
Framework orchestration: core | route manifest | compiler integration
Application capabilities: router | React rendering | server routes | cache
Runtime adapters: Node.js first | Vercel | Docker | future runtimes
```

## Packages
- `@malalang/core`: config schema, shared types and plugin contracts.
- `@malalang/router`: URL matching and route ordering.
- `@malalang/vite`: filesystem page/layout discovery and Vite virtual modules.
- `@malalang/server`: Node HTTP adapter for explicit API route definitions, method dispatch and Web Request/Response handlers.
- `@malalang/cli`: dev/build/start/info commands.
- `create-malalang`: project scaffolding.

Future packages: server, render, cache, compiler and deployment adapters.

## Conventions
- `src/app/page.tsx`: root page.
- `src/app/about/page.tsx`: static page.
- `src/app/posts/[slug]/page.tsx`: dynamic segment.
- `src/app/layout.tsx`: root layout; nested `layout.tsx` files wrap pages from root to leaf.
- `src/app/api/**/route.ts`: API endpoint convention, discovered by the Vite development server; production build/start integration remains in progress.

## Rendering roadmap
1. Client-side routing, route parameters, nested layouts and Vite integration (in progress).
2. Node request runtime and API handlers.
3. React SSR and hydration.
4. Static generation.
5. Streaming and Suspense.
6. Cache revalidation.

Do not claim SSR, SSG, ISR or server actions are implemented until covered by runtime and integration tests.

## Security
- Server-only modules must never enter browser bundles.
- Environment variables are server-only unless explicitly public-prefixed.
- API handlers validate input and methods.
- Production output must not expose secrets or server source maps by default.

Vite is the first integration. Malalang owns the plugin and application conventions; internal interfaces should permit a future bundler replacement.
