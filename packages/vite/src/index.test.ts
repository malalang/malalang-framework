import { mkdtemp, mkdir, rm, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { afterEach, describe, expect, it } from "vitest";
import { discoverPages, fileToRoutePath } from "./index.js";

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

describe("discoverPages", () => {
  it("recursively discovers and sorts page.tsx files only", async () => {
    root = await mkdtemp(join(tmpdir(), "malalang-vite-"));
    await mkdir(join(root, "blog", "[slug]"), { recursive: true });
    await mkdir(join(root, "about"), { recursive: true });
    await writeFile(join(root, "page.tsx"), "export default function Home() {}");
    await writeFile(join(root, "blog", "[slug]", "page.tsx"), "export default function Post() {}");
    await writeFile(join(root, "about", "page.tsx"), "export default function About() {}");
    await writeFile(join(root, "not-a-page.tsx"), "export {}");

    expect((await discoverPages(root)).map((file) => file.replace(root, ""))).toEqual([
      "/about/page.tsx",
      "/blog/[slug]/page.tsx",
      "/page.tsx"
    ]);
  });

  it("returns an empty array for a missing app directory", async () => {
    expect(await discoverPages(join(tmpdir(), "malalang-directory-that-does-not-exist"))).toEqual([]);
  });
});
