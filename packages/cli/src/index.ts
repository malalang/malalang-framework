#!/usr/bin/env node
import { access } from "node:fs/promises";
import { resolve } from "node:path";
import { Command } from "commander";
import { createJiti } from "jiti";
import { build, createServer, preview } from "vite";
import { resolveConfig, type MalalangConfig } from "@malalang/core";
import { malalang } from "@malalang/vite";

async function loadConfig(root: string): Promise<MalalangConfig> {
  const path = resolve(root, "malalang.config.ts");
  try {
    await access(path);
    const jiti = createJiti(import.meta.url);
    const loaded = await jiti.import(path) as { default?: MalalangConfig };
    return loaded.default ?? {};
  } catch (error) {
    if ((error as NodeJS.ErrnoException).code === "ENOENT") return {};
    throw error;
  }
}
const program = new Command();
program.name("malalang").description("Malalang full-stack React framework").version("0.1.0");
program.command("dev").description("Start development server").option("-p, --port <port>", "Port")
  .action(async (options: { port?: string }) => {
    const root = process.cwd();
    const config = resolveConfig(await loadConfig(root));
    const server = await createServer({
      configFile: false, root, plugins: [malalang({ appDir: config.appDir })],
      server: { host: config.server.host, port: options.port ? Number(options.port) : config.server.port }
    });
    await server.listen();
    server.printUrls();
  });
program.command("build").description("Build application").action(async () => {
  const root = process.cwd();
  const config = resolveConfig(await loadConfig(root));
  await build({ configFile: false, root, plugins: [malalang({ appDir: config.appDir })],
    build: { outDir: resolve(root, config.outDir, "client"), emptyOutDir: true } });
});
program.command("start").description("Preview production client build").option("-p, --port <port>", "Port")
  .action(async (options: { port?: string }) => {
    const root = process.cwd();
    const config = resolveConfig(await loadConfig(root));
    const server = await preview({ configFile: false, root,
      build: { outDir: resolve(root, config.outDir, "client") },
      preview: { host: config.server.host, port: options.port ? Number(options.port) : config.server.port } });
    server.printUrls();
  });
program.command("info").description("Print runtime information")
  .action(() => console.log(`Malalang 0.1.0\nNode ${process.version}\nPlatform ${process.platform} ${process.arch}`));
program.parseAsync(process.argv).catch((error: unknown) => {
  console.error("Malalang command failed:", error);
  process.exitCode = 1;
});
