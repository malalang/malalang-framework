import { describe, expect, it } from "vitest";
import { assertValidModuleBoundary, getClientModuleGraphViolations, getModuleBoundary, getModuleBoundaryViolations } from "./boundaries.js";

describe("module boundaries", () => {
  it("recognizes client and server directive prologues", () => {
    expect(getModuleBoundary('"use client";\nexport function Button() {}')).toBe("client");
    expect(getModuleBoundary('/* module */\n"use server";\nexport async function save() {}')).toBe("server");
    expect(getModuleBoundary('import React from "react";')).toBe("shared");
  });
  it("rejects direct Node builtins and server-only imports", () => {
    expect(getModuleBoundaryViolations('"use client"; import { readFile } from "node:fs";')).toContain('Client modules cannot import Node.js builtin "node:fs".');
    expect(getModuleBoundaryViolations('"use client"; import "node:fs/promises";')).toContain('Client modules cannot import Node.js builtin "node:fs/promises".');
    expect(getModuleBoundaryViolations('"use client"; import "@malalang/server/internal";')).toContain('Client modules cannot import server-only module "@malalang/server/internal".');
    expect(getModuleBoundaryViolations('"use client"; import "server-only";')).toContain('Client modules cannot import server-only module "server-only".');
    expect(getModuleBoundaryViolations('"use client"; export { createNodeServer } from "@malalang/server";')).toContain('Client modules cannot import server-only module "@malalang/server".');
  });
  it("rejects conflicting directives and unsupported Server Actions", () => {
    expect(getModuleBoundaryViolations('"use client";\n"use server";')).toContain('A module cannot declare both "use client" and "use server".');
    expect(getModuleBoundaryViolations('"use server"; export async function save() {}')).toContain('"use server" modules are reserved; Server Actions are not implemented yet.');
  });
  it("does not restrict shared modules and reports direct violations", () => {
    expect(getModuleBoundaryViolations('import { readFile } from "node:fs";')).toEqual([]);
    expect(() => assertValidModuleBoundary('"use client"; import "node:fs";', "/app/button.tsx")).toThrow(/Invalid module boundary in \/app\/button\.tsx/);
  });
  it("follows transitive static imports and catches server-only dependencies", () => {
    const graph = new Map([
      ["/app/button.tsx", { importedIds: ["/app/shared.ts"], dynamicallyImportedIds: [] }],
      ["/app/shared.ts", { importedIds: ["/repo/node_modules/@malalang/server/dist/index.js"], dynamicallyImportedIds: [] }]
    ]);
    expect(getClientModuleGraphViolations(["/app/button.tsx"], (id) => graph.get(id) ?? null)).toEqual([
      'Client dependency graph reaches server-only module "/repo/node_modules/@malalang/server/dist/index.js" (package "@malalang/server").'
    ]);
  });
  it("follows dynamic imports and handles dependency cycles", () => {
    const graph = new Map([
      ["/app/widget.tsx", { importedIds: ["/app/helpers.ts"], dynamicallyImportedIds: ["/app/lazy.ts"] }],
      ["/app/helpers.ts", { importedIds: ["/app/widget.tsx"], dynamicallyImportedIds: [] }],
      ["/app/lazy.ts", { importedIds: ["node:fs/promises"], dynamicallyImportedIds: [] }]
    ]);
    expect(getClientModuleGraphViolations(["/app/widget.tsx"], (id) => graph.get(id) ?? null)).toEqual([
      'Client dependency graph reaches Node.js builtin "node:fs/promises".'
    ]);
  });
});