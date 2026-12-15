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
  await server?.close();
  server = undefined;
  if (root) await rm(root, { recursive: true, force: true });
  root = "";
});

describe("development SSR", () => {
  it("renders a matched page and its nested layouts into the HTML response", async () => {
    root = await mkdtemp(join(tmpdir(), "malalang-ssr-"));
    await mkdir(join(root, "src", "app", "about"), { recursive: true });
    await writeFile(
      join(root, "index.html"),
      '<!doctype html><html><body><div id="root"></div><script type="module" src="/src/main.tsx"></script></body></html>',
    );
    await writeFile(
      join(root, "src", "app", "layout.tsx"),
      'export default function RootLayout({ children }: { children: import("react").ReactNode }) { return <section data-layout="root">{children}</section>; }',
    );
    await writeFile(
      join(root, "src", "app", "about", "page.tsx"),
      'export default function AboutPage() { return <main><h1>Server rendered about</h1></main>; }',
    );
    await writeFile(
      join(root, "src", "main.tsx"),
      'import { hydrateRoot } from "react-dom/client"; hydrateRoot(document.getElementById("root")!, null);',
    );

    server = await createServer({
      configFile: false,
      root,
      appType: "custom",
      plugins: [malalang()],
      server: { host: "127.0.0.1", port: 0, strictPort: true },
    });
    await server.listen();

    const address = server.httpServer?.address() as AddressInfo;
    const response = await fetch("http://127.0.0.1:" + address.port + "/about", {
      headers: { accept: "text/html" },
    });
    const html = await response.text();

    expect(response.status).toBe(200);
    expect(response.headers.get("content-type")).toContain("text/html");
    expect(html).toContain('data-layout="root"');
    expect(html).toContain("<h1>Server rendered about</h1>");
    expect(html).toContain('id="root"><section');
  });

  it("returns a server-rendered 404 for an unknown page route", async () => {
    root = await mkdtemp(join(tmpdir(), "malalang-ssr-"));
    await mkdir(join(root, "src", "app"), { recursive: true });
    await writeFile(join(root, "index.html"), '<html><body><div id="root"></div></body></html>');
    await writeFile(join(root, "src", "app", "page.tsx"), 'export default function Home() { return <h1>Home</h1>; }');

    server = await createServer({
      configFile: false,
      root,
      appType: "custom",
      plugins: [malalang()],
      server: { host: "127.0.0.1", port: 0, strictPort: true },
    });
    await server.listen();

    const address = server.httpServer?.address() as AddressInfo;
    const response = await fetch("http://127.0.0.1:" + address.port + "/missing", {
      headers: { accept: "text/html" },
    });
    const html = await response.text();

    expect(response.status).toBe(404);
    expect(html).toContain("404 - Page not found");
  });
});
