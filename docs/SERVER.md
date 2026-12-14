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

The server package accepts explicit route tables. The Vite development plugin now discovers `src/app/api/**/route.ts` files and dispatches them through this runtime during `malalang dev`. Production API route bundling and `malalang start` integration remain in progress. Do not treat the adapter as a complete production deployment runtime yet.
