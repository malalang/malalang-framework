import { spawn } from "node:child_process";
import { mkdir, rename, rm, writeFile } from "node:fs/promises";
import { dirname, resolve } from "node:path";
import { fileURLToPath } from "node:url";

const packageRoot = dirname(fileURLToPath(import.meta.url));
const outputPath = resolve(packageRoot, "../src/supabaseType.ts");
const temporaryPath = `${outputPath}.tmp`;

const command = process.platform === "win32" ? "supabase.cmd" : "supabase";
const args = ["gen", "types", "typescript", "--local"];

try {
  const generated = await new Promise((resolvePromise, reject) => {
    const child = spawn(command, args, {
      cwd: packageRoot,
      stdio: ["ignore", "pipe", "inherit"],
    });
    const chunks = [];
    child.stdout.on("data", (chunk) => chunks.push(chunk));
    child.once("error", reject);
    child.once("close", (code) => {
      if (code === 0) resolvePromise(Buffer.concat(chunks));
      else reject(new Error(`Supabase type generation failed with exit code ${code ?? "unknown"}.`));
    });
  });

  if (generated.length === 0) {
    throw new Error("Supabase CLI returned empty database types; existing output was preserved.");
  }

  await mkdir(dirname(outputPath), { recursive: true });
  await writeFile(temporaryPath, generated);
  await rename(temporaryPath, outputPath);
  process.stdout.write(`Generated database types: ${outputPath}\n`);
} catch (error) {
  await rm(temporaryPath, { force: true });
  process.stderr.write(`${error instanceof Error ? error.message : String(error)}\n`);
  process.exitCode = 1;
}
