import { describe, expect, it } from "vitest";
import {
  assertValidModuleBoundary,
  getModuleBoundary,
  getModuleBoundaryViolations
} from "./boundaries.js";

describe("module boundaries", () => {
  it("recognizes client and server directive prologues", () => {
    expect(getModuleBoundary('"use client";\nexport function Button() {}')).toBe("client");
    expect(getModuleBoundary('/* module */\n"use server";\nexport async function save() {}')).toBe("server");
    expect(getModuleBoundary('import React from "react";')).toBe("shared");
  });

  it("rejects Node builtins imported by client modules", () => {
    expect(getModuleBoundaryViolations('"use client"; import { readFile } from "node:fs";'))
      .toContain('Client modules cannot import Node.js builtin "node:fs".');
  });

  it("rejects Node builtin subpaths and server-only package subpaths", () => {
    expect(getModuleBoundaryViolations('"use client"; import "node:fs/promises";'))
      .toContain('Client modules cannot import Node.js builtin "node:fs/promises".');
    expect(getModuleBoundaryViolations('"use client"; import "@malalang/server/internal";'))
      .toContain('Client modules cannot import server-only module "@malalang/server/internal".');
  });

  it("rejects known server-only packages in client modules", () => {
    expect(getModuleBoundaryViolations('"use client"; import "server-only";'))
      .toContain('Client modules cannot import server-only module "server-only".');
    expect(getModuleBoundaryViolations('"use client"; export { createNodeServer } from "@malalang/server";'))
      .toContain('Client modules cannot import server-only module "@malalang/server".');
  });

  it("rejects conflicting client and server directives", () => {
    expect(getModuleBoundaryViolations('"use client";\n"use server";'))
      .toContain('A module cannot declare both "use client" and "use server".');
  });

  it("clearly rejects the unsupported Server Actions directive", () => {
    expect(getModuleBoundaryViolations('"use server"; export async function save() {}'))
      .toContain('"use server" modules are reserved; Server Actions are not implemented yet.');
  });

  it("does not restrict server or shared modules", () => {
    expect(getModuleBoundaryViolations('import { readFile } from "node:fs";')).toEqual([]);
  });

  it("throws an actionable error for invalid client modules", () => {
    expect(() => assertValidModuleBoundary('"use client"; import "node:fs";', "/app/button.tsx"))
      .toThrow(/Invalid module boundary in \/app\/button\.tsx/);
  });
});
