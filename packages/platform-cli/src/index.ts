#!/usr/bin/env node
import { access, mkdir, readFile, readdir, rm, stat, writeFile } from "node:fs/promises";
import { createInterface } from "node:readline/promises";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { createJiti } from "jiti";
import { MalalangConfigSchema } from "./config.js";
import { assertSafeApplicationName, resolveTemplateFile, toPackageName } from "./safety.js";

type TemplateManifest = {
  id: string;
  version: string;
  name: string;
  description: string;
  framework: string;
  files: string[];
};

const packageRoot = resolve(dirname(fileURLToPath(import.meta.url)), "..");
const templateRoot = join(packageRoot, "templates");
const projectRoot = process.cwd();
const appRoot = join(projectRoot, "apps");

async function loadProjectConfig() {
  const path = join(projectRoot, "malalang.config.ts");
  try {
    await access(path);
  } catch (error) {
    if ((error as NodeJS.ErrnoException).code === "ENOENT") return MalalangConfigSchema.parse({});
    throw error;
  }
  const loaded = await createJiti(import.meta.url).import(path) as { default?: unknown };
  return MalalangConfigSchema.parse(loaded.default ?? {});
}

function usage(): never {
  console.log(`Malalang application platform CLI

Usage:
  malalang app add <name> [--template <id>]
  malalang app list
  malalang app remove <name> [--yes]
  malalang template list
  malalang template info <id>

Examples:
  malalang app add landingPage
  malalang app add storefront --template nextjs-landing-page
`);
  process.exit(0);
}

async function readManifest(id: string): Promise<TemplateManifest> {
  if (!/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(id)) {
    throw new Error("Template IDs must be lowercase kebab-case.");
  }
  const path = join(templateRoot, id, "template.json");
  const manifest = JSON.parse(await readFile(path, "utf8")) as TemplateManifest;
  if (manifest.id !== id || typeof manifest.version !== "string" || typeof manifest.name !== "string" || typeof manifest.description !== "string" || !Array.isArray(manifest.files) || !manifest.files.every((file) => typeof file === "string")) {
    throw new Error(`Template "${id}" has an invalid manifest.`);
  }
  return manifest;
}

async function templateList(): Promise<void> {
  const entries = await readdir(templateRoot, { withFileTypes: true }).catch(() => []);
  const templates = entries.filter((entry) => entry.isDirectory());
  if (templates.length === 0) {
    console.log("No templates are currently installed.");
    return;
  }
  for (const entry of templates) {
    try {
      const item = await readManifest(entry.name);
      console.log(`${item.id.padEnd(28)} ${item.name} — ${item.description}`);
    } catch {
      console.log(`${entry.name.padEnd(28)} Invalid template manifest`);
    }
  }
}

async function templateInfo(id: string): Promise<void> {
  const item = await readManifest(id);
  console.log(`${item.name} (${item.id}@${item.version})
${item.description}

Framework: ${item.framework}
Files:
${item.files.map((file) => `  - ${file}`).join("\n")}`);
}

async function listApps(): Promise<void> {
  const entries = await readdir(appRoot, { withFileTypes: true }).catch(() => []);
  const apps = entries.filter((entry) => entry.isDirectory());
  if (apps.length === 0) {
    console.log("No applications found in apps/.");
    return;
  }
  for (const app of apps) {
    let packageName = "(package.json missing)";
    let scripts = "";
    try {
      const pkg = JSON.parse(await readFile(join(appRoot, app.name, "package.json"), "utf8")) as {
        name?: string;
        scripts?: Record<string, string>;
      };
      packageName = pkg.name ?? packageName;
      scripts = Object.keys(pkg.scripts ?? {}).join(", ");
    } catch {
      // Report the directory even if it is not a package workspace yet.
    }
    console.log(`${app.name}  ${packageName}${scripts ? `  [${scripts}]` : ""}`);
  }
}

async function addApp(name: string, templateId: string, packageScope: string): Promise<void> {
  assertSafeApplicationName(name);
  const destination = join(appRoot, name);
  const relative = `apps/${name}`;
  const manifest = await readManifest(templateId);

  if (await stat(destination).then(() => true).catch(() => false)) {
    throw new Error(`Destination ${relative} already exists. No files were changed.`);
  }

  const templateDirectory = join(templateRoot, templateId);
  await mkdir(appRoot, { recursive: true });

  try {
    await mkdir(destination, { recursive: false });
    for (const file of manifest.files) {
      const { sourcePath, targetPath } = resolveTemplateFile(templateDirectory, destination, file);
      const current = await readFile(sourcePath, "utf8");
      const replaced = current
        .replaceAll("{{appName}}", name)
        .replaceAll("{{packageName}}", `${packageScope}/${toPackageName(name)}`);
      await mkdir(dirname(targetPath), { recursive: true });
      await writeFile(targetPath, replaced, "utf8");
    }
  } catch (error) {
    await rm(destination, { recursive: true, force: true });
    throw error;
  }

  console.log(`Created ${relative} from template ${templateId}@${manifest.version}.`);
  console.log("The pnpm workspace already discovers apps/*; no workspace manifest edit was needed.");
  console.log(`Next: pnpm --filter ${packageScope}/${toPackageName(name)} dev`);
}

async function removeApp(name: string, yes: boolean): Promise<void> {
  assertSafeApplicationName(name);
  const target = join(appRoot, name);
  if (!(await stat(target).then((value) => value.isDirectory()).catch(() => false))) {
    throw new Error(`Application apps/${name} does not exist.`);
  }
  if (!yes) {
    const prompt = createInterface({ input: process.stdin, output: process.stdout });
    const answer = await prompt.question(`Remove apps/${name} and all its files? [y/N] `).catch(() => "");
    prompt.close();
    if (!["y", "yes"].includes(answer.trim().toLowerCase())) {
      console.log("Cancelled. No files were removed.");
      return;
    }
  }
  await rm(target, { recursive: true, force: false });
  console.log(`Removed apps/${name}. Shared packages, Supabase migrations and root configuration were left untouched.`);
}

async function main(): Promise<void> {
  const [group, action, ...rest] = process.argv.slice(2);
  if (!group || group === "--help" || group === "-h") usage();

  if (group === "template") {
    if (action === "list") return templateList();
    if (action === "info" && rest[0]) return templateInfo(rest[0]);
    usage();
  }

  if (group === "app") {
    if (action === "list") return listApps();
    if (action === "add" && rest[0]) {
      const name = rest[0];
      const templateIndex = rest.indexOf("--template");
      const config = await loadProjectConfig();
      const templateId = templateIndex >= 0 ? rest[templateIndex + 1] : config.templateDefaults?.application ?? "nextjs-landing-page";
      if (!templateId) throw new Error("Provide a template ID after --template.");
      return addApp(name, templateId, config.packageScope ?? "@product");
    }
    if (action === "remove" && rest[0]) {
      return removeApp(rest[0], rest.includes("--yes") || rest.includes("-y"));
    }
    usage();
  }

  usage();
}

main().catch((error: unknown) => {
  console.error("Malalang CLI:", error instanceof Error ? error.message : error);
  process.exitCode = 1;
});
