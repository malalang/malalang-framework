#!/usr/bin/env node
import { access, readFile } from "node:fs/promises";
import { pathToFileURL } from "node:url";
import { resolve } from "node:path";
import { Command } from "commander";
import { createJiti } from "jiti";
import { build, createServer } from "vite";
import { resolveConfig, type MalalangConfig } from "@malalang/core";
import { assertClientReferenceManifest, malalang, MALALANG_SERVER_ENTRY_ID, type ClientReferenceManifest } from "@malalang/vite";
import { createProductionServer, type ApiRouteDefinition, type RenderablePageRoute } from "@malalang/server";

async function loadConfig(root: string): Promise<MalalangConfig> {
  const path = resolve(root, "malalang.config.ts");
  try {
    await access(path);
    const loaded = await createJiti(import.meta.url).import(path) as { default?: MalalangConfig };
    return loaded.default ?? {};
  } catch (error) {
    if ((error as NodeJS.ErrnoException).code === "ENOENT") return {};
    throw error;
  }
}

function getPort(value: string | undefined, fallback: number): number {
  if (value === undefined) return fallback;
  const port = Number(value);
  if (!Number.isInteger(port) || port < 0 || port > 65535) throw new RangeError("Port must be an integer between 0 and 65535.");
  return port;
}

const program = new Command();
program.name("malalang").description("Malalang full-stack React framework").version("0.1.0");

program.command("dev").description("Start development server").option("-p, --port <port>", "Port")
  .action(async (options: { port?: string }) => {
    const root = process.cwd(); const config = resolveConfig(await loadConfig(root));
    const server = await createServer({
      configFile: false, root, plugins: [malalang({ appDir: config.appDir })],
      server: { host: config.server.host, port: getPort(options.port, config.server.port) }
    });
    await server.listen(); server.printUrls();
  });

program.command("build").description("Build browser and server application targets").action(async () => {
  const root = process.cwd(); const config = resolveConfig(await loadConfig(root));
  const outputDir = resolve(root, config.outDir);
  await build({ configFile: false, root, plugins: [malalang({ appDir: config.appDir })],
    build: { outDir: resolve(outputDir, "client"), emptyOutDir: true } });
  const clientReferencesValue: unknown = JSON.parse(await readFile(resolve(outputDir, "client", "malalang-client-references.json"), "utf8"));
  assertClientReferenceManifest(clientReferencesValue);
  const clientReferences: ClientReferenceManifest = clientReferencesValue;
  await build({ configFile: false, root, plugins: [malalang({ appDir: config.appDir, clientReferences })],
    build: { ssr: MALALANG_SERVER_ENTRY_ID, outDir: resolve(outputDir, "server"), emptyOutDir: true,
      rollupOptions: { output: { entryFileNames: "server.mjs", format: "es" } } } });
  console.log("Malalang production build created in", outputDir);
});

program.command("start").description("Start production API and client server").option("-p, --port <port>", "Port")
  .action(async (options: { port?: string }) => {
    const root = process.cwd(); const config = resolveConfig(await loadConfig(root));
    const outputDir = resolve(root, config.outDir);
    const serverEntry = pathToFileURL(resolve(outputDir, "server", "server.mjs")).href;
    const loaded = await import(serverEntry) as { apiRoutes?: ApiRouteDefinition[]; routes?: RenderablePageRoute[]; clientReferences?: ClientReferenceManifest };
    if (!Array.isArray(loaded.apiRoutes) || !Array.isArray(loaded.routes)) {
      throw new Error("Production application manifest is incomplete. Run malalang build again.");
    }
    assertClientReferenceManifest(loaded.clientReferences);
    const server = createProductionServer({ routes: loaded.apiRoutes, pages: loaded.routes, staticDir: resolve(outputDir, "client") });
    server.listen(getPort(options.port, config.server.port), config.server.host, () => {
      const address = server.address();
      const port = typeof address === "object" && address ? address.port : config.server.port;
      console.log("Malalang production server listening at http://" + config.server.host + ":" + port);
    });
  });

program.command("info").description("Print runtime information")
  .action(() => console.log("Malalang 0.1.0\nNode " + process.version + "\nPlatform " + process.platform + " " + process.arch));

program.parseAsync(process.argv).catch((error: unknown) => {
  console.error("Malalang command failed:", error); process.exitCode = 1;
});