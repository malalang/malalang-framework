import { mkdtemp, mkdir, rm, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join, relative } from "node:path";
import { afterEach, describe, expect, it } from "vitest";
import { discoverApiRoutes, discoverLayouts, discoverPages, fileToRoutePath, layoutsForPage } from "./index.js";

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
});

describe("file discovery", () => {
  it("recursively discovers and sorts page.tsx files only", async () => {
    root = await mkdtemp(join(tmpdir(), "malalang-vite-"));
    await mkdir(join(root, "blog", "[slug]"), { recursive: true });
    await mkdir(join(root, "about"), { recursive: true });\n    await mkdir(join(root, "api", "users", "[id]"), { recursive: true });
    await writeFile(join(root, "page.tsx"), "export default function Home() {}");
    await writeFile(join(root, "blog", "[slug]", "page.tsx"), "export default function Post() {}");
    await writeFile(join(root, "about", "page.tsx"), "export default function About() {}");
    await writeFile(join(root, "not-a-page.tsx"), "export {}");\n    await writeFile(join(root, "api", "users", "[id]", "route.ts"), "export function GET() {}");

    const pages = await discoverPages(root);
    expect(pages.map((file) => relative(root, file).replaceAll("\\", "/"))).toEqual([
      "about/page.tsx",
      "blog/[slug]/page.tsx",
      "page.tsx"
    ]);
  });

  it("discovers API route files separately from page files", async () => {\n    root = await mkdtemp(join(tmpdir(), "malalang-api-routes-"));\n    await mkdir(join(root, "api", "users", "[id]"), { recursive: true });\n    await writeFile(join(root, "api", "users", "[id]", "route.ts"), "export function GET() {}");\n    await writeFile(join(root, "api", "users", "page.tsx"), "export default function Users() {}");\n\n    const routes = await discoverApiRoutes(root);\n    expect(routes.map((file) => relative(root, file).replaceAll("\\\\", "/"))).toEqual([\n      "api/users/[id]/route.ts"\n    ]);\n  });\n\n  it("discovers nested layouts and applies them from root to leaf", async () => {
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
    expect(await discoverLayouts(missing)).toEqual([]);\n    expect(await discoverApiRoutes(missing)).toEqual([]);
  });
});
