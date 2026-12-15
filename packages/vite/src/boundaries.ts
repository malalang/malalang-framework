export type ModuleBoundary = "client" | "server" | "shared";

const directivePattern = /^(?:\uFEFF)?\s*(?:(?:\/\*[\s\S]*?\*\/|\/\/[^\n]*(?:\n|$))\s*)*(?:(["'])use (client|server)\1\s*;?)/;

const serverOnlyPackages = new Set(["server-only", "@malalang/server"]);
const nodeBuiltins = new Set([
  "assert", "async_hooks", "buffer", "child_process", "cluster", "console",
  "crypto", "dgram", "diagnostics_channel", "dns", "domain", "events",
  "fs", "http", "http2", "https", "inspector", "module", "net", "os",
  "path", "perf_hooks", "process", "punycode", "querystring", "readline",
  "repl", "stream", "string_decoder", "sys", "timers", "tls", "trace_events",
  "tty", "url", "util", "v8", "vm", "wasi", "worker_threads", "zlib"
]);

export function getModuleBoundary(source: string): ModuleBoundary {
  const match = directivePattern.exec(source);
  if (match?.[2] === "client") return "client";
  if (match?.[2] === "server") return "server";
  return "shared";
}

function importedSpecifiers(source: string): string[] {
  const specifiers = new Set<string>();
  const patterns = [
    /\b(?:import|export)\s+(?:[^"'\n]*?\s+from\s+)?["']([^"']+)["']/g,
    /\bimport\s*\(\s*["']([^"']+)["']\s*\)/g,
    /\brequire\s*\(\s*["']([^"']+)["']\s*\)/g
  ];

  for (const pattern of patterns) {
    for (const match of source.matchAll(pattern)) {
      if (match[1]) specifiers.add(match[1]);
    }
  }

  return [...specifiers];
}

function isNodeBuiltin(specifier: string): boolean {
  const name = specifier.startsWith("node:") ? specifier.slice(5) : specifier;
  return nodeBuiltins.has(name);
}

/** Return actionable violations for a module marked with a framework boundary directive. */
export function getModuleBoundaryViolations(source: string): string[] {
  const hasClientDirective = getModuleBoundary(source) === "client";
  const hasServerDirective = /^\s*(?:(?:\/\*[\s\S]*?\*\/|\/\/[^\n]*\n)\s*)*(["'])use server\1\s*;?/m.test(source);
  const violations: string[] = [];

  if (hasClientDirective && hasServerDirective) {
    violations.push('A module cannot declare both "use client" and "use server".');
  }

  if (hasClientDirective) {
    for (const specifier of importedSpecifiers(source)) {
      if (isNodeBuiltin(specifier)) {
        violations.push(`Client modules cannot import Node.js builtin "${specifier}".`);
      } else if (serverOnlyPackages.has(specifier)) {
        violations.push(`Client modules cannot import server-only module "${specifier}".`);
      }
    }
  }

  return violations;
}

export function assertValidModuleBoundary(source: string, id: string): void {
  const violations = getModuleBoundaryViolations(source);
  if (violations.length) {
    throw new Error(`Invalid module boundary in ${id}:\n- ${violations.join("\n- ")}`);
  }
}
