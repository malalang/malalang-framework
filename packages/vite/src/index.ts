import { readdir } from "node:fs/promises";
import { join, relative, resolve, sep } from "node:path";
import type { Plugin } from "vite";
import { sortRoutes } from "@malalang/router";

export const MALALANG_ROUTES_ID = "virtual:malalang-routes";
const RESOLVED_ROUTES_ID = `\0${MALALANG_ROUTES_ID}`;

export interface DiscoveredRoute {
  path: string;
  id: string;
  importPath: string;
}

/** Recursively find page.tsx files beneath an app directory. */
export async function discoverPages(directory: string): Promise<string[]> {
  let entries;
  try {
    entries = await readdir(directory, { withFileTypes: true });
  } catch (error) {
    if ((error as NodeJS.ErrnoException).code === "ENOENT") return [];
    throw error;
  }

  const children = await Promise.all(entries.map(async (entry) => {
    const file = join(directory, entry.name);
    if (entry.isDirectory()) return discoverPages(file);
    return entry.isFile() && entry.name === "page.tsx" ? [file] : [];
  }));

  return children.flat().sort((a, b) => a.localeCompare(b));
}

/** Convert a page file path into its public URL route. */
export function fileToRoutePath(appDir: string, file: string): string {
  const segments = relative(appDir, file).split(sep).slice(0, -1);
  if (!segments.length) return "/";

  return `/${segments.map((part) => {
    if (part.startsWith("[...") && part.endsWith("]")) {
      return `*${part.slice(4, -1)}`;
    }
    const dynamic = /^\\[(.+)\\]$/.exec(part);
    if (dynamic) return `:${dynamic[1]}`;
    return part;
  }).join("/")}`;
}

export function malalang(options: { appDir?: string } = {}): Plugin {
  let root = process.cwd();
  let appDir = resolve(root, options.appDir ?? "src/app");
  let routes: DiscoveredRoute[] = [];

  async function refresh() {
    const pages = await discoverPages(appDir);
    routes = sortRoutes(pages.map((file) => {
      const path = fileToRoutePath(appDir, file);
      const id = path === "/" ? "home" : path.replaceAll("/", "-").replace(/^-/, "");
      return { path, id, importPath: `/${relative(root, file).split(sep).join("/")}` };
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

      const imports = routes.map((route, index) =>
        `import Route${index} from ${JSON.stringify(route.importPath)};`
      ).join("\n");
      const entries = routes.map((route, index) =>
        `{ path: ${JSON.stringify(route.path)}, id: ${JSON.stringify(route.id)}, component: Route${index} }`
      ).join(",\n");

      return `${imports}\nexport const routes = [${entries}];`;
    },
    async handleHotUpdate(context) {
      if (context.file.startsWith(appDir) && context.file.endsWith("page.tsx")) {
        await refresh();
        const module = context.server.moduleGraph.getModuleById(RESOLVED_ROUTES_ID);
        if (module) context.server.moduleGraph.invalidateModule(module);
      }
    }
  };
}
