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
    expect(resolveTemplateFile("/repo/templates/basic", "/repo/apps/landingPage", "app/page.tsx"))
      .toEqual({
        sourcePath: "/repo/templates/basic/app/page.tsx",
        targetPath: "/repo/apps/landingPage/app/page.tsx",
      });
  });

  it("rejects absolute paths and parent traversal", () => {
    expect(() => resolveTemplateFile("/templates/basic", "/repo/apps/a", "../outside")).toThrow();
    expect(() => resolveTemplateFile("/templates/basic", "/repo/apps/a", "/tmp/outside")).toThrow();
  });
});
