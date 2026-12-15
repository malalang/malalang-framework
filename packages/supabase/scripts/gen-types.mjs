import { spawn } from "node:child_process";
import { mkdir, rename, rm, writeFile } from "node:fs/promises";
import { dirname, relative, resolve } from "node:path";
import { fileURLToPath } from "node:url";

const packageRoot = dirname(fileURLToPath(import.meta.url));
const repositoryRoot = resolve(packageRoot, "../../..");
const outputPath = resolve(packageRoot, "../src/supabaseType.ts");
const temporaryPath = `${outputPath}.tmp`;

function run(command, args, cwd) {
  return new Promise((resolvePromise, reject) => {
    const child = spawn(command, args, {
      cwd,
      stdio: ["ignore", "pipe", "inherit"],
    });
    const chunks = [];
    child.stdout.on("data", (chunk) => chunks.push(chunk));
    child.once("error", reject);
    child.once("close", (code) => {
      if (code === 0) resolvePromise(Buffer.concat(chunks));
      else reject(new Error(`${command} failed with exit code ${code ?? "unknown"}.`));
    });
  });
}

const supabaseCommand = process.platform === "win32" ? "supabase.cmd" : "supabase";
const pnpmCommand = process.platform === "win32" ? "pnpm.cmd" : "pnpm";

try {
  const generated = await run(
    supabaseCommand,
    ["gen", "types", "typescript", "--local"],
    packageRoot,
  );

  const generatedText = generated.toString("utf8");
  if (!generatedText.includes("export type Database")) {
    throw new Error(
      "Supabase CLI output did not contain the Database type; existing output was preserved.",
    );
  }

  await mkdir(dirname(outputPath), { recursive: true });
  await writeFile(temporaryPath, generatedText);

  await run(
    pnpmCommand,
    ["exec", "biome", "format", "--write", relative(repositoryRoot, temporaryPath)],
    repositoryRoot,
  );

  await rename(temporaryPath, outputPath);
  process.stdout.write(`Generated and formatted database types: ${outputPath}\n`);
} catch (error) {
  await rm(temporaryPath, { force: true });
  process.stderr.write(`${error instanceof Error ? error.message : String(error)}\n`);
  process.exitCode = 1;
}
