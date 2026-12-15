# Malalang vs Next.js Canary — Architecture Assessment

**Assessment date:** 2026-12-14  
**Reference:** `vercel/next.js` `canary` (moving upstream branch)  
**Local framework baseline:** `malalang/malalang-framework` `main`  
**Engineering standard:** `malalang/architecture` `main`

This is an architectural comparison, not a claim of feature parity. Next.js is a mature framework with a large compiler, runtime, protocol, and adapter ecosystem. Malalang is an early framework foundation and should adopt the useful architectural principles without copying Next.js internals or promising parity prematurely.

## Implementation progress — SSR foundation (2026-12-15)

The follow-up implementation is being developed in [PR #1](https://github.com/malalang/malalang-framework/pull/1), on `feat/react-ssr-foundation`. The branch now contains:

- A shared React page-rendering primitive with root-to-leaf nested layout composition.
- Development SSR middleware using Vite's SSR module loader and the existing file-system route manifest.
- A unified virtual production entry that exports page and API route manifests.
- Production HTML rendering for matched page routes, including dynamic params and search params.
- A generated browser entry that hydrates the server markup and passes URL search params to page components.
- Unit and server integration tests for the renderer and development/production SSR paths.

This is implementation progress, not a validated release. GitHub Actions currently terminates the validation job before assigning a runner (runner ID 0, zero executed steps), so build, typecheck, and tests have not run in CI. The PR remains draft; do not treat SSR as complete until CI and a generated-app production/hydration integration test pass.


## Implementation progress — streaming and module boundaries (2026-12-15)

The SSR foundation has been extended on `feat/react-ssr-foundation`:

- React's Node streaming renderer is exposed as `renderPageToPipeableStream`.
- The production HTML server now streams the rendered application shell into the document instead of buffering the complete page with `renderToString`.
- The Vite integration validates application modules marked with `"use client"` and rejects direct imports of Node.js builtins, `server-only`, and `@malalang/server` (including subpaths).
- Production builds walk static and dynamic dependencies reachable from each client boundary and reject transitive Node.js builtin and server-only package dependencies, including re-export chains.
- The unsupported `"use server"` directive is rejected with an explicit message rather than silently implying Server Actions support.
- Boundary parsing and streaming behavior have dedicated unit tests.

The build-time graph walk now follows static imports, re-exports, and dynamic imports from client boundary entries, with cycle protection. It is an initial dependency-safety check, not a complete compiler-enforced client/server build graph: it does not yet emit separate server/client reference manifests, transform client references, or implement Flight. The framework does not yet implement the React Flight protocol, Server Component serialization, client-reference manifests, Server Actions, route segment cache, prefetch protocol, static prerendering, or revalidation. Those remain explicit future milestones. The implementation still requires a successful full CI run and generated-app end-to-end validation before it can be considered stable.

## Implementation decision — React Server Components runtime (2026-12-15)

The next RSC implementation will use `@vitejs/plugin-rsc` as the initial Vite integration, behind Malalang-owned routing and runtime contracts. This avoids attempting to recreate React Flight or treating the existing client-reference metadata manifest as an RSC implementation.

The decision, compatibility policy, three-environment topology, migration plan, and end-to-end acceptance criteria are recorded in [ADR 0002](./decisions/0002-react-server-components-runtime.md).

Important compatibility constraint: React's framework-author APIs for RSC do not follow semver between React 19 minor versions. React, React DOM, and the RSC integration must therefore be pinned and tested as one exact compatibility set. No RSC runtime dependency has been enabled yet; the next code milestone is a minimal Vite compatibility spike and a generated-app end-to-end proof before replacing the existing SSR path.

## Implementation progress — isolated React Flight compatibility spike (2026-12-15)

An isolated workspace package, `packages/rsc-spike`, now exercises the official Vite RSC integration without changing the existing production framework runtime.

Pinned spike compatibility set:

- Vite `8.4.2`
- React and React DOM `19.3.1`
- `@vitejs/plugin-rsc` `0.5.41`
- `@vitejs/plugin-react` `6.3.1`

The spike includes:
- Separate Vite `rsc`, `ssr`, and `client` build environments.
- A server entry that renders a React tree with `renderToReadableStream` into an actual Flight stream.
- A `"use client"` counter component, decoded through the plugin's client-reference machinery.
- SSR Flight decoding with `createFromReadableStream` and HTML streaming with React DOM.
- Browser Flight decoding and `hydrateRoot`.
- Node development smoke tests for both document HTML and the `text/x-component` Flight endpoint.
- A Playwright Chromium test that clicks the hydrated client component.
- CI steps to install Chromium and execute the browser test.

The spike deliberately uses Vite `8.4.2` while the current framework packages still target Vite `6.x`. This exposed an explicit production integration prerequisite: upgrade and validate the framework's Vite peer/dependency range before adopting the RSC plugin in `@malalang/vite` and the CLI. Do not treat the spike as a completed framework integration.

The tests have been added to CI but have not yet been observed passing. The CI runner-assignment issue remains a validation blocker. Server Functions remain disabled.

## 1. Current Malalang baseline

The framework currently has these packages:

- `@malalang/core`: configuration and shared framework contracts.
- `@malalang/router`: route normalization, pattern matching, parameter extraction, and route ordering.
- `@malalang/vite`: filesystem discovery, virtual page/API modules, and HMR invalidation.
- `@malalang/server`: Node HTTP API runtime and production static-file server.
- `@malalang/cli`: `dev`, `build`, `start`, and `info`.
- `create-malalang`: starter generator.

Implemented foundations include static/dynamic/catch-all route matching, nested layout discovery/composition in the generated client, API method dispatch, request-body limits, separate client/API production builds, and static client hosting.

The current production server renders no application HTML. Application routes fall through to static `index.html` SPA fallback. The production server manifest currently contains API handlers only. There is no proven server-rendered page pipeline, React hydration contract, RSC protocol, static prerenderer, streaming renderer, or framework cache/revalidation runtime.

The current toolchain is Vite + TypeScript + Turborepo. Vite is an integration, not yet a fully replaceable compiler abstraction: the CLI and plugin directly depend on Vite APIs.

## 2. Next.js Canary architecture patterns worth learning from

The canary repository is organized around several coordinated subsystems rather than a single router or server package:

1. **Application compiler and build orchestration** — route discovery, compilation for multiple environments, static analysis, prerendering, manifests, and output tracing.
2. **App Router and route tree** — filesystem conventions produce a structured loader tree with nested layouts, pages, route handlers, metadata, loading/error boundaries, and segment configuration.
3. **Server rendering pipeline** — server component tree construction, HTML rendering, metadata/style/script insertion, streaming, and response lifecycle.
4. **React Server Components protocol** — Flight payloads and client/server module manifests support server-driven navigation and client component references. This is substantially more than ordinary React SSR.
5. **Client navigation runtime** — router state, segment cache, prefetching, navigation/refresh reducers, and reconciliation preserve shared layouts and client state.
6. **Request/runtime layer** — request context, route handlers, proxy/middleware integration, cookies/headers, error handling, and deployment/runtime adapters.
7. **Cache and revalidation model** — route and data cache semantics, tags/paths, invalidation, static shells, and dynamic request-time work.
8. **Bundler integration** — a unified graph across client and server environments, incremental compilation, lazy work, and persistent filesystem cache. Turbopack is deeply integrated rather than a thin command wrapper.

Important upstream references:
- `packages/next/src/build/index.ts` — build orchestration.
- `packages/next/src/server/app-render/` — App Router rendering, component-tree construction, streaming, metadata, and Flight handling.
- `packages/next/src/server/route-modules/` — route-kind-specific runtime modules.
- `packages/next/src/client/components/router-reducer/` — client navigation state and transitions.
- `packages/next/src/build/webpack/plugins/flight-manifest-plugin.ts` — client/server module mapping for the Flight protocol.
- Canary docs on build phases and route classification describe discovery, compilation, static analysis, prerendering, and output manifests.

## 3. Capability comparison

| Capability | Next.js Canary | Malalang current state | Gap / decision |
|---|---|---|---|
| File-system routing | App Router + Pages Router, route groups and many conventions | Basic page/layout/API file discovery | Keep the convention surface intentionally small; add route groups, metadata and boundaries only with tests |
| Dynamic routes | Static, dynamic, optional/catch-all and typed route integration | Static, dynamic and catch-all matching | Add optional catch-all and edge-case validation later |
| Layouts | Nested layouts, templates, parallel/intercepting routes | Nested layout discovery/composition | Formalize shared layout contract for server and browser |
| Rendering | RSC, SSR, prerendering, streaming, PPR | Client-rendered SPA fallback | Highest priority: HTML SSR and hydration |
| Client navigation | Flight-based segment navigation, cache, prefetch | Basic client navigation in starter | Need a route-aware navigation protocol and error/loading states |
| API routes | Route handlers with request context and runtime integration | Node Web Request/Response handlers and method dispatch | Add request-scoped context, middleware lifecycle, and deployment-independent contracts |
| Server/client boundary | Compiler-enforced client/server module graph | No reliable boundary enforcement yet | Must exist before server-only modules are considered safe |
| Build | Multi-phase build, manifests, prerendering, output tracing | Vite client build + API-only SSR bundle | Build a manifest-driven multi-target pipeline |
| Caching | Data/route caches, tags, revalidation, ISR/PPR | Not implemented | Design cache contracts after SSR and request context |
| Streaming | React Suspense streaming and partial prerendering | Not implemented | Implement after non-streaming SSR is stable |
| Bundler | Turbopack unified incremental graph (Webpack alternative) | Vite integration | Keep bundler behind interfaces; do not build a compiler prematurely |
| Deployment | Node, serverless, edge and adapters | Node runtime only | Node correctness first, then adapter contracts |

## 4. Rules adopted from malalang/architecture

The architecture repository is primarily a blueprint for Malalang-managed product monorepos, not a direct framework implementation specification. Apply its engineering rules where they fit the framework; do not blindly import Next.js- or Supabase-specific conventions into the framework engine.

Adopt now:
- Strict TypeScript and explicit package boundaries.
- Explicit `package.json` export allowlists; no barrel files created solely to re-export modules.
- Centralized dependency versions through the pnpm catalog.
- Required root scripts: `typecheck`, `lint`, `lint:fix`, `format`, `build`, `clean`, and tests.
- Biome as the single formatter/linter; no ESLint or Prettier.
- camelCase for application data, API payloads, options, and public contracts.
- Runtime validation at trust boundaries; never silence errors with `as unknown as`.
- Clear ownership: generated/build artifacts are not source; server-only modules must not enter browser output.
- A capability is not complete until public behavior is tested. Separate code committed, checks passed, and deployment/runtime verified.

Adapt rather than copy:
- `packages/contracts` is appropriate for shared application payload contracts when Malalang applications need it; framework-internal contracts should remain owned by the package that defines the runtime boundary.
- Zod should validate untrusted config/request inputs, not every internal UI or compiler type.
- Supabase `Queries/Mutations`, `requireAdminUser()`, Next.js Server Actions, `proxy.ts`, and Vercel project-per-app rules are product-stack standards, not requirements for the framework's generic Node runtime.
- Server-first product-app guidance informs the framework's rendering direction, but the framework must provide its own documented server/client component model.

## 5. Architecture decisions for Malalang

### A. Build around manifests and stable contracts

Filesystem discovery should produce a typed application manifest. The manifest becomes the shared input to development, production build, server runtime, client navigation, and diagnostics. Avoid separate, independently-derived route tables for each environment.

The manifest should describe page routes, API routes, layouts, route parameters, client entrypoints, server entrypoints, assets, and route metadata. Keep generated manifests deterministic and versioned.

### B. Establish a real server rendering boundary

The next milestone is ordinary React SSR and hydration, not RSC.

- Build page and layout modules into a server application entry, separate from API handlers.
- Resolve the request URL through the shared router and pass decoded params to the page contract.
- Compose root-to-leaf layouts on the server.
- Render HTML with React DOM Server and return a complete document shell with asset references.
- Hydrate the same route in the browser using the same route manifest and props.
- Ensure server-only dependencies are excluded from client bundles.
- Keep the existing SPA fallback only as an explicit opt-in fallback, not the default for a successfully matched page route.

Do not call this React Server Components. RSC requires a Flight protocol, server/client module graph, reference manifests, and client navigation integration.

### C. Make the request lifecycle explicit

Introduce a framework-owned request context contract before middleware, server actions, or cache APIs. It should define request, response, URL, route params, environment/runtime capabilities, and cancellation. Avoid leaking Node-specific request types into shared routing or handler contracts.

### D. Evolve build orchestration in stages

1. Shared route/application manifest.
2. Server page/layout bundle and client hydration bundle.
3. Production HTML SSR.
4. Dev SSR through Vite's SSR module loader using the same renderer contract.
5. Streaming and Suspense.
6. Static prerendering and route classification.
7. Cache/revalidation.
8. Server actions and progressively enhanced forms.
9. Optional RSC/Flight architecture only after a separate design and feasibility review.

### E. Keep adapters replaceable

The router, manifest, renderer, and request lifecycle should not import Vite or Node-specific APIs. Vite and Node belong in adapters. This gives Malalang a path to alternative bundlers and runtimes without prematurely implementing them.

## 6. Immediate engineering gaps to close

- Add a pnpm dependency catalog and migrate shared versions out of individual manifests.
- Add Biome configuration and required lint/format scripts.
- Add root and package `typecheck`, `test`, and `clean` task consistency.
- Verify every package export map is explicit and points to a real public entrypoint.
- Add an architecture/ADR record for SSR, hydration, route manifest, and request context before expanding features.
- Replace the API-only production server manifest with a versioned application manifest when page SSR lands.
- Add production fixture tests that build a generated app, start the production server, and assert HTML, hydration assets, API behavior, 404s, and dynamic route params.
- Add CI runner diagnostics and require successful CI before calling a change validated.

## 7. Non-goals for this phase

Do not attempt to clone Next.js wholesale. Do not implement RSC, PPR, ISR, server actions, edge runtime, image optimization, or a new compiler in the same milestone. First prove that one route can be discovered, rendered to HTML in development and production, hydrated without mismatch, and served safely with nested layouts and dynamic params.

## 8. Definition of done for the next milestone

A generated fixture application must demonstrate all of the following in automated integration tests:

- A static page returns meaningful server-rendered HTML before JavaScript executes.
- A dynamic page receives decoded route params on the server and in the browser.
- Root and nested layouts render in deterministic order.
- Client hydration attaches to the server markup without replacing the document or producing recoverable hydration errors.
- Page and layout code required only on the server is absent from client chunks.
- API routes continue to work and remain isolated from page routing.
- Missing application routes return a real 404 rather than silently returning the SPA shell.
- Production `build` followed by `start` works from the generated output directory.

Until these checks pass, SSR/hydration remains in progress.


## Implementation progress — client-reference manifest foundation (2026-12-15)

The client/server build pipeline now has an explicit browser-reference metadata contract:

- The browser build identifies modules marked with `"use client"` and maps each emitted module to its owning JavaScript chunk.
- Each module record includes its exported names, static chunk dependency chain, associated CSS, and emitted assets.
- The client build emits `malalang-client-references.json` as a versioned, deterministic manifest. The server virtual entry imports and exports that same manifest, and the CLI validates its schema both when reading the browser build output and when starting the production server.
- The CLI reads that manifest between the browser and server builds and injects it into the server build's virtual application entry as `clientReferences`.
- Unit tests cover chunk mapping, export names, CSS/assets, and missing client output.

This is reference metadata only. It does not yet replace client component imports with React client references, produce a Flight payload, or implement the React Server Components protocol. The next step is to consume the manifest in a deliberate client-reference transform and define the Flight transport contract. Build/typecheck/test validation remains blocked by GitHub Actions runner assignment; this new code has not yet been executed by CI.
