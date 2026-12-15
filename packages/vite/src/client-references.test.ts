import { mkdtemp, mkdir, readFile, rm, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { pathToFileURL } from "node:url";
import { afterEach, describe, expect, it } from "vitest";
import { build } from "vite";
import { malalang, MALALANG_SERVER_ENTRY_ID, type ClientReferenceManifest } from "./index.js";

let root = "";

afterEach(async () => {
  if (root) await rm(root, { recursive: true, force: true });
  root = "";
});

describe("client reference build pipeline", () => {
  it("emits browser references and embeds them in the server application entry", async () => {
    root = await mkdtemp(join(tmpdir(), "malalang-client-references-"));
    await mkdir(join(root, "src", "app"), { recursive: true });
    await writeFile(join(root, "index.html"), '<html><body><div id="root"></div><script type="module" src="/src/main.tsx"></script></body></html>');
    await writeFile(join(root, "src", "main.tsx"), 'import { hydrateRoot } from "react-dom/client"; import { routes } from "virtual:malalang-routes"; console.log(routes); hydrateRoot(document.getElementById("root")!, null);');
    await writeFile(join(root, "src", "app", "page.tsx"), 'import Counter from "./Counter"; export default function Page() { return <Counter />; }');
    await writeFile(join(root, "src", "app", "Counter.tsx"), '"use client"; export default function Counter() { return <button>Count</button>; }');

    const clientDir = join(root, "dist", "client");
    await build({
      configFile: false,
      root,
      plugins: [malalang()],
      build: { outDir: clientDir, emptyOutDir: true }
    });

    const manifest = JSON.parse(await readFile(join(clientDir, "malalang-client-references.json"), "utf8")) as ClientReferenceManifest;
    const clientModule = Object.values(manifest.modules).find((item) => item.id.endsWith("/src/app/Counter.tsx"));
    expect(clientModule).toBeDefined();
    expect(clientModule?.exports).toContain("default");
    expect(clientModule?.file).toMatch(/\.js$/);

    const serverDir = join(root, "dist", "server");
    await build({
      configFile: false,
      root,
      plugins: [malalang({ clientReferences: manifest })],
      build: {
        ssr: MALALANG_SERVER_ENTRY_ID,
        outDir: serverDir,
        emptyOutDir: true,
        rollupOptions: { output: { entryFileNames: "server.mjs", format: "es" } }
      }
    });

    const serverEntry = await import(pathToFileURL(join(serverDir, "server.mjs")).href + "?test=" + Date.now()) as {
      clientReferences?: ClientReferenceManifest;
    };
    expect(serverEntry.clientReferences).toEqual(manifest);
  });
});
