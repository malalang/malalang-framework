import { spawnSync } from "node:child_process";
import { existsSync } from "node:fs";

const appPath = "apps/landingPage";
let generated = false;

function run(command, args) {
  const result = spawnSync(command, args, { stdio: "inherit", shell: process.platform === "win32" });
  if (result.error) throw result.error;
  if (result.status !== 0) {
    throw new Error(`Command failed: ${command} ${args.join(" ")} (exit ${result.status})`);
  }
}

try {
  if (existsSync(appPath)) {
    throw new Error(`${appPath} already exists. Rename or move it before running the CLI smoke test.`);
  }

  run("pnpm", ["malalang", "app", "add", "landingPage"]);
  generated = true;
  run("pnpm", ["install", "--no-frozen-lockfile"]);
  run("pnpm", ["--filter", "@malalang/landing-page", "typecheck"]);
  run("pnpm", ["--filter", "@malalang/landing-page", "build"]);
  run("pnpm", ["malalang", "app", "list"]);
  console.log("CLI smoke test passed: generated app installed, typechecked and built.");
} finally {
  if (generated) {
    run("pnpm", ["malalang", "app", "remove", "landingPage", "--yes"]);
    run("pnpm", ["install", "--no-frozen-lockfile"]);
  }
}
