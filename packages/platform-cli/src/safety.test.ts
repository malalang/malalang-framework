import { join, resolve } from "node:path";
import { describe, expect, it } from "vitest";
import { assertSafeApplicationName, resolveTemplateFile, toPackageName } from "./safety.js";

describe("application naming", () => {
  it("accepts camelCase app names", () => {
    expect(() => assertSafeApplicationName("landingPage")).not.toThrow();
  });

  it("normalizes app names into package names", () => {
    expect(toPackageName("landingPage")).toBe("landing-page");
    expect(toPackageName("customer_portal")).toBe("customer-portal");
  });

  it("rejects traversal and invalid names", () => {
    expect(() => assertSafeApplicationName("../admin")).toThrow();
    expect(() => assertSafeApplicationName("node_modules")).toThrow();
    expect(() => assertSafeApplicationName("bad name")).toThrow();
  });
});

describe("template file paths", () => {
  it("resolves files inside the app destination", () => {
    const templateDirectory = resolve("repo", "templates", "basic");
    const destination = resolve("repo", "apps", "landingPage");
    expect(resolveTemplateFile(templateDirectory, destination, "app/page.tsx"))
      .toEqual({
        sourcePath: join(templateDirectory, "app", "page.tsx"),
        targetPath: join(destination, "app", "page.tsx"),
      });
  });

  it("rejects absolute paths and parent traversal", () => {
    expect(() => resolveTemplateFile("/templates/basic", "/repo/apps/a", "../outside")).toThrow();
    expect(() => resolveTemplateFile("/templates/basic", "/repo/apps/a", "/tmp/outside")).toThrow();
  });
});
