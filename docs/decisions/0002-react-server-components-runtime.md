# ADR 0002: React Server Components runtime integration

- **Status:** Compatibility spike implemented; production adoption is gated
- **Date:** 2026-12-15
- **Owners:** Malalang framework maintainers

## Context

Malalang currently has ordinary React SSR and hydration, direct and transitive client-boundary checks, and a generated browser-to-server client-reference metadata manifest. It does not yet transform client modules into React references, serialize Server Component trees, decode Flight streams, or implement RSC navigation.

Implementing the Flight wire protocol inside Malalang would duplicate a substantial React runtime and create a long-term compatibility burden. The existing metadata manifest is not a substitute for React's client-reference transform or runtime loader.

React documents that the public Server Component model is stable in React 19, but the underlying APIs used by framework and bundler authors do not follow semver between React 19 minor versions. React recommends pinning an exact React version or using Canary when implementing RSC infrastructure.

## Decision

Use **`@vitejs/plugin-rsc` as the initial Vite RSC compiler/runtime integration**, behind Malalang-owned route, request, response, and CLI contracts. A separate workspace package now contains a pinned compatibility spike using Vite `8.4.2`, React/React DOM `19.3.1`, `@vitejs/plugin-rsc` `0.5.41`, and `@vitejs/plugin-react` `6.3.1`.

The plugin provides the currently missing infrastructure:

- RSC-aware Vite environments for `rsc`, `ssr`, and `client`.
- Client/server module transforms and generated module manifests.
- Flight serialization and deserialization entry points.
- Client reference loading in the server-rendering and browser environments.
- Server-function protocol primitives, which Malalang will not expose until its own security and authorization contract is designed.

Malalang remains responsible for filesystem route discovery, route/layout composition, request dispatch, HTTP semantics, configuration, CLI orchestration, and the public application conventions.

The integration must be isolated in the Vite adapter. The server package must not import Vite plugin internals, and application code must not depend directly on plugin-specific runtime helpers.

## Version and compatibility policy

1. Pin `react` and `react-dom` to the same exact version for every RSC-enabled framework release.
2. Pin `@vitejs/plugin-rsc` to an exact tested version; do not use a floating range for this framework-internal dependency.
3. Verify the plugin's supported Vite range against Malalang's Vite peer range before enabling it. Vite's Environment API and the plugin's development/production behavior must both be covered by integration tests.
4. Treat a React minor-version upgrade as an RSC compatibility change: update the pins together and run the complete RSC test matrix before release.
5. Do not import `react-server-dom-webpack` directly or build a second Flight implementation. If the selected plugin version requires a particular React runtime package, pin and test that complete set as one compatibility unit.

## Runtime topology

The framework will use three explicit build/runtime environments:

- **RSC environment:** loads application Server Components under React's `react-server` export condition, resolves client references, and serializes the component tree to a Flight stream.
- **SSR environment:** decodes the Flight stream into a React tree and renders the initial HTML response.
- **Client environment:** decodes the initial Flight payload, hydrates the HTML, and requests new Flight payloads for client navigation.

The route manifest remains framework-owned and is consumed by the RSC request handler. A normal document request produces HTML plus the initial Flight payload required for hydration. An RSC navigation request produces a Flight response using a documented Malalang content type and request convention. The exact URL/header convention must be finalized with the route protocol implementation and tests, not inferred from the Vite plugin's demo URL suffix.

The existing production server must be extended to dispatch these request types without buffering streams, losing abort signals, or confusing RSC responses with static-file fallback.

## Migration of existing work

- Keep the current ordinary SSR path as a fallback while the RSC path is developed.
- Treat `malalang-client-references.json` as transitional metadata. Once the plugin-generated reference manifests are consumed end-to-end, remove the duplicate manifest and validator rather than maintaining two competing sources of truth.
- Keep current module-boundary checks until equivalent or stronger plugin validation is proven in both development and production. Avoid duplicate diagnostics only after parity is demonstrated.
- Do not interpret `"use server"` as a Server Component marker. It denotes Server Functions; Server Components are the default component environment.

## Explicit non-goals for the first RSC milestone

- Server Functions / Server Actions.
- Persistent cache, `use cache`, revalidation, or partial prerendering.
- Parallel/intercepting routes or a Next.js-compatible segment cache.
- Edge/runtime portability beyond the Node.js runtime already supported by Malalang.

## Acceptance criteria

The RSC integration is not complete until all of the following pass. The isolated spike is only the first compatibility proof; it is not yet a generated Malalang application or production server integration:

1. A generated Malalang app builds distinct RSC, SSR, and browser targets from the same route tree.
2. A Server Component can import a server-only module and render its result without that module entering the browser output.
3. A `"use client"` component is represented as a real React client reference, resolved by the server Flight renderer, and loaded by the browser decoder.
4. Nested layouts and dynamic route params work through both initial document requests and Flight navigation requests.
5. The initial HTML and embedded Flight payload hydrate without mismatch warnings.
6. A client-side navigation updates the route while preserving shared layout state.
7. Production build + production server + browser hydration are exercised in one end-to-end test.
8. React, React DOM, plugin, and Vite versions are pinned to the exact tested compatibility set.
9. The complete typecheck, unit, integration, and browser E2E suites pass in CI.

## Consequences

Malalang avoids owning the Flight protocol and gains a maintained Vite integration, at the cost of a deliberate dependency on Vite's environment model and unstable framework-level React APIs. Exact version pins and end-to-end compatibility tests are mandatory. The framework's public contracts remain Malalang-owned so the Vite integration can be replaced if upstream compatibility or maintenance changes.
