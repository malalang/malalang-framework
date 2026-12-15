import { mkdtemp, mkdir, readFile, rm, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import type { AddressInfo } from "node:net";
import type { Server } from "node:http";
import { createElement } from "react";
import { afterEach, beforeEach, describe, expect, it } from "vitest";
import { createNodeServer, createProductionServer, type ApiRouteDefinition, type RenderablePageRoute } from "./index.js";

let server: Server | undefined;
let baseUrl = "";
let staticDir = "";

async function listen(current: Server): Promise<void> {
  server = current;
  await new Promise<void>((resolve, reject) => { current.once("error", reject); current.listen(0, "127.0.0.1", resolve); });
  const address = current.address() as AddressInfo;
  baseUrl = `http://127.0.0.1:${address.port}`;
}

async function start(routes: ApiRouteDefinition[], bodyLimit?: number): Promise<void> {
  await listen(createNodeServer({ routes, bodyLimit }));
}

beforeEach(() => { baseUrl = ""; staticDir = ""; });
afterEach(async () => {
  const current = server; server = undefined;
  if (current?.listening) await new Promise<void>((resolve, reject) => current.close((error) => error ? reject(error) : resolve()));
  if (staticDir) await rm(staticDir, { recursive: true, force: true });
});

describe("createNodeServer", () => {
  it("dispatches GET requests and passes dynamic route parameters", async () => {
    await start([{ path: "/api/hello/:name", id: "hello", methods: { GET: (_request, { params }) => Response.json({ greeting: `Hello ${params.name}` }) } }]);
    const response = await fetch(`${baseUrl}/api/hello/Ntsako`);
    expect(response.status).toBe(200); expect(await response.json()).toEqual({ greeting: "Hello Ntsako" });
  });
  it("returns a JSON 404 for unknown paths", async () => {
    await start([]); const response = await fetch(`${baseUrl}/not-found`);
    expect(response.status).toBe(404); expect(await response.json()).toEqual({ error: "Not Found" });
  });
  it("returns 405 and an Allow header for unsupported methods", async () => {
    await start([{ path: "/api/items", id: "items", methods: { GET: () => Response.json({ items: [] }) } }]);
    const response = await fetch(`${baseUrl}/api/items`, { method: "POST" });
    expect(response.status).toBe(405); expect(response.headers.get("allow")).toContain("GET");
    expect(response.headers.get("allow")).toContain("HEAD"); expect(response.headers.get("allow")).toContain("OPTIONS");
  });
  it("automatically answers OPTIONS requests", async () => {
    await start([{ path: "/api/items", id: "items", methods: { GET: () => Response.json([]), POST: () => Response.json({ created: true }) } }]);
    const response = await fetch(`${baseUrl}/api/items`, { method: "OPTIONS" });
    expect(response.status).toBe(204); expect(response.headers.get("allow")).toContain("POST");
  });
  it("parses request bodies for route handlers", async () => {
    await start([{ path: "/api/echo", id: "echo", methods: { POST: async (request) => Response.json(await request.json()) } }]);
    const response = await fetch(`${baseUrl}/api/echo`, { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ message: "hello" }) });
    expect(await response.json()).toEqual({ message: "hello" });
  });
  it("rejects request bodies over the configured limit", async () => {
    await start([{ path: "/api/echo", id: "echo", methods: { POST: async (request) => Response.json(await request.text()) } }], 4);
    const response = await fetch(`${baseUrl}/api/echo`, { method: "POST", body: "too large" });
    expect(response.status).toBe(413); expect(await response.json()).toEqual({ error: "Payload Too Large" });
  });
  it("uses GET handlers for HEAD without sending a body", async () => {
    await start([{ path: "/api/status", id: "status", methods: { GET: () => Response.json({ ok: true }) } }]);
    const response = await fetch(`${baseUrl}/api/status`, { method: "HEAD" });
    expect(response.status).toBe(200); expect(await response.text()).toBe("");
  });
});

describe("createProductionServer", () => {
  it("serves built assets and falls back to index.html for application routes", async () => {
    staticDir = await mkdtemp(join(tmpdir(), "malalang-static-"));
    await writeFile(join(staticDir, "index.html"), "<main>Malalang app</main>");
    await writeFile(join(staticDir, "app.js"), "console.log(1)");
    await listen(createProductionServer({ routes: [], staticDir }));
    const page = await fetch(`${baseUrl}/dashboard/settings`, { headers: { accept: "text/html" } });
    expect(page.status).toBe(200); expect(await page.text()).toContain("Malalang app");
    const asset = await fetch(`${baseUrl}/app.js`);
    expect(asset.status).toBe(200); expect(asset.headers.get("content-type")).toContain("text/javascript");
  });
  it("dispatches API routes without falling back to the client app", async () => {
    staticDir = await mkdtemp(join(tmpdir(), "malalang-api-static-"));
    await writeFile(join(staticDir, "index.html"), "<main>App</main>");
    await listen(createProductionServer({ staticDir, routes: [{ path: "/api/health", id: "health", methods: { GET: () => Response.json({ status: "ok" }) } }] }));
    const api = await fetch(`${baseUrl}/api/health`);
    expect(await api.json()).toEqual({ status: "ok" });
    const missing = await fetch(`${baseUrl}/api/missing`, { headers: { accept: "text/html" } });
    expect(missing.status).toBe(404); expect(await missing.json()).toEqual({ error: "Not Found" });
  });
  it("renders matched application pages on the production server", async () => {
    staticDir = await mkdtemp(join(tmpdir(), "malalang-production-ssr-"));
    await writeFile(join(staticDir, "index.html"), '<html><body><div id="root"></div><script src="/assets/app.js"></script></body></html>');
    const pages: RenderablePageRoute[] = [{
      id: "post",
      path: "/posts/:slug",
      component: ({ params }) => createElement("main", null, "Post: " + params.slug),
      layouts: [(props) => createElement("section", { "data-layout": "root" }, props.children)],
    }];
    await listen(createProductionServer({ routes: [], pages, staticDir }));
    const response = await fetch(`${baseUrl}/posts/hello-world?from=home`, { headers: { accept: "text/html" } });
    const html = await response.text();
    expect(response.status).toBe(200);
    expect(html).toContain('data-layout="root"');
    expect(html).toContain("<main>Post: hello-world</main>");
    expect(html).toContain("/assets/app.js");
  });
  it("returns 404 for missing assets rather than returning the app shell", async () => {
    staticDir = await mkdtemp(join(tmpdir(), "malalang-missing-asset-"));
    await writeFile(join(staticDir, "index.html"), "<main>App</main>");
    await listen(createProductionServer({ staticDir, routes: [] }));
    const response = await fetch(`${baseUrl}/missing.js`, { headers: { accept: "text/html" } });
    expect(response.status).toBe(404);
  });
});