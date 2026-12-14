import { mkdtemp, mkdir, rm, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import type { AddressInfo } from "node:net";
import { afterEach, describe, expect, it } from "vitest";
import { createServer, type ViteDevServer } from "vite";
import { malalang } from "./index.js";

let root = "";
let server: ViteDevServer | undefined;

afterEach(async () => {
  if (server) {
    await server.close();
    server = undefined;
  }
  if (root) {
    await rm(root, { recursive: true, force: true });
    root = "";
  }
});

describe("Malalang Vite API middleware", () => {
  it("loads route.ts handlers and dispatches dynamic API paths", async () => {
    root = await mkdtemp(join(tmpdir(), "malalang-vite-api-"));
    const routeDirectory = join(root, "src", "app", "api", "hello", "[name]");
    await mkdir(routeDirectory, { recursive: true });
    await writeFile(
      join(routeDirectory, "route.ts"),
      'export function GET(_request: Request, { params }: { params: Record<string, string> }) { return Response.json({ greeting: `Hello ${params.name}` }); }'
    );

    server = await createServer({
      configFile: false,
      root,
      plugins: [malalang()],
      server: { host: "127.0.0.1", port: 0 }
    });
    await server.listen();

    const address = server.httpServer?.address() as AddressInfo;
    const response = await fetch(`http://127.0.0.1:${address.port}/api/hello/Malalang`);

    expect(response.status).toBe(200);
    expect(await response.json()).toEqual({ greeting: "Hello Malalang" });
  });
});
