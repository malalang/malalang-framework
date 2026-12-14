import { readdir } from "node:fs/promises";
import { dirname, join, relative, resolve, sep } from "node:path";
import type { Plugin } from "vite";
import { sortRoutes } from "@malalang/router";

export const MALALANG_ROUTES_ID = "virtual:malalang-routes";
const RESOLVED_ROUTES_ID = `\0${MALALANG_ROUTES_ID}`;

export interface DiscoveredRoute {
  path: string;
  id: string;
  importPath: string;
  layoutPaths: string[];
}

async function discoverFiles(directory: string, fileName: string): Promise<string[]> {
  let entries;
  try {
    entries = await readdir(directory, { withFileTypes: true });
  } catch (error) {
    if ((error as NodeJS.ErrnoException).code === "ENOENT") return [];
    throw error;
  }

  const children = await Promise.all(entries.map(async (entry) => {
    const file = join(directory, entry.name);
    if (entry.isDirectory()) return discoverFiles(file, fileName);
    return entry.isFile() && entry.name === fileName ? [file] : [];
  }));

  return children.flat().sort((a, b) => a.localeCompare(b));
}

/** Recursively find page.tsx files beneath an app directory. */
export function discoverPages(directory: string): Promise<string[]> {
  return discoverFiles(directory, "page.tsx");
}

/** Recursively find layout.tsx files beneath an app directory. */
export function discoverLayouts(directory: string): Promise<string[]> {
  return discoverFiles(directory, "layout.tsx");
}

/** Convert a page file path into its public URL route. */
export function fileToRoutePath(appDir: string, file: string): string {
  const segments = relative(appDir, file).split(sep).slice(0, -1);
  if (!segments.length) return "/";

  return `/${segments.map((part) => {
    if (part.startsWith("[...") && part.endsWith("]")) {
      return `*${part.slice(4, -1)}`;
    }
    const dynamic = /^\[(.+)\]$/.exec(part);
    if (dynamic) return `:${dynamic[1]}`;
    return part;
  }).join("/")}`;
}

/** Return matching layouts from the app root down to the page directory. */
export function layoutsForPage(appDir: string, pageFile: string, layoutFiles: string[]): string[] {
  const available = new Set(layoutFiles.map((file) => resolve(file)));
  const pageDirectory = resolve(dirname(pageFile));
  const relativeDirectory = relative(resolve(appDir), pageDirectory);
  const directories = [resolve(appDir)];

  if (relativeDirectory && relativeDirectory !== ".") {
    let current = resolve(appDir);
    for (const segment of relativeDirectory.split(sep)) {
      current = join(current, segment);
      directories.push(current);
    }
  }

  return directories
    .map((directory) => join(directory, "layout.tsx"))
    .filter((file) => available.has(resolve(file)));
}

export function malalang(options: { appDir?: string } = {}): Plugin {
  let root = process.cwd();
  let appDir = resolve(root, options.appDir ?? "src/app");
  let routes: DiscoveredRoute[] = [];

  async function refresh() {
    const [pages, layouts] = await Promise.all([
      discoverPages(appDir),
      discoverLayouts(appDir)
    ]);

    routes = sortRoutes(pages.map((file) => {
      const path = fileToRoutePath(appDir, file);
      const id = path === "/" ? "home" : path.replaceAll("/", "-").replace(/^-/, "");
      return {
        path,
        id,
        importPath: `/${relative(root, file).split(sep).join("/")}`,
        layoutPaths: layoutsForPage(appDir, file, layouts)
      };
    }));
  }

  return {
    name: "@malalang/vite",
    configResolved(config) {
      root = config.root;
      appDir = resolve(root, options.appDir ?? "src/app");
    },
    async buildStart() {
      await refresh();
    },
    resolveId(id) {
      if (id === MALALANG_ROUTES_ID) return RESOLVED_ROUTES_ID;
    },
    async load(id) {
      if (id !== RESOLVED_ROUTES_ID) return null;
      await refresh();

      const imports: string[] = [];
      let importIndex = 0;
      const entries = routes.map((route) => {
        const pageName = `Route${importIndex++}`;
        imports.push(`import ${pageName} from ${JSON.stringify(route.importPath)};`);

        const layoutNames = route.layoutPaths.map((layoutPath) => {
          const name = `Layout${importIndex++}`;
          const importPath = `/${relative(root, layoutPath).split(sep).join("/")}`;
          imports.push(`import ${name} from ${JSON.stringify(importPath)};`);
          return name;
        });

        return `{ path: ${JSON.stringify(route.path)}, id: ${JSON.stringify(route.id)}, component: ${pageName}, layouts: [${layoutNames.join(", ")}] }`;
      });

      return `${imports.join("\n")}\nexport const routes = [${entries.join(",\n")}];`;
    },
    async handleHotUpdate(context) {
      const isRouteModule = context.file.endsWith("page.tsx") || context.file.endsWith("layout.tsx");
      if (context.file.startsWith(appDir) && isRouteModule) {
        await refresh();
        const module = context.server.moduleGraph.getModuleById(RESOLVED_ROUTES_ID);
        if (module) context.server.moduleGraph.invalidateModule(module);
      }
    }
  };
}
