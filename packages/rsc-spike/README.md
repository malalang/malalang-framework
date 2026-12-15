# Malalang RSC compatibility spike

This isolated workspace package tests the real React Server Components pipeline before it is wired into the production framework runtime.

## Pinned compatibility set

- Vite: `8.4.2`
- React / React DOM: `19.3.1`
- `@vitejs/plugin-rsc`: `0.5.41`
- `@vitejs/plugin-react`: `6.3.1`

These versions are intentionally exact. Do not update one independently; verify the complete matrix together.

## What this proves

1. Vite creates the plugin's `rsc`, `ssr`, and `client` environments.
2. A server entry renders a React tree to a real Flight stream.
3. A client component marked with `"use client"` crosses the RSC boundary.
4. The SSR environment decodes Flight and produces streamed HTML.
5. The browser entry decodes the Flight response and hydrates the HTML.
6. A development smoke test checks both HTML and the Flight endpoint.

The `_.rsc` URL suffix is only a spike protocol. It is not yet Malalang's public routing contract.

## Run

From the repository root:

```sh
pnpm install
pnpm --filter @malalang/rsc-compatibility-spike build
pnpm --filter @malalang/rsc-compatibility-spike typecheck
pnpm --filter @malalang/rsc-compatibility-spike test
pnpm --filter @malalang/rsc-compatibility-spike dev
```

This package does not enable Server Functions or change the existing production SSR server. Those changes require a separate security and runtime integration milestone.
