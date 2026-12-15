import { mkdtemp, mkdir, rm, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join, relative, sep } from "node:path";
import { afterEach, describe, expect, it } from "vitest";
import {
  discoverApiRoutes,
  discoverLayouts,
  discoverPages,
  fileToRoutePath,
  layoutsForPage,
  createClientReferenceManifest,
  assertClientReferenceManifest
} from "./index.js";

let root = "";

afterEach(async () => {
  if (root) await rm(root, { recursive: true, force: true });
  root = "";
});

describe("fileToRoutePath", () => {
  it("maps the app page to the root URL", () => {
    expect(fileToRoutePath("/project/src/app", "/project/src/app/page.tsx")).toBe("/");
  });

  it("maps nested pages to URL segments", () => {
    expect(fileToRoutePath("/project/src/app", "/project/src/app/blog/page.tsx")).toBe("/blog");
  });

  it("maps dynamic folders to named parameters", () => {
    expect(fileToRoutePath("/project/src/app", "/project/src/app/blog/[slug]/page.tsx")).toBe("/blog/:slug");
  });

  it("maps catch-all folders to wildcard parameters", () => {
    expect(fileToRoutePath("/project/src/app", "/project/src/app/docs/[...parts]/page.tsx")).toBe("/docs/*parts");
  });

  it("maps API route modules under the /api prefix", () => {
    expect(fileToRoutePath("/project/src/app", "/project/src/app/api/users/[id]/route.ts")).toBe("/api/users/:id");
  });
});

describe("file discovery", () => {
  it("recursively discovers and sorts page.tsx files only", async () => {
    root = await mkdtemp(join(tmpdir(), "malalang-vite-"));
    await mkdir(join(root, "blog", "[slug]"), { recursive: true });
    await mkdir(join(root, "about"), { recursive: true });
    await writeFile(join(root, "page.tsx"), "export default function Home() {}");
    await writeFile(join(root, "blog", "[slug]", "page.tsx"), "export default function Post() {}");
    await writeFile(join(root, "about", "page.tsx"), "export default function About() {}");
    await writeFile(join(root, "not-a-page.tsx"), "export {}");

    const pages = await discoverPages(root);
    expect(pages.map((file) => relative(root, file).split(sep).join("/"))).toEqual([
      "about/page.tsx",
      "blog/[slug]/page.tsx",
      "page.tsx"
    ]);
  });

  it("discovers API route files separately from page files", async () => {
    root = await mkdtemp(join(tmpdir(), "malalang-api-routes-"));
    await mkdir(join(root, "api", "users", "[id]"), { recursive: true });
    await writeFile(join(root, "api", "users", "[id]", "route.ts"), "export function GET() {}");
    await writeFile(join(root, "api", "users", "page.tsx"), "export default function Users() {}");

    const routes = await discoverApiRoutes(root);
    expect(routes.map((file) => relative(root, file).split(sep).join("/"))).toEqual([
      "api/users/[id]/route.ts"
    ]);
  });

  it("discovers nested layouts and applies them from root to leaf", async () => {
    root = await mkdtemp(join(tmpdir(), "malalang-layouts-"));
    await mkdir(join(root, "dashboard", "settings"), { recursive: true });
    const rootLayout = join(root, "layout.tsx");
    const dashboardLayout = join(root, "dashboard", "layout.tsx");
    const page = join(root, "dashboard", "settings", "page.tsx");
    await writeFile(rootLayout, "export default function RootLayout() {}");
    await writeFile(dashboardLayout, "export default function DashboardLayout() {}");
    await writeFile(page, "export default function SettingsPage() {}");

    const layouts = await discoverLayouts(root);
    expect(layoutsForPage(root, page, layouts)).toEqual([rootLayout, dashboardLayout]);
  });

  it("returns empty arrays for missing app directories", async () => {
    const missing = join(tmpdir(), "malalang-directory-that-does-not-exist");
    expect(await discoverPages(missing)).toEqual([]);
    expect(await discoverLayouts(missing)).toEqual([]);
    expect(await discoverApiRoutes(missing)).toEqual([]);
  });
});


describe("client reference manifest", () => {
  it("maps client boundary modules to browser chunks and their static assets", () => {
    const manifest = createClientReferenceManifest(["/app/button.tsx"], [
      { type: "chunk", fileName: "assets/button.js", name: "button", imports: ["assets/vendor.js"], dynamicImports: [], modules: { "/app/button.tsx": {} }, viteMetadata: { importedCss: new Set(["assets/button.css"]), importedAssets: new Set(["assets/icon.svg"]) } },
      { type: "chunk", fileName: "assets/vendor.js", name: "vendor", imports: [], dynamicImports: [], modules: { "/node_modules/react/index.js": {} }, viteMetadata: { importedCss: new Set(), importedAssets: new Set() } }
    ], () => ["default", "Button"]);
    expect(manifest.version).toBe(1);
    expect(manifest.modules["/app/button.tsx"]).toEqual({
      id: "/app/button.tsx", name: "button", file: "assets/button.js",
      exports: ["Button", "default"], chunks: ["assets/button.js", "assets/vendor.js"],
      css: ["assets/button.css"], assets: ["assets/icon.svg"]
    });
  });

  it("fails when a client boundary is missing from browser output", () => {
    expect(() => createClientReferenceManifest(["/app/missing.tsx"], [])).toThrow(/was not emitted/);
  });
});


describe("client reference manifest validation", () => {
  it("accepts a valid empty version 1 manifest", () => {
    expect(() => assertClientReferenceManifest({ version: 1, modules: {}, chunks: {} })).not.toThrow();
  });

  it("rejects unsupported versions and malformed module records", () => {
    expect(() => assertClientReferenceManifest({ version: 2, modules: {}, chunks: {} })).toThrow(/expected version 1/);
    expect(() => assertClientReferenceManifest({ version: 1, modules: { button: { id: "other" } }, chunks: {} })).toThrow(/Invalid client reference entry/);
  });

  it("rejects malformed chunk records", () => {
    expect(() => assertClientReferenceManifest({ version: 1, modules: {}, chunks: { "assets/app.js": { imports: [] } } })).toThrow(/Invalid client chunk entry/);
  });
});
