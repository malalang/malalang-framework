import { createServer, type IncomingMessage, type RequestListener, type Server, type ServerResponse } from "node:http";
import { PassThrough } from "node:stream";
import { readFile, realpath, stat } from "node:fs/promises";
import { extname, join, resolve, sep } from "node:path";
import { matchRoute, type RouteDefinition } from "@malalang/router";
import { renderPageToPipeableStream, renderPageToString, type RenderablePageRoute } from "./render.js";

export type HttpMethod = "GET" | "HEAD" | "POST" | "PUT" | "PATCH" | "DELETE" | "OPTIONS";
export interface RouteContext { params: Record<string, string>; }
export type ApiHandler = (request: Request, context: RouteContext) => Response | Promise<Response>;
export interface ApiRouteDefinition extends RouteDefinition { methods: Partial<Record<HttpMethod, ApiHandler>>; }
export interface NodeServerOptions { routes: ApiRouteDefinition[]; bodyLimit?: number; onError?: (error: unknown, request?: Request) => void; }
export interface ProductionServerOptions extends NodeServerOptions { staticDir: string; pages?: RenderablePageRoute[]; }

class PayloadTooLargeError extends Error {
  constructor(limit: number) { super(`Request body exceeds the configured ${limit} byte limit.`); this.name = "PayloadTooLargeError"; }
}

async function readBody(request: IncomingMessage, limit: number): Promise<ArrayBuffer | undefined> {
  const chunks: Buffer[] = []; let size = 0; let tooLarge = false;
  for await (const chunk of request) {
    const buffer = Buffer.isBuffer(chunk) ? chunk : Buffer.from(chunk); size += buffer.byteLength;
    if (size > limit) { tooLarge = true; continue; }
    if (!tooLarge) chunks.push(buffer);
  }
  if (tooLarge) throw new PayloadTooLargeError(limit);
  if (!size) return undefined;
  const body = Buffer.concat(chunks);
  return body.buffer.slice(body.byteOffset, body.byteOffset + body.byteLength) as ArrayBuffer;
}

function toHeaders(request: IncomingMessage): Headers {
  const headers = new Headers();
  for (const [name, value] of Object.entries(request.headers)) {
    if (value !== undefined) headers.set(name, Array.isArray(value) ? value.join(", ") : value);
  }
  return headers;
}

function sendJson(response: ServerResponse, status: number, body: unknown, headers: Record<string, string> = {}): void {
  response.statusCode = status; response.setHeader("content-type", "application/json; charset=utf-8");
  for (const [name, value] of Object.entries(headers)) response.setHeader(name, value);
  response.end(JSON.stringify(body));
}

function allowedMethods(route: ApiRouteDefinition): HttpMethod[] {
  const methods = Object.keys(route.methods) as HttpMethod[];
  if (route.methods.GET && !methods.includes("HEAD")) methods.push("HEAD");
  if (!methods.includes("OPTIONS")) methods.push("OPTIONS");
  return methods;
}

async function handleApiRequest(incoming: IncomingMessage, outgoing: ServerResponse, options: NodeServerOptions): Promise<void> {
  let request: Request | undefined;
  try {
    const method = (incoming.method ?? "GET").toUpperCase();
    const url = new URL(incoming.url ?? "/", "http://malalang.local");
    if (url.origin !== "http://malalang.local") { sendJson(outgoing, 400, { error: "Bad Request" }); return; }
    const match = matchRoute(url.pathname, options.routes);
    if (!match) { sendJson(outgoing, 404, { error: "Not Found" }); return; }
    const route = match.route; const allowed = allowedMethods(route);
    if (method === "OPTIONS" && !route.methods.OPTIONS) { outgoing.statusCode = 204; outgoing.setHeader("allow", allowed.join(", ")); outgoing.end(); return; }
    const handler = route.methods[method as HttpMethod] ?? (method === "HEAD" ? route.methods.GET : undefined);
    if (!handler) { sendJson(outgoing, 405, { error: "Method Not Allowed" }, { allow: allowed.join(", ") }); return; }
    const rawBody = await readBody(incoming, options.bodyLimit ?? 1_048_576);
    const controller = new AbortController(); incoming.once("aborted", () => controller.abort());
    request = new Request(url, { method, headers: toHeaders(incoming), ...(method === "GET" || method === "HEAD" || !rawBody ? {} : { body: rawBody }), signal: controller.signal });
    const result = await handler(request, { params: match.params });
    outgoing.statusCode = result.status; result.headers.forEach((value, name) => outgoing.setHeader(name, value));
    if (method === "HEAD" || result.status === 204 || result.status === 304) { outgoing.end(); return; }
    outgoing.end(Buffer.from(await result.arrayBuffer()));
  } catch (error) {
    try { options.onError?.(error, request); } catch { /* Keep the response path independent of error reporting. */ }
    if (outgoing.destroyed || outgoing.headersSent) { outgoing.destroy(); return; }
    if (error instanceof PayloadTooLargeError) { sendJson(outgoing, 413, { error: "Payload Too Large" }); return; }
    sendJson(outgoing, 500, { error: "Internal Server Error" });
  }
}

export function createNodeRequestListener(options: NodeServerOptions): RequestListener {
  const bodyLimit = options.bodyLimit ?? 1_048_576;
  if (!Number.isSafeInteger(bodyLimit) || bodyLimit < 0) throw new RangeError("bodyLimit must be a non-negative safe integer.");
  return (request, response) => { void handleApiRequest(request, response, options); };
}

const MIME_TYPES: Record<string, string> = {
  ".css": "text/css; charset=utf-8", ".html": "text/html; charset=utf-8", ".ico": "image/x-icon",
  ".jpeg": "image/jpeg", ".jpg": "image/jpeg", ".js": "text/javascript; charset=utf-8",
  ".json": "application/json; charset=utf-8", ".png": "image/png", ".svg": "image/svg+xml",
  ".txt": "text/plain; charset=utf-8", ".webp": "image/webp", ".woff": "font/woff", ".woff2": "font/woff2"
};

async function serveStatic(request: IncomingMessage, response: ServerResponse, staticDir: string): Promise<void> {
  const method = (request.method ?? "GET").toUpperCase();
  if (method !== "GET" && method !== "HEAD") { sendJson(response, 405, { error: "Method Not Allowed" }, { allow: "GET, HEAD" }); return; }
  const url = new URL(request.url ?? "/", "http://malalang.local");
  let pathname: string;
  try { pathname = decodeURIComponent(url.pathname); } catch { sendJson(response, 400, { error: "Bad Request" }); return; }
  if (pathname.split("/").some((part) => part.startsWith("."))) { sendJson(response, 404, { error: "Not Found" }); return; }
  const root = await realpath(staticDir);
  let candidate = resolve(root, `.${pathname}`);
  if (candidate !== root && !candidate.startsWith(root + sep)) { sendJson(response, 404, { error: "Not Found" }); return; }
  try {
    let actual = await realpath(candidate);
    if (actual !== root && !actual.startsWith(root + sep)) throw new Error("Static path escapes output directory.");
    let info = await stat(actual);
    if (info.isDirectory()) { actual = await realpath(join(actual, "index.html")); info = await stat(actual); }
    if (!info.isFile()) throw new Error("Not a file.");
    candidate = actual;
  } catch {
    const acceptsHtml = request.headers.accept?.includes("text/html");
    if (!acceptsHtml || extname(pathname)) { sendJson(response, 404, { error: "Not Found" }); return; }
    candidate = join(root, "index.html");
  }
  try {
    const body = await readFile(candidate);
    response.statusCode = 200;
    response.setHeader("content-type", MIME_TYPES[extname(candidate).toLowerCase()] ?? "application/octet-stream");
    response.setHeader("content-length", body.byteLength);
    response.setHeader("x-content-type-options", "nosniff");
    response.end(method === "HEAD" ? undefined : body);
  } catch { sendJson(response, 404, { error: "Not Found" }); }
}

/** Create a Node HTTP server for API routes and a built client directory. */
export function createProductionServer(options: ProductionServerOptions): Server {
  const apiListener = createNodeRequestListener(options);
  return createServer((request, response) => {
    const pathname = (request.url ?? "/").split("?")[0] ?? "/";
    if (pathname === "/api" || pathname.startsWith("/api/")) { apiListener(request, response); return; }

    const method = (request.method ?? "GET").toUpperCase();
    const acceptsHtml = (request.headers.accept ?? "").includes("text/html");
    if (options.pages && (method === "GET" || method === "HEAD") && acceptsHtml) {
      const url = new URL(request.url ?? "/", "http://malalang.local");
      const match = matchRoute(url.pathname, options.pages);
      const route = match && options.pages.find((item) => item.id === match.route.id);
      void (async () => {
        const template = await readFile(join(options.staticDir, "index.html"), "utf8");
        if (!route || !match) {
          response.statusCode = 404;
          response.setHeader("content-type", "text/html; charset=utf-8");
          const notFound = template.replace(
            '<div id="root"></div>',
            '<div id="root"><main><h1>404 - Page not found</h1></main></div>',
          );
          response.end(method === "HEAD" ? undefined : notFound);
          return;
        }

        const searchParams: Record<string, string | string[]> = {};
        for (const key of new Set(url.searchParams.keys())) {
          const values = url.searchParams.getAll(key);
          searchParams[key] = values.length > 1 ? values : values[0] ?? "";
        }
        if (method === "HEAD") {
          if (!template.includes('<div id="root"></div>')) throw new Error("Malalang root element was not found in the built index.html.");
          response.statusCode = 200;
          response.setHeader("content-type", "text/html; charset=utf-8");
          response.end();
          return;
        }

        const marker = '<div id="root"></div>';
        const markerIndex = template.indexOf(marker);
        if (markerIndex < 0 || template.indexOf(marker, markerIndex + marker.length) >= 0) {
          throw new Error("The built index.html must contain exactly one empty Malalang root element.");
        }

        response.statusCode = 200;
        response.setHeader("content-type", "text/html; charset=utf-8");
        response.setHeader("transfer-encoding", "chunked");
        response.write(template.slice(0, markerIndex) + '<div id="root">');

        let didStart = false;
        const body = new PassThrough();
        body.on("data", (chunk: Buffer) => response.write(chunk));
        body.on("end", () => response.end("</div>" + template.slice(markerIndex + marker.length)));
        body.on("error", () => {
          if (!response.headersSent) sendJson(response, 500, { error: "Internal Server Error" });
          else response.destroy();
        });

        const stream = renderPageToPipeableStream(
          route,
          { params: match.params, searchParams },
          {
            onShellReady() {
              didStart = true;
              stream.pipe(body);
            },
            onShellError() {
              if (!response.headersSent) sendJson(response, 500, { error: "Internal Server Error" });
              else response.destroy();
            },
            onError() {
              if (!didStart && !response.headersSent) {
                response.statusCode = 500;
              }
            }
          },
        );

        response.once("close", () => {
          if (!response.writableEnded) stream.abort();
        });
      })().catch(() => {
        if (!response.headersSent) sendJson(response, 500, { error: "Internal Server Error" });
        else response.destroy();
      });
      return;
    }

    void serveStatic(request, response, options.staticDir).catch(() => sendJson(response, 500, { error: "Internal Server Error" }));
  });
}

export function createNodeServer(options: NodeServerOptions): Server { return createServer(createNodeRequestListener(options)); }
export { renderPageToPipeableStream, renderPageToString, type LayoutComponent, type PageComponent, type PageRenderContext, type RenderablePageRoute } from "./render.js";
