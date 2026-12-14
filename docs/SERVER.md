# Node HTTP API runtime

The `@malalang/server` package provides a small Node.js HTTP adapter for explicit API route definitions. It uses the Web `Request` and `Response` APIs inside handlers and the shared Malalang router for URL matching.

## Example

```ts
import { createNodeServer } from "@malalang/server";

const server = createNodeServer({
  bodyLimit: 1_048_576,
  routes: [
    {
      id: "hello",
      path: "/api/hello/:name",
      methods: {
        GET(_request, { params }) {
          return Response.json({ message: `Hello ${params.name}` });
        }
      }
    },
    {
      id: "echo",
      path: "/api/echo",
      methods: {
        POST: async (request) => Response.json(await request.json())
      }
    }
  ]
});

server.listen(3001, "127.0.0.1");
```

## Runtime behavior

- Static, dynamic and catch-all paths use the shared router.
- Handlers receive a standard `Request` and decoded route parameters.
- Handlers return a standard `Response`.
- Unknown paths return JSON `404` responses.
- Unsupported methods return `405` with an `Allow` header.
- `OPTIONS` is answered automatically when no explicit handler exists.
- `HEAD` falls back to the matching `GET` handler and suppresses the body.
- Request bodies are limited to 1 MiB by default; configure `bodyLimit` to change this.
- Unexpected handler errors return a generic JSON `500`; use `onError` for server-side reporting.

## Current boundary

The server package accepts explicit route tables. The Vite plugin discovers `src/app/api/**/route.ts` files in development and production builds. `malalang build` writes the client to `.malalang/client` and a bundled API route manifest to `.malalang/server/server.mjs`. `malalang start` imports that manifest and serves API handlers alongside static client files. Do not treat the adapter as a complete production deployment runtime yet.


## Production commands

After dependencies are installed in an application:

```bash
pnpm malalang build
pnpm malalang start
```

The production server uses the configured `server.host` and `server.port`. Override the port with `pnpm malalang start -- --port 4000`. Browser routes that do not map to a static asset fall back to the built `index.html`; missing asset paths and unknown `/api` paths return 404 responses.
