import assert from "node:assert/strict";
import { execFileSync, spawnSync } from "node:child_process";
import { mkdtempSync, readFileSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import test from "node:test";

const packageRoot = resolve(fileURLToPath(new URL("..", import.meta.url)));
const cli = join(packageRoot, "dist/index.js");

test("generates a Next.js monorepo with client and admin apps", () => {
  const directory = mkdtempSync(join(tmpdir(), "create-malalang-"));
  try {
    execFileSync(process.execPath, [cli, "sample-store", "--package-scope", "@acme"], { cwd: directory });
    const root = join(directory, "sample-store");
    const rootPackage = JSON.parse(readFileSync(join(root, "package.json"), "utf8"));
    const clientPackage = JSON.parse(readFileSync(join(root, "apps/client/package.json"), "utf8"));
    const adminPackage = JSON.parse(readFileSync(join(root, "apps/admin/package.json"), "utf8"));
    assert.equal(rootPackage.name, "sample-store");
    assert.equal(clientPackage.name, "@acme/client");
    assert.equal(adminPackage.name, "@acme/admin");
    assert.equal(clientPackage.dependencies.next, "catalog:");
    assert.equal(clientPackage.dependencies["@acme/supabase"], "workspace:*");
    assert.match(readFileSync(join(root, "packages/supabase/src/server.ts"), "utf8"), /server-only/);
    assert.equal(readFileSync(join(root, "pnpm-workspace.yaml"), "utf8").includes("apps/*"), true);
    assert.equal(readFileSync(join(root, "package.json"), "utf8").includes("@malalang/cli"), false);
    assert.equal(readFileSync(join(root, "package.json"), "utf8").includes("vite"), false);
  } finally {
    rmSync(directory, { recursive: true, force: true });
  }
});

test("refuses an existing destination without changing it", () => {
  const directory = mkdtempSync(join(tmpdir(), "create-malalang-"));
  try {
    execFileSync(process.execPath, [cli, "existing"], { cwd: directory });
    const result = spawnSync(process.execPath, [cli, "existing"], { cwd: directory, encoding: "utf8" });
    assert.notEqual(result.status, 0);
    assert.match(result.stderr, /already exists/);
  } finally {
    rmSync(directory, { recursive: true, force: true });
  }
});

test("rejects unsafe project names", () => {
  const directory = mkdtempSync(join(tmpdir(), "create-malalang-"));
  try {
    const result = spawnSync(process.execPath, [cli, "../outside"], { cwd: directory, encoding: "utf8" });
    assert.notEqual(result.status, 0);
    assert.match(result.stderr, /lowercase kebab-case/);
  } finally {
    rmSync(directory, { recursive: true, force: true });
  }
});
