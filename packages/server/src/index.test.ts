import { afterEach, beforeEach, describe, expect, it } from "vitest";
import type { AddressInfo } from "node:net";
import type { Server } from "node:http";
import { createNodeServer, type ApiRouteDefinition } from "./index.js";

let server: Server | undefined;
let baseUrl = "";

async function start(routes: ApiRouteDefinition[], bodyLimit?: number): Promise<void> {
  const current = createNodeServer({ routes, bodyLimit });
  server = current;
  await new Promise<void>((resolve, reject) => {
    current.once("error", reject);
    current.listen(0, "127.0.0.1", resolve);
  });
  const address = current.address() as AddressInfo;
  baseUrl = `http://127.0.0.1:${address.port}`;
}

beforeEach(() => {
  baseUrl = "";
});

afterEach(async () => {
  const current = server;
  if (current?.listening) {
    await new Promise<void>((resolve, reject) => {
      current.close((error) => error ? reject(error) : resolve());
    });
  }
});

describe("createNodeServer", () => {
  it("dispatches GET requests and passes dynamic route parameters", async () => {
    await start([{
      path: "/api/hello/:name",
      id: "hello",
      methods: {
        GET: (_request, { params }) => Response.json({ greeting: `Hello ${params.name}` })
      }
    }]);

    const response = await fetch(`${baseUrl}/api/hello/Ntsako`);
    expect(response.status).toBe(200);
    expect(await response.json()).toEqual({ greeting: "Hello Ntsako" });
  });

  it("returns a JSON 404 for unknown paths", async () => {
    await start([]);
    const response = await fetch(`${baseUrl}/not-found`);
    expect(response.status).toBe(404);
    expect(await response.json()).toEqual({ error: "Not Found" });
  });

  it("returns 405 and an Allow header for unsupported methods", async () => {
    await start([{
      path: "/api/items",
      id: "items",
      methods: { GET: () => Response.json({ items: [] }) }
    }]);

    const response = await fetch(`${baseUrl}/api/items`, { method: "POST" });
    expect(response.status).toBe(405);
    expect(response.headers.get("allow")).toContain("GET");
    expect(response.headers.get("allow")).toContain("HEAD");
    expect(response.headers.get("allow")).toContain("OPTIONS");
  });

  it("automatically answers OPTIONS requests", async () => {
    await start([{
      path: "/api/items",
      id: "items",
      methods: { GET: () => Response.json([]), POST: () => Response.json({ created: true }) }
    }]);

    const response = await fetch(`${baseUrl}/api/items`, { method: "OPTIONS" });
    expect(response.status).toBe(204);
    expect(response.headers.get("allow")).toContain("POST");
  });

  it("parses request bodies for route handlers", async () => {
    await start([{
      path: "/api/echo",
      id: "echo",
      methods: {
        POST: async (request) => Response.json(await request.json())
      }
    }]);

    const response = await fetch(`${baseUrl}/api/echo`, {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ message: "hello" })
    });
    expect(await response.json()).toEqual({ message: "hello" });
  });

  it("rejects request bodies over the configured limit", async () => {
    await start([{
      path: "/api/echo",
      id: "echo",
      methods: { POST: async (request) => Response.json(await request.text()) }
    }], 4);

    const response = await fetch(`${baseUrl}/api/echo`, { method: "POST", body: "too large" });
    expect(response.status).toBe(413);
    expect(await response.json()).toEqual({ error: "Payload Too Large" });
  });

  it("uses GET handlers for HEAD without sending a body", async () => {
    await start([{
      path: "/api/status",
      id: "status",
      methods: { GET: () => Response.json({ ok: true }) }
    }]);

    const response = await fetch(`${baseUrl}/api/status`, { method: "HEAD" });
    expect(response.status).toBe(200);
    expect(await response.text()).toBe("");
  });
});
