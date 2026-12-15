import assert from "node:assert/strict";
import { after, before, test } from "node:test";
import { createServer } from "vite";

let server;
let origin;

before(async () => {
  server = await createServer({
    configFile: new URL("../vite.config.ts", import.meta.url).pathname,
    root: new URL("..", import.meta.url).pathname,
    logLevel: "error",
    server: { host: "127.0.0.1", port: 0, strictPort: true }
  });

  await server.listen();
  const address = server.httpServer?.address();

  if (!address || typeof address === "string") {
    throw new Error("Vite did not expose its development server address.");
  }

  origin = `http://127.0.0.1:${address.port}`;
});

after(async () => {
  await server?.close();
});

test("serves initial HTML rendered from a React Flight stream", async () => {
  const response = await fetch(origin + "/");

  assert.equal(response.status, 200);
  assert.match(response.headers.get("content-type") ?? "", /text\/html/);

  const html = await response.text();
  assert.match(html, /Malalang React Server Components/);
  assert.match(html, /data-testid="route-path">Route: \//);
  assert.match(html, /Count: 0/);
  assert.match(html, /type="module"/);
});

test("serves a React Flight payload for an RSC request", async () => {
  const response = await fetch(origin + "/_.rsc", {
    headers: { accept: "text/x-component" }
  });

  assert.equal(response.status, 200);
  assert.match(response.headers.get("content-type") ?? "", /text\/x-component/);

  const payload = await response.text();
  assert.ok(payload.length > 0);
  assert.match(payload, /Malalang React Server Components/);
});
