import { isAbsolute, resolve, sep } from "node:path";

export function toPackageName(name: string): string {
  return name
    .replace(/([a-z0-9])([A-Z])/g, "$1-$2")
    .replace(/_/g, "-")
    .toLowerCase();
}

export function assertSafeApplicationName(name: string): void {
  if (!/^[A-Za-z][A-Za-z0-9_-]*$/.test(name)) {
    throw new Error("Application names must start with a letter and contain only letters, numbers, hyphens or underscores.");
  }
  if (["node_modules", "src", "dist", "test", "tests"].includes(name.toLowerCase())) {
    throw new Error(`"${name}" is a reserved application name.`);
  }
}

export function resolveTemplateFile(templateDirectory: string, destination: string, file: string): {
  sourcePath: string;
  targetPath: string;
} {
  if (isAbsolute(file) || file.split(/[\\\\/]/).includes("..")) {
    throw new Error(`Template contains an unsafe file path: ${file}`);
  }
  const sourcePath = resolve(templateDirectory, file);
  const targetPath = resolve(destination, file);
  if (!targetPath.startsWith(destination + sep)) {
    throw new Error(`Template file escapes the application directory: ${file}`);
  }
  return { sourcePath, targetPath };
}
