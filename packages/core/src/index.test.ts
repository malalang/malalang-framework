import { describe, expect, it } from "vitest";
import { defineConfig, resolveConfig } from "./index.js";

describe("resolveConfig", () => {
  it("provides stable defaults", () => {
    expect(resolveConfig()).toEqual({
      appDir: "src/app",
      outDir: ".malalang",
      server: { host: "127.0.0.1", port: 3000 },
      experimental: { typedRoutes: false }
    });
  });

  it("preserves configured values", () => {
    const config = resolveConfig(defineConfig({
      appDir: "app",
      outDir: "build",
      server: { host: "0.0.0.0", port: 8080 },
      experimental: { typedRoutes: true }
    }));

    expect(config).toEqual({
      appDir: "app",
      outDir: "build",
      server: { host: "0.0.0.0", port: 8080 },
      experimental: { typedRoutes: true }
    });
  });

  it.each([-1, 65536, 1.5, Number.NaN])("rejects invalid port %s", (port) => {
    expect(() => resolveConfig({ server: { port } })).toThrow(RangeError);
  });

  it("allows port zero for operating-system port assignment", () => {
    expect(resolveConfig({ server: { port: 0 } }).server.port).toBe(0);
  });
});
