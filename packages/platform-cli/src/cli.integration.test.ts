import { spawnSync } from "node:child_process";
import { mkdtemp, mkdir, readFile, rm, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { afterEach, beforeAll, describe, expect, it } from "vitest";

const cliPath = new URL("../dist/index.js", import.meta.url);
const projects: string[] = [];

async function createProject(): Promise<string> {
  const root = await mkdtemp(join(tmpdir(), "malalang-cli-"));
  projects.push(root);
  await mkdir(join(root, "apps"), { recursive: true });
  await mkdir(join(root, "packages", "supabase"), { recursive: true });
  await writeFile(
    join(root, "malalang.config.ts"),
    'import { defineConfig } from "@malalang/platform-cli/config";\nexport default defineConfig({ name: "sample", packageScope: "@acme", templateDefaults: { application: "nextjs-landing-page" } });\n',
  );
  await writeFile(join(root, "pnpm-workspace.yaml"), 'packages:\n  - "apps/*"\n  - "packages/*"\n');
  await writeFile(join(root, "packages", "supabase", "keep.txt"), "keep");
  return root;
}

function runCli(cwd: string, args: string[], input?: string) {
  return spawnSync(process.execPath, [cliPath.pathname, ...args], {
    cwd,
    encoding: "utf8",
    input,
  });
}

beforeAll(() => {
  // The package test script builds the CLI before Vitest starts.
});

afterEach(async () => {
  await Promise.all(projects.splice(0).map((path) => rm(path, { recursive: true, force: true })));
});

describe("application CLI integration", () => {
  it("generates an app from the configured template and package scope", async () => {
    const root = await createProject();
    const result = runCli(root, ["app", "add", "landingPage"]);

    expect(result.status).toBe(0);
    expect(result.stdout).toContain("Created apps/landingPage");
    const pkg = JSON.parse(await readFile(join(root, "apps", "landingPage", "package.json"), "utf8"));
    expect(pkg.name).toBe("@acme/landing-page");
    expect(await readFile(join(root, "apps", "landingPage", "app", "page.tsx"), "utf8"))
      .toContain("landingPage");
    expect(await readFile(join(root, "pnpm-workspace.yaml"), "utf8"))
      .toContain('"apps/*"');
  });

  it("lists generated apps from the filesystem", async () => {
    const root = await createProject();
    const added = runCli(root, ["app", "add", "storefront", "--template", "nextjs-landing-page"]);
    expect(added.status).toBe(0);

    const listed = runCli(root, ["app", "list"]);
    expect(listed.status).toBe(0);
    expect(listed.stdout).toContain("storefront");
    expect(listed.stdout).toContain("@acme/storefront");
  });

  it("refuses to overwrite an existing app", async () => {
    const root = await createProject();
    await mkdir(join(root, "apps", "client"));
    await writeFile(join(root, "apps", "client", "important.txt"), "preserve");

    const result = runCli(root, ["app", "add", "client"]);
    expect(result.status).not.toBe(0);
    expect(result.stderr).toContain("already exists");
    expect(await readFile(join(root, "apps", "client", "important.txt"), "utf8")).toBe("preserve");
  });

  it("removes only the selected app after explicit confirmation", async () => {
    const root = await createProject();
    expect(runCli(root, ["app", "add", "landingPage"]).status).toBe(0);

    const removed = runCli(root, ["app", "remove", "landingPage", "--yes"]);
    expect(removed.status).toBe(0);
    await expect(readFile(join(root, "apps", "landingPage", "package.json"), "utf8")).rejects.toThrow();
    expect(await readFile(join(root, "packages", "supabase", "keep.txt"), "utf8")).toBe("keep");
  });

  it("cancels removal when confirmation is declined", async () => {
    const root = await createProject();
    expect(runCli(root, ["app", "add", "landingPage"]).status).toBe(0);

    const result = runCli(root, ["app", "remove", "landingPage"], "n\n");
    expect(result.status).toBe(0);
    expect(result.stdout).toContain("Cancelled");
    expect(await readFile(join(root, "apps", "landingPage", "package.json"), "utf8")).toBeTruthy();
  });
});
