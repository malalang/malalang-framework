export type ModuleBoundary = "client" | "server" | "shared";

function readDirectivePrologue(source: string): string[] {
  let remaining = source.replace(/^\uFEFF/, "");
  const directives: string[] = [];
  while (remaining.length) {
    remaining = remaining.trimStart();
    if (remaining.startsWith("//")) {
      const newline = remaining.indexOf("\n");
      remaining = newline < 0 ? "" : remaining.slice(newline + 1);
      continue;
    }
    if (remaining.startsWith("/*")) {
      const end = remaining.indexOf("*/", 2);
      if (end < 0) return directives;
      remaining = remaining.slice(end + 2);
      continue;
    }
    const directive = /^(["\'])([^"\'\n]+)\1\s*;?/.exec(remaining);
    if (!directive) break;
    directives.push(directive[2] ?? "");
    remaining = remaining.slice(directive[0].length);
  }
  return directives;
}

const serverOnlyPackages = new Set(["server-only", "@malalang/server"]);
const nodeBuiltins = new Set(["assert", "async_hooks", "buffer", "child_process", "cluster", "console", "crypto", "dgram", "diagnostics_channel", "dns", "domain", "events", "fs", "http", "http2", "https", "inspector", "module", "net", "os", "path", "perf_hooks", "process", "punycode", "querystring", "readline", "repl", "stream", "string_decoder", "sys", "timers", "tls", "trace_events", "test", "tty", "url", "util", "v8", "vm", "wasi", "worker_threads", "zlib"]);

function isNodeBuiltin(specifier: string): boolean {
  const name = (specifier.startsWith("node:") ? specifier.slice(5) : specifier).split("/")[0] ?? "";
  return nodeBuiltins.has(name);
}

function serverOnlyPackageForId(id: string): string | undefined {
  const normalized = id.replaceAll("\\", "/");
  for (const name of serverOnlyPackages) {
    const escaped = name.replace(/[.*+?^${}()|[\\]\\]/g, "\\    if (normalized === name || normalized.startsWith(name + "/") || normalized.includes("/node_modules/" + name + "/") || normalized.includes("/node_modules/" + name)) return name;");
    if (normalized === name || normalized.startsWith(name + "/") || new RegExp("(?:^|/)node_modules/" + escaped + "(?:/|$)").test(normalized)) return name;
  }
  return undefined;
}

export function getModuleBoundary(source: string): ModuleBoundary {
  const directives = readDirectivePrologue(source);
  if (directives.includes("use client")) return "client";
  if (directives.includes("use server")) return "server";
  return "shared";
}

function importedSpecifiers(source: string): string[] {
  const specifiers = new Set<string>();
  const patterns = [
    /\b(?:import|export)\s+(?:[^"\'\n]*?\s+from\s+)?["\']([^"\']+)["\']/g,
    /\bimport\s*\(\s*["\']([^"\']+)["\']\s*\)/g,
    /\brequire\s*\(\s*["\']([^"\']+)["\']\s*\)/g
  ];
  for (const pattern of patterns) for (const match of source.matchAll(pattern)) if (match[1]) specifiers.add(match[1]);
  return [...specifiers];
}

export function getModuleBoundaryViolations(source: string): string[] {
  const directives = readDirectivePrologue(source);
  const hasClientDirective = directives.includes("use client");
  const hasServerDirective = directives.includes("use server");
  const violations: string[] = [];
  if (hasClientDirective && hasServerDirective) violations.push('A module cannot declare both "use client" and "use server".');
  if (hasServerDirective) violations.push('"use server" modules are reserved; Server Actions are not implemented yet.');
  if (hasClientDirective) {
    for (const specifier of importedSpecifiers(source)) {
      if (isNodeBuiltin(specifier)) violations.push('Client modules cannot import Node.js builtin "' + specifier + '".');
      else if (serverOnlyPackages.has(specifier) || [...serverOnlyPackages].some((name) => specifier.startsWith(name + "/"))) violations.push('Client modules cannot import server-only module "' + specifier + '".');
    }
  }
  return violations;
}

export interface ClientModuleInfo { importedIds: string[]; dynamicallyImportedIds: string[]; }
export type ModuleInfoLookup = (id: string) => ClientModuleInfo | null | undefined;

/** Walk static and dynamic dependencies from each client entry. */
export function getClientModuleGraphViolations(clientEntries: Iterable<string>, getModuleInfo: ModuleInfoLookup): string[] {
  const visited = new Set<string>();
  const violations = new Set<string>();
  const pending = [...clientEntries];
  while (pending.length) {
    const id = pending.pop();
    if (!id || visited.has(id)) continue;
    visited.add(id);
    if (isNodeBuiltin(id)) { violations.add('Client dependency graph reaches Node.js builtin "' + id + '".'); continue; }
    const serverOnlyPackage = serverOnlyPackageForId(id);
    if (serverOnlyPackage) { violations.add('Client dependency graph reaches server-only module "' + id + '" (package "' + serverOnlyPackage + '").'); continue; }
    const info = getModuleInfo(id);
    if (!info) continue;
    pending.push(...info.importedIds, ...info.dynamicallyImportedIds);
  }
  return [...violations].sort();
}

export function assertValidModuleBoundary(source: string, id: string): void {
  const violations = getModuleBoundaryViolations(source);
  if (violations.length) throw new Error("Invalid module boundary in " + id + ":\n- " + violations.join("\n- "));
}