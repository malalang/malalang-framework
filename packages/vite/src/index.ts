import { readFile, readdir } from "node:fs/promises";
import { dirname, join, relative, resolve, sep } from "node:path";
import type { RequestListener } from "node:http";
import type { Plugin } from "vite";
import { createNodeRequestListener, renderPageToString, type ApiRouteDefinition, type RenderablePageRoute } from "@malalang/server";
import { matchRoute, sortRoutes } from "@malalang/router";
import { assertValidModuleBoundary, getClientModuleGraphViolations, getModuleBoundary } from "./boundaries.js";

export const MALALANG_ROUTES_ID = "virtual:malalang-routes";
export const MALALANG_API_ROUTES_ID = "virtual:malalang-api-routes";
export const MALALANG_SERVER_ENTRY_ID = "virtual:malalang-server-entry";
export const MALALANG_CLIENT_REFERENCES_ID = "virtual:malalang-client-references";
const RESOLVED_ROUTES_ID = `\0${MALALANG_ROUTES_ID}`;
const RESOLVED_API_ROUTES_ID = `\0${MALALANG_API_ROUTES_ID}`;
const RESOLVED_SERVER_ENTRY_ID = `\0${MALALANG_SERVER_ENTRY_ID}`;
const RESOLVED_CLIENT_REFERENCES_ID = `\0${MALALANG_CLIENT_REFERENCES_ID}`;
const API_METHODS = ["GET", "HEAD", "POST", "PUT", "PATCH", "DELETE", "OPTIONS"] as const;

export interface DiscoveredRoute {
  path: string;
  id: string;
  importPath: string;
  layoutPaths: string[];
}

export interface ClientModuleReference {
  id: string;
  name: string;
  file: string;
  exports: string[];
  chunks: string[];
  css: string[];
  assets: string[];
}

export interface ClientReferenceManifest {
  version: 1;
  modules: Record<string, ClientModuleReference>;
  chunks: Record<string, { imports: string[]; dynamicImports: string[]; css: string[]; assets: string[] }>;
}

interface ClientOutputChunk {
  type: "chunk";
  fileName: string;
  name: string;
  imports: string[];
  dynamicImports: string[];
  modules: Record<string, any>;
  viteMetadata?: { importedCss: Set<string>; importedAssets: Set<string> };
}

export function createClientReferenceManifest(
  clientEntries: Iterable<string>,
  outputChunks: ClientOutputChunk[],
  getModuleExports: (id: string) => string[] = () => [],
): ClientReferenceManifest {
  const chunks: ClientReferenceManifest["chunks"] = {};
  const chunkByModule = new Map<string, ClientOutputChunk>();
  for (const chunk of [...outputChunks].sort((a, b) => a.fileName.localeCompare(b.fileName))) {
    chunks[chunk.fileName] = {
      imports: [...chunk.imports],
      dynamicImports: [...chunk.dynamicImports],
      css: [...(chunk.viteMetadata?.importedCss ?? [])].sort(),
      assets: [...(chunk.viteMetadata?.importedAssets ?? [])].sort(),
    };
    for (const id of Object.keys(chunk.modules)) chunkByModule.set(id, chunk);
  }

  const modules: ClientReferenceManifest["modules"] = {};
  for (const id of [...clientEntries].sort((a, b) => a.localeCompare(b))) {
    const owner = chunkByModule.get(id);
    if (!owner) throw new Error(`Client boundary module was not emitted into a browser chunk: ${id}`);
    const pending = [owner.fileName];
    const visited = new Set<string>();
    const css = new Set<string>();
    const assets = new Set<string>();
    while (pending.length) {
      const file = pending.pop();
      if (!file || visited.has(file)) continue;
      visited.add(file);
      const chunk = chunks[file];
      if (!chunk) continue;
      chunk.css.forEach((item) => css.add(item));
      chunk.assets.forEach((item) => assets.add(item));
      pending.push(...chunk.imports);
    }
    modules[id] = {
      id,
      name: owner.name,
      file: owner.fileName,
      exports: [...getModuleExports(id)].sort(),
      chunks: [...visited],
      css: [...css].sort(),
      assets: [...assets].sort(),
    };
  }
  return { version: 1, modules, chunks };
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

function isStringArray(value: unknown): value is string[] {
  return Array.isArray(value) && value.every((item) => typeof item === "string");
}

/** Validate the versioned browser-to-server client reference manifest at runtime. */
export function assertClientReferenceManifest(value: unknown): asserts value is ClientReferenceManifest {
  if (!isRecord(value) || value.version !== 1 || !isRecord(value.modules) || !isRecord(value.chunks)) {
    throw new TypeError("Invalid Malalang client reference manifest: expected version 1 with modules and chunks maps.");
  }

  for (const [id, module] of Object.entries(value.modules)) {
    if (!isRecord(module) || module.id !== id ||
        typeof module.name !== "string" || typeof module.file !== "string" ||
        !isStringArray(module.exports) || !isStringArray(module.chunks) ||
        !isStringArray(module.css) || !isStringArray(module.assets)) {
      throw new TypeError(`Invalid client reference entry for "${id}".`);
    }
  }

  for (const [file, chunk] of Object.entries(value.chunks)) {
    if (!isRecord(chunk) || !isStringArray(chunk.imports) ||
        !isStringArray(chunk.dynamicImports) || !isStringArray(chunk.css) ||
        !isStringArray(chunk.assets) || file.length === 0) {
      throw new TypeError(`Invalid client chunk entry for "${file}".`);
    }
  }
}

export interface DiscoveredApiRoute {
  path: string;
  id: string;
  importPath: string;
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

/** Discover route.ts handlers beneath src/app/api. */
export function discoverApiRoutes(appDir: string): Promise<string[]> {
  return discoverFiles(join(appDir, "api"), "route.ts");
}

/** Convert a page or route module path into its public URL route. */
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

export interface MalalangPluginOptions { appDir?: string; clientReferences?: ClientReferenceManifest; }

export function malalang(options: MalalangPluginOptions = {}): Plugin {
  let root = process.cwd();
  let appDir = resolve(root, options.appDir ?? "src/app");
  let routes: DiscoveredRoute[] = [];
  let apiRoutes: DiscoveredApiRoute[] = [];
  const clientBoundaryRoots = new Set<string>();
  let isSsrBuild = false;

  async function refresh() {
    const [pages, layouts, apiFiles] = await Promise.all([
      discoverPages(appDir),
      discoverLayouts(appDir),
      discoverApiRoutes(appDir)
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

    apiRoutes = sortRoutes(apiFiles.map((file) => {
      const path = fileToRoutePath(appDir, file);
      return {
        path,
        id: path.replaceAll("/", "-").replace(/^-/, ""),
        importPath: `/${relative(root, file).split(sep).join("/")}`
      };
    }));
  }

  return {
    name: "@malalang/vite",
    configResolved(config) {
      root = config.root;
      appDir = resolve(root, options.appDir ?? "src/app");
      isSsrBuild = Boolean(config.build.ssr);
    },
    async buildStart() {
      clientBoundaryRoots.clear();
      await refresh();
    },
    configureServer(server) {
      let currentRoutes: ApiRouteDefinition[] | undefined;
      let currentListener: RequestListener | undefined;

      server.middlewares.use((request, response, next) => {
        const pathname = (request.url ?? "/").split("?")[0] ?? "/";
        if (pathname !== "/api" && !pathname.startsWith("/api/")) {
          next();
          return;
        }

        void server.ssrLoadModule(MALALANG_API_ROUTES_ID).then((module) => {
          const nextRoutes = module.apiRoutes as ApiRouteDefinition[];
          if (nextRoutes !== currentRoutes) {
            currentRoutes = nextRoutes;
            currentListener = createNodeRequestListener({ routes: nextRoutes });
          }
          currentListener?.(request, response);
        }).catch((error: unknown) => next(error));
      });

      server.middlewares.use((request, response, next) => {
        const method = (request.method ?? "GET").toUpperCase();
        const url = new URL(request.url ?? "/", "http://malalang.local");
        if (method !== "GET" || !(request.headers.accept ?? "").includes("text/html") ||
            url.pathname === "/api" || url.pathname.startsWith("/api/")) { next(); return; }

        void (async () => {
          const template = await readFile(join(root, "index.html"), "utf8");
          const html = await server.transformIndexHtml(url.pathname + url.search, template);
          const module = await server.ssrLoadModule(MALALANG_ROUTES_ID) as { routes: RenderablePageRoute[] };
          const match = matchRoute(url.pathname, module.routes);
          if (!match) {
            response.statusCode = 404;
            response.setHeader("content-type", "text/html; charset=utf-8");
            response.end(html.replace('<div id="root"></div>', '<div id="root"><main><h1>404 - Page not found</h1></main></div>'));
            return;
          }
          const route = module.routes.find((item) => item.id === match.route.id);
          if (!route) { next(); return; }
          const searchParams: Record<string, string | string[]> = {};
          for (const key of new Set(url.searchParams.keys())) {
            const values = url.searchParams.getAll(key);
            searchParams[key] = values.length > 1 ? values : values[0] ?? "";
          }
          const rendered = renderPageToString(route, { params: match.params, searchParams });
          if (!html.includes('<div id="root"></div>')) throw new Error("Malalang root element was not found in index.html.");
          response.statusCode = 200;
          response.setHeader("content-type", "text/html; charset=utf-8");
          response.end(html.replace('<div id="root"></div>', '<div id="root">' + rendered + "</div>"));
        })().catch((error: unknown) => next(error));
      });
    },
    transform(code, id) {
      const file = id.split("?")[0] ?? id;
      if (!file.startsWith(`${appDir}${sep}`) || !/\.[cm]?[jt]sx?$/.test(file)) return null;
      assertValidModuleBoundary(code, file);
      if (getModuleBoundary(code) === "client") clientBoundaryRoots.add(id);
      return null;
    },
    generateBundle(_outputOptions, bundle) {
      const violations = getClientModuleGraphViolations(clientBoundaryRoots, (id) => {
        const info = this.getModuleInfo(id);
        return info ? { importedIds: [...info.importedIds], dynamicallyImportedIds: [...info.dynamicallyImportedIds] } : null;
      });
      if (violations.length) this.error("Invalid client dependency graph:\\n- " + violations.join("\\n- "));
      if (!isSsrBuild) {
        const chunks = Object.values(bundle).filter((item) => item.type === "chunk") as unknown as ClientOutputChunk[];
        const manifest = createClientReferenceManifest(clientBoundaryRoots, chunks, (id) => this.getModuleInfo(id)?.exports ?? []);
        this.emitFile({ type: "asset", fileName: "malalang-client-references.json", source: JSON.stringify(manifest, null, 2) });
      }
    },
    resolveId(id) {
      if (id === MALALANG_ROUTES_ID) return RESOLVED_ROUTES_ID;
      if (id === MALALANG_API_ROUTES_ID) return RESOLVED_API_ROUTES_ID;
      if (id === MALALANG_CLIENT_REFERENCES_ID) return RESOLVED_CLIENT_REFERENCES_ID;
      if (id === MALALANG_SERVER_ENTRY_ID) return RESOLVED_SERVER_ENTRY_ID;
    },
    async load(id) {
      if (id === RESOLVED_ROUTES_ID) {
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
      }

      if (id === RESOLVED_CLIENT_REFERENCES_ID) {
        return `export const clientReferences = ${JSON.stringify(options.clientReferences ?? { version: 1, modules: {}, chunks: {} })};`;
      }

      if (id === RESOLVED_SERVER_ENTRY_ID) {
        return `import { routes } from ${JSON.stringify(MALALANG_ROUTES_ID)};\nimport { apiRoutes } from ${JSON.stringify(MALALANG_API_ROUTES_ID)};\nimport { clientReferences } from ${JSON.stringify(MALALANG_CLIENT_REFERENCES_ID)};\nexport { routes, apiRoutes, clientReferences };`;
      }

      if (id === RESOLVED_API_ROUTES_ID) {
        await refresh();
        const imports = apiRoutes.map((route, index) =>
          `import * as ApiRoute${index} from ${JSON.stringify(route.importPath)};`
        );
        const entries = apiRoutes.map((route, index) => {
          const methods = API_METHODS.map((method) =>
            `${method}: ApiRoute${index}.${method}`
          ).join(", ");
          return `{ path: ${JSON.stringify(route.path)}, id: ${JSON.stringify(route.id)}, methods: Object.fromEntries(Object.entries({ ${methods} }).filter(([, handler]) => typeof handler === "function")) }`;
        });

        return `${imports.join("\n")}\nexport const apiRoutes = [${entries.join(",\n")}];`;
      }

      return null;
    },
    async handleHotUpdate(context) {
      const isPageOrLayout = context.file.endsWith("page.tsx") || context.file.endsWith("layout.tsx");
      const apiDirectory = resolve(appDir, "api");
      const isApiRoute = context.file.endsWith("route.ts") && context.file.startsWith(`${apiDirectory}${sep}`);
      if (!context.file.startsWith(appDir) || (!isPageOrLayout && !isApiRoute)) return;

      await refresh();
      const moduleId = isApiRoute ? RESOLVED_API_ROUTES_ID : RESOLVED_ROUTES_ID;
      const module = context.server.moduleGraph.getModuleById(moduleId);
      if (module) context.server.moduleGraph.invalidateModule(module);
    }
  };
}

export { assertValidModuleBoundary, getModuleBoundary, getModuleBoundaryViolations, type ModuleBoundary } from "./boundaries.js";
